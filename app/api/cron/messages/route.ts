import { timingSafeEqual } from "node:crypto";
import { isMessageReceptionOpen } from "../../../../lib/messages/config";
import { getMessageRuntime } from "../../../../lib/messages/runtime";
import { runRetention } from "../../../../lib/messages/service";

/**
 * 1日1回、Vercel Cron が呼び出す（vercel.json）。保存期間が来たメッセージを消すだけ。
 * 候補者への送信はここでは行わない。一括送信は、事務局が決めた日に、
 * 成人の責任者が管理画面（/admin/messages/delivery）から実行する。
 * 呼び出しには CRON_SECRET が要る（Vercel が Authorization ヘッダーに付ける）。
 */
function authorized(request: Request): boolean {
  const secret = process.env.CRON_SECRET ?? "";
  if (secret.length < 16) return false;
  const given = Buffer.from(request.headers.get("authorization") ?? "");
  const expected = Buffer.from(`Bearer ${secret}`);
  return given.length === expected.length && timingSafeEqual(given, expected);
}

export async function GET(request: Request) {
  const headers = { "Cache-Control": "no-store" };
  // 受付を始める前は、鍵の有無にかかわらず何もしない。
  if (!isMessageReceptionOpen)
    return Response.json({ status: "closed" }, { headers });
  if (!authorized(request)) return new Response("Unauthorized", { status: 401 });
  const runtime = await getMessageRuntime();
  if (!runtime)
    return Response.json({ status: "store-unavailable" }, { status: 503, headers });
  try {
    const retention = await runRetention({ ...runtime, now: new Date() });
    return Response.json({ retention }, { headers });
  } catch (error) {
    console.error("[messages] cron failed", error);
    return Response.json({ status: "error" }, { status: 500, headers });
  }
}
