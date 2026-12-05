import { isMessageReceptionOpen } from "../../../../lib/messages/config";
import { verifyStopToken } from "../../../../lib/messages/crypto";
import { getMessageRuntime, isSameOrigin } from "../../../../lib/messages/runtime";
import { stopReceiving } from "../../../../lib/messages/service";

/**
 * 配信メール末尾の「受け取りを止める」ページから呼ばれる。
 * リンクを開いただけ（GET）では止めず、ページのボタンを押したときだけ止める
 * （メールソフトの自動的なリンク確認で止まらないようにするため）。
 */
export async function POST(request: Request) {
  if (!isMessageReceptionOpen) return new Response(null, { status: 404 });
  if (!isSameOrigin(request)) return new Response(null, { status: 403 });
  const form = await request.formData().catch(() => null);
  const candidateId = String(form?.get("c") ?? "");
  const token = String(form?.get("t") ?? "");
  const runtime = await getMessageRuntime();
  const back = (result: string) =>
    new Response(null, {
      status: 303,
      headers: {
        Location: `/messages/stop?${new URLSearchParams({ c: candidateId, t: token, result }).toString()}`,
        "Cache-Control": "no-store",
      },
    });
  if (!runtime || !verifyStopToken(runtime.secret, candidateId, token))
    return back("error");
  try {
    const result = await stopReceiving({ ...runtime, now: new Date() }, candidateId);
    return back(result.ok ? "stopped" : "error");
  } catch (error) {
    console.error("[messages] stop failed", error);
    return back("error");
  }
}
