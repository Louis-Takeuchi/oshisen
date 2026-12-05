import { isMessageReceptionOpen } from "../../../../lib/messages/config";
import { getMessageRuntime, isSameOrigin } from "../../../../lib/messages/runtime";
import { recordButtonClick } from "../../../../lib/messages/service";

/**
 * メッセージのボタンが押された数を、出どころ（結果画面／候補者ページ）別に数える。
 * 候補者ID・利用者の回答・端末の情報は受け取らない。内部でだけ見る。
 */
export async function POST(request: Request) {
  if (!isMessageReceptionOpen) return new Response(null, { status: 404 });
  if (!isSameOrigin(request)) return new Response(null, { status: 403 });
  try {
    const text = await request.text();
    if (text.length > 200) return new Response(null, { status: 413 });
    const { from } = JSON.parse(text) as { from?: unknown };
    const runtime = await getMessageRuntime();
    if (runtime) await recordButtonClick({ store: runtime.store, now: new Date() }, from);
  } catch {
    /* 計測の失敗は画面に影響させない。 */
  }
  return new Response(null, { status: 204 });
}
