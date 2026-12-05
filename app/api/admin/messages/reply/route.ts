import {
  currentAdmin,
  isAdminFormPost,
  seeOther,
} from "../../../../../lib/messages/admin-auth";
import { getMailer } from "../../../../../lib/messages/runtime";
import { forwardReply } from "../../../../../lib/messages/service";
import { contactEmail } from "../../../../../lib/site-contact";

/**
 * 候補者からの返信を、送信者がフォームに書いたメールアドレスへ転送する。
 * 成人の責任者のログインが要る。返信の本文は書き換えない。
 */
export async function POST(request: Request) {
  if (!isAdminFormPost(request)) return new Response(null, { status: 403 });
  const access = await currentAdmin();
  if (!access) return seeOther("/admin/messages/login");
  const form = await request.formData().catch(() => null);
  const id = String(form?.get("id") ?? "");
  const detail = `/admin/messages/${encodeURIComponent(id)}`;
  // 返信が届いた日時は日本時間で入力する。
  const receivedLocal = String(form?.get("receivedAt") ?? "").trim();
  const receivedAt = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(receivedLocal)
    ? new Date(`${receivedLocal}:00+09:00`).toISOString()
    : null;
  if (form?.get("checked") !== "on")
    return seeOther(`${detail}?error=reply-not-checked#reply`);
  const mailer = getMailer();
  if (!mailer) return seeOther(`${detail}?error=mail-not-configured#reply`);
  try {
    const result = await forwardReply(
      { store: access.store, secret: access.secret, now: new Date() },
      access.admin.name,
      { id, replyBody: String(form?.get("replyBody") ?? ""), receivedAt },
      { mailer, contactEmail },
    );
    return seeOther(
      result.ok
        ? `${detail}?done=reply-forwarded#reply`
        : `${detail}?error=reply-${result.reason}#reply`,
    );
  } catch (error) {
    console.error("[messages] reply forward failed", error);
    return seeOther(`${detail}?error=failed#reply`);
  }
}
