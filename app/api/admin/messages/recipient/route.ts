import {
  currentAdmin,
  isAdminFormPost,
  seeOther,
} from "../../../../../lib/messages/admin-auth";
import { updateRecipient } from "../../../../../lib/messages/service";

/** 候補者の受信設定（状態・届け先・同意の記録）の変更。成人の責任者のログインが要る。 */
export async function POST(request: Request) {
  if (!isAdminFormPost(request)) return new Response(null, { status: 403 });
  const access = await currentAdmin();
  if (!access) return seeOther("/admin/messages/login");
  const form = await request.formData().catch(() => null);
  const text = (name: string) => String(form?.get(name) ?? "").trim();
  const candidateId = text("candidateId");
  // 同意した日時は日本時間で入力する。
  const consentLocal = text("consentAt");
  const consentAt = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(consentLocal)
    ? new Date(`${consentLocal}:00+09:00`).toISOString()
    : null;
  const continueValue = text("continueAfterElection");
  const back = (result: string) =>
    seeOther(
      `/admin/messages/recipients?${new URLSearchParams({ c: candidateId, result }).toString()}#${encodeURIComponent(candidateId)}`,
    );
  try {
    const result = await updateRecipient(
      { store: access.store, secret: access.secret, now: new Date() },
      access.admin.name,
      {
        candidateId,
        status: text("status"),
        deliveryEmail: text("deliveryEmail"),
        consentAt,
        consentBy: text("consentBy"),
        continueAfterElection:
          continueValue === "yes" ? true : continueValue === "no" ? false : null,
        note: text("note"),
      },
    );
    return back(result.ok ? (result.held > 0 ? `saved-held-${result.held}` : "saved") : result.reason);
  } catch (error) {
    console.error("[messages] recipient update failed", error);
    return back("failed");
  }
}
