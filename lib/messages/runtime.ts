import { contactEmail } from "../site-contact.ts";
import { resendMailer, type Mailer } from "./mail.ts";
import { PostgresMessageStore, type SqlRunner } from "./store-postgres.ts";
import { MemoryMessageStore, type MessageStore } from "./store.ts";

/**
 * 実行環境（環境変数）から、保存先・秘密鍵・メール送信・管理者を組み立てる。サーバー専用。
 *
 * 必要な環境変数（docs/messages.md）：
 * - MESSAGE_DATABASE_URL（なければ POSTGRES_URL、DATABASE_URL）: Postgres の接続文字列
 * - MESSAGE_DATABASE_CA   : 接続先のTLS検証に使うCA証明書（PEM、任意）
 * - MESSAGE_SECRET        : 32文字以上のランダムな文字列
 * - MESSAGE_ADMINS        : 管理者の一覧（npm run messages:admin で作る）
 * - RESEND_API_KEY / MESSAGE_MAIL_FROM : 一括送信・お知らせ・返信の転送のメール送信
 * - CRON_SECRET           : 保存期間が来たメッセージを消す定期実行の鍵（Vercel Cron）
 * - TURNSTILE_SECRET_KEY / NEXT_PUBLIC_TURNSTILE_SITE_KEY : ボット対策（任意）
 *
 * 本番で保存先か MESSAGE_SECRET がなければ、受付は「準備中」の表示になり、送信はできない。
 * 本番以外では、設定がなくても手元で試せるよう、メモリ上の保存先と仮の鍵を使う。
 */
const isProduction = process.env.NODE_ENV === "production";

interface Shared {
  memory?: MemoryMessageStore;
  postgres?: { url: string; store: Promise<MessageStore> };
}

const shared = ((globalThis as { __oshisenMessages?: Shared }).__oshisenMessages ??=
  {});

function databaseUrl(): string {
  return (
    process.env.MESSAGE_DATABASE_URL ||
    process.env.POSTGRES_URL ||
    process.env.DATABASE_URL ||
    ""
  );
}

async function connect(url: string): Promise<MessageStore> {
  const { default: postgres } = await import("postgres");
  // サーバーレスでは接続をためない。プールを挟む接続（Supabase の transaction pooler、
  // Neon の pooled connection）でも動くよう、prepared statement は使わない。
  const ca = process.env.MESSAGE_DATABASE_CA?.trim();
  const sql = postgres(url, {
    ...(ca ? { ssl: { ca, rejectUnauthorized: true } } : {}),
    max: 1,
    prepare: false,
    idle_timeout: 20,
    connect_timeout: 10,
    onnotice: () => {},
  });
  // Transaction pooler では、同じ接続へ次のSQLを先送りしない。
  const run: SqlRunner = async (text, params) => {
    const connection = await sql.reserve();
    try {
      return await connection.unsafe<Record<string, unknown>[]>(text, params as never[]);
    } finally {
      connection.release();
    }
  };
  return new PostgresMessageStore(run);
}

export async function getMessageStore(): Promise<MessageStore | null> {
  const url = databaseUrl();
  if (url) {
    if (shared.postgres?.url !== url)
      shared.postgres = { url, store: connect(url) };
    return shared.postgres.store;
  }
  if (isProduction) return null;
  return (shared.memory ??= new MemoryMessageStore());
}

export function getMessageSecret(): string | null {
  const secret = process.env.MESSAGE_SECRET ?? "";
  if (secret.length >= 32) return secret;
  return isProduction ? null : "oshisen-local-development-secret-not-for-production";
}

export interface MessageRuntime {
  readonly store: MessageStore;
  readonly secret: string;
}

/** 保存先と秘密鍵がそろっていれば返す。そろっていなければ null（受付は準備中の表示）。 */
export async function getMessageRuntime(): Promise<MessageRuntime | null> {
  const secret = getMessageSecret();
  if (!secret) return null;
  try {
    const store = await getMessageStore();
    return store ? { store, secret } : null;
  } catch {
    return null;
  }
}

export function getMailer(): Mailer | null {
  const apiKey = process.env.RESEND_API_KEY ?? "";
  const from = process.env.MESSAGE_MAIL_FROM ?? "";
  if (apiKey && from) return resendMailer(apiKey, from, contactEmail);
  if (isProduction) return null;
  // 手元確認用：送らずにサーバーのログへ出す。
  return async (mail) => {
    console.info(
      `[messages] メール（未送信・手元確認用）\nTo: ${mail.to}\nSubject: ${mail.subject}\n\n${mail.text}\n`,
    );
  };
}

export interface MessageAdmin {
  readonly id: string;
  /** 確認者として記録する名前。 */
  readonly name: string;
  readonly passwordHash: string;
  readonly totpSecret: string;
}

/** 管理画面に入れる成人の責任者。MESSAGE_ADMINS（JSONの配列）で渡す。 */
export function getMessageAdmins(): readonly MessageAdmin[] {
  try {
    const parsed = JSON.parse(process.env.MESSAGE_ADMINS ?? "[]") as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((entry): entry is MessageAdmin => {
      if (!entry || typeof entry !== "object") return false;
      const { id, name, passwordHash, totpSecret } = entry as Record<string, unknown>;
      return (
        typeof id === "string" &&
        /^[a-z0-9_-]{2,32}$/.test(id) &&
        typeof name === "string" &&
        name.length > 0 &&
        typeof passwordHash === "string" &&
        typeof totpSecret === "string" &&
        totpSecret.length >= 16
      );
    });
  } catch {
    return [];
  }
}

/** 連投制限用の接続元。Vercel が付けるヘッダーを使い、値そのものは保存しない。 */
export function clientIp(headers: Headers): string {
  const forwarded = headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return (
    headers.get("x-real-ip")?.trim() ||
    forwarded ||
    headers.get("cf-connecting-ip")?.trim() ||
    "unknown"
  );
}

/** Cloudflare Turnstile の確認。秘密鍵が未設定なら確認を省く（隠し入力欄の検査は別に行う）。 */
export async function verifyTurnstile(token: unknown, ip: string): Promise<boolean> {
  const secret = process.env.TURNSTILE_SECRET_KEY ?? "";
  if (!secret) return true;
  if (typeof token !== "string" || token === "") return false;
  try {
    const response = await fetch(
      "https://challenges.cloudflare.com/turnstile/v0/siteverify",
      {
        method: "POST",
        body: new URLSearchParams({
          secret,
          response: token,
          ...(ip !== "unknown" ? { remoteip: ip } : {}),
        }),
      },
    );
    const result = (await response.json()) as { success?: boolean };
    return result.success === true;
  } catch {
    return false;
  }
}

/** 同じサイトからの送信だけを受ける（Origin ヘッダーがあれば、接続先のホストと比べる）。 */
export function isSameOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return true;
  try {
    const host =
      request.headers.get("x-forwarded-host") ?? request.headers.get("host");
    return new URL(origin).host === (host ?? new URL(request.url).host);
  } catch {
    return false;
  }
}
