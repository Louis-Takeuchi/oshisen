import {
  isMessageIntakeClosed,
  isMessageReceptionOpen,
} from "@/lib/messages/config";
import { recipientStatusLabels } from "@/lib/messages/fields";
import {
  clientIp,
  getMessageRuntime,
  isSameOrigin,
  verifyTurnstile,
} from "@/lib/messages/runtime";
import { submitMessage } from "@/lib/messages/service";
import { messageErrorText } from "@/lib/messages/validate";

/**
 * 送信API。画面側と同じ検査（文字数・URL・連投・ボット）をサーバーでも行う。
 * 受け取るのはフォームの項目だけ。診断の回答・一致度は受け取らず、保存もしない。
 */
const MAX_REQUEST_BYTES = 20_000;

function json(body: Record<string, unknown>, status: number) {
  return Response.json(body, {
    status,
    headers: { "Cache-Control": "no-store" },
  });
}

export async function POST(request: Request) {
  if (!isMessageReceptionOpen) return json({ ok: false, error: "closed" }, 404);
  // 受付を締めたあとは、フォームを経由しない送信も受け付けない。
  if (isMessageIntakeClosed)
    return json(
      {
        ok: false,
        error: "intake-closed",
        message: "メッセージの受付は終了しました。",
      },
      403,
    );
  if (!isSameOrigin(request)) return json({ ok: false, error: "forbidden" }, 403);

  let payload: Record<string, unknown>;
  try {
    const text = await request.text();
    if (text.length > MAX_REQUEST_BYTES)
      return json({ ok: false, error: "too-large" }, 413);
    const parsed = JSON.parse(text) as unknown;
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed))
      throw new Error("not an object");
    payload = parsed as Record<string, unknown>;
  } catch {
    return json({ ok: false, error: "bad-request" }, 400);
  }

  const now = new Date();
  // 隠し入力欄に何か入っていたら自動送信とみなし、保存せずに受け付けたように返す。
  if (typeof payload.website === "string" && payload.website !== "")
    return json({ ok: true }, 200);

  const runtime = await getMessageRuntime();
  if (!runtime)
    return json(
      {
        ok: false,
        error: "unavailable",
        message: "いまは送信できません。時間をおいて、もう一度お試しください。",
      },
      503,
    );

  const ip = clientIp(request.headers);
  if (!(await verifyTurnstile(payload.turnstileToken, ip)))
    return json(
      {
        ok: false,
        error: "bot-check",
        message: "確認に失敗しました。ページを読み込み直して、もう一度お試しください。",
      },
      400,
    );

  let result;
  try {
    result = await submitMessage(
      { ...runtime, now },
      typeof payload.candidateId === "string" ? payload.candidateId : "",
      payload,
      ip,
    );
  } catch (error) {
    console.error("[messages] submit failed", error);
    return json(
      {
        ok: false,
        error: "unavailable",
        message: "いまは送信できません。時間をおいて、もう一度お試しください。",
      },
      503,
    );
  }

  if (result.ok) return json({ ok: true }, 200);
  switch (result.reason) {
    case "invalid":
      return json(
        {
          ok: false,
          error: "invalid",
          errors: result.errors,
          message: Object.values(result.errors)
            .map((code) => messageErrorText[code])
            .join(" "),
        },
        400,
      );
    case "rate-limited":
      return json(
        {
          ok: false,
          error: "rate-limited",
          message:
            result.scope === "candidate"
              ? "同じ候補者へのメッセージは、10分に1通までです。時間をおいて送ってください。"
              : "メッセージを送れるのは、1日に10通までです。",
        },
        429,
      );
    case "not-accepting":
      return json(
        {
          ok: false,
          error: "not-accepting",
          status: result.status,
          message: `この候補者へのメッセージは、いま受け付けていません（${recipientStatusLabels[result.status]}）。`,
        },
        409,
      );
    case "paused":
      return json(
        {
          ok: false,
          error: "paused",
          message: "きょうはメッセージの受け付けを休んでいます。",
        },
        409,
      );
    default:
      return json({ ok: false, error: "not-found" }, 404);
  }
}
