import {
  currentAdmin,
  isAdminFormPost,
  seeOther,
} from "../../../../../lib/messages/admin-auth";
import { getMailer } from "../../../../../lib/messages/runtime";
import { approveMessage, rejectMessage } from "../../../../../lib/messages/service";
import { publicSiteOrigin } from "../../../../../lib/seo";
import { contactEmail } from "../../../../../lib/site-contact";

/** 確認の操作（確認済みにする／届けない）。成人の責任者のログインが要る。 */
export async function POST(request: Request) {
  if (!isAdminFormPost(request)) return new Response(null, { status: 403 });
  const access = await currentAdmin();
  if (!access) return seeOther("/admin/messages/login");
  const form = await request.formData().catch(() => null);
  const id = String(form?.get("id") ?? "");
  const action = String(form?.get("action") ?? "");
  const context = { store: access.store, secret: access.secret, now: new Date() };
  const detail = `/admin/messages/${encodeURIComponent(id)}`;
  try {
    if (action === "approve") {
      const result = await approveMessage(
        context,
        access.admin.name,
        id,
        String(form?.get("deliveryBody") ?? ""),
      );
      return seeOther(
        result.ok ? "/admin/messages?done=approved" : `${detail}?error=${result.reason}`,
      );
    }
    if (action === "reject") {
      const mailer = getMailer();
      const result = await rejectMessage(
        context,
        access.admin.name,
        id,
        {
          reason: String(form?.get("reason") ?? ""),
          preserve: form?.get("preserve") === "on",
          notify: form?.get("notify") === "on",
        },
        mailer
          ? {
              mailer,
              rulesUrl: new URL("/message-rules", publicSiteOrigin()).href,
              contactEmail,
            }
          : undefined,
      );
      return seeOther(
        result.ok
          ? `/admin/messages?done=${result.notified ? "rejected-notified" : "rejected"}`
          : `${detail}?error=${result.reason}`,
      );
    }
  } catch (error) {
    console.error("[messages] review failed", error);
    return seeOther(`${detail}?error=failed`);
  }
  return seeOther(detail);
}
