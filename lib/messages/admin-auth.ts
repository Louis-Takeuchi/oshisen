import { cookies } from "next/headers";
import {
  ADMIN_SESSION_HOURS,
  signSession,
  verifyPassword,
  verifySession,
  verifyTotp,
} from "./crypto.ts";
import {
  getMessageAdmins,
  getMessageRuntime,
  type MessageAdmin,
  type MessageRuntime,
} from "./runtime.ts";

/**
 * 確認用の管理画面の認証。入れるのは MESSAGE_ADMINS に登録した成人の責任者だけで、
 * パスワードと認証アプリのワンタイムコードの2段階で確かめる。
 */
export const ADMIN_COOKIE = "oshisen_messages_admin";
const LOCK_WINDOW_MS = 15 * 60 * 1000;
const LOCK_AFTER_FAILURES = 5;

export interface AdminAccess extends MessageRuntime {
  readonly admin: MessageAdmin;
}

/** 管理者が1人も登録されていない、または保存先がない環境では、管理画面そのものを出さない。 */
export async function adminRuntime(): Promise<MessageRuntime | null> {
  if (getMessageAdmins().length === 0) return null;
  return getMessageRuntime();
}

export async function currentAdmin(): Promise<AdminAccess | null> {
  const runtime = await adminRuntime();
  if (!runtime) return null;
  const token = (await cookies()).get(ADMIN_COOKIE)?.value;
  const session = verifySession(runtime.secret, token, new Date());
  if (!session) return null;
  const admin = getMessageAdmins().find((entry) => entry.id === session.adminId);
  return admin ? { ...runtime, admin } : null;
}

export type LoginResult =
  | { readonly ok: true; readonly cookie: string }
  | { readonly ok: false; readonly reason: "invalid" | "locked" | "unavailable" };

export async function login(
  adminId: string,
  password: string,
  code: string,
  now: Date,
): Promise<LoginResult> {
  const runtime = await adminRuntime();
  if (!runtime) return { ok: false, reason: "unavailable" };
  const id = adminId.trim().toLowerCase().slice(0, 32);
  const since = new Date(now.getTime() - LOCK_WINDOW_MS).toISOString();
  if ((await runtime.store.countLoginFailures(id, since)) >= LOCK_AFTER_FAILURES)
    return { ok: false, reason: "locked" };
  const admin = getMessageAdmins().find((entry) => entry.id === id);
  const valid =
    admin !== undefined &&
    verifyPassword(password, admin.passwordHash) &&
    verifyTotp(admin.totpSecret, code, now);
  if (!admin || !valid) {
    await runtime.store.recordLoginFailure(id, now.toISOString());
    return { ok: false, reason: "invalid" };
  }
  await runtime.store.appendAudit({
    at: now.toISOString(),
    actor: admin.name,
    action: "login",
    target: "",
    detail: "",
  });
  const token = signSession(runtime.secret, {
    adminId: admin.id,
    expiresAt: now.getTime() + ADMIN_SESSION_HOURS * 3_600_000,
  });
  return { ok: true, cookie: sessionCookie(token, ADMIN_SESSION_HOURS * 3600) };
}

export function sessionCookie(value: string, maxAgeSeconds: number): string {
  return [
    `${ADMIN_COOKIE}=${value}`,
    "Path=/",
    `Max-Age=${maxAgeSeconds}`,
    "HttpOnly",
    "SameSite=Strict",
    ...(process.env.NODE_ENV === "production" ? ["Secure"] : []),
  ].join("; ");
}

/** 管理画面からの操作は、同じサイトのフォームからの送信だけを受ける。 */
export function isAdminFormPost(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return false;
  try {
    const host =
      request.headers.get("x-forwarded-host") ??
      request.headers.get("host") ??
      new URL(request.url).host;
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

export function seeOther(location: string, cookie?: string): Response {
  return new Response(null, {
    status: 303,
    headers: {
      Location: location,
      "Cache-Control": "no-store",
      ...(cookie ? { "Set-Cookie": cookie } : {}),
    },
  });
}
