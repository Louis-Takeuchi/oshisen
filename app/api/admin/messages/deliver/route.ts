import {
  currentAdmin,
  isAdminFormPost,
  seeOther,
} from "../../../../../lib/messages/admin-auth";
import { getMailer } from "../../../../../lib/messages/runtime";
import { runDelivery } from "../../../../../lib/messages/service";
import { publicSiteOrigin } from "../../../../../lib/seo";
import { contactEmail } from "../../../../../lib/site-contact";

/** 候補者ごとに1通ずつ順に送るため、時間に余裕を持たせる。 */
export const maxDuration = 60;

/**
 * 一括送信。選挙期間が終わったあと、事務局が決めた日に、成人の責任者がここから実行する。
 * 送る日を前もって候補者に知らせたことを、実行のたびに確かめる。
 */
export async function POST(request: Request) {
  if (!isAdminFormPost(request)) return new Response(null, { status: 403 });
  const access = await currentAdmin();
  if (!access) return seeOther("/admin/messages/login");
  const form = await request.formData().catch(() => null);
  const back = (params: Record<string, string>) =>
    seeOther(`/admin/messages/delivery?${new URLSearchParams(params).toString()}`);
  if (form?.get("announced") !== "on") return back({ result: "not-announced" });
  const mailer = getMailer();
  if (!mailer) return back({ result: "mail-not-configured" });
  try {
    const report = await runDelivery(
      { store: access.store, secret: access.secret, now: new Date() },
      {
        actor: access.admin.name,
        mailer,
        origin: publicSiteOrigin().origin,
        contactEmail,
      },
    );
    if (report.status === "too-early") return back({ result: "too-early" });
    if (report.failed.length > 0)
      console.error("[messages] delivery incomplete", report);
    return back({
      result: "done",
      mails: String(report.mails),
      messages: String(report.messages),
      held: String(report.held),
      failed: report.failed.join(","),
    });
  } catch (error) {
    console.error("[messages] delivery failed", error);
    return back({ result: "failed" });
  }
}
