import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getCandidate2026 } from "../../../../lib/candidates2026";
import {
  isMessageReceptionOpen,
  isReceptionPausedAt,
} from "../../../../lib/messages/config";
import {
  initialThemeFor,
  type RecipientStatus,
} from "../../../../lib/messages/fields";
import { getMessageRuntime } from "../../../../lib/messages/runtime";
import { recipientStatusOf } from "../../../../lib/messages/service";
import { pageMetadata } from "../../../../lib/seo";
import {
  MessageForm,
  type MessageFormState,
} from "../../../../components/message-form";

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ from?: string | string[]; q?: string | string[] }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const candidate = getCandidate2026(id);
  if (!isMessageReceptionOpen || !candidate) notFound();
  return pageMetadata(`/candidates/${candidate.id}/message`, {
    title: `${candidate.name}さんにメッセージを送る`,
    description:
      "オシセンの事務局（成人の責任者）が内容を確認し、選挙が終わったあとに、候補者本人へまとめて届けます。",
    index: false,
  });
}

/**
 * 送信フォーム（入力 → 確認 → 完了）。結果画面と候補者ページの両方からここに来る。
 * URLで受け取るのは出どころ（from）と設問ID（q）だけ。一致度や利用者の回答は載せない。
 * 受け取りに同意していない候補者には、フォームを出さず状態ラベルだけを出す。
 */
export default async function Page({ params, searchParams }: Props) {
  const { id } = await params;
  const candidate = getCandidate2026(id);
  if (!isMessageReceptionOpen || !candidate) notFound();
  const { from, q } = await searchParams;
  const source = from === "results" ? "results" : "profile";
  const now = new Date();

  let state: MessageFormState;
  const runtime = await getMessageRuntime();
  if (!runtime) state = { kind: "unavailable" };
  else if (isReceptionPausedAt(now)) state = { kind: "paused-today" };
  else {
    let status: RecipientStatus | null = null;
    try {
      status = await recipientStatusOf(runtime.store, candidate.id);
    } catch (error) {
      console.error("[messages] status lookup failed", error);
    }
    state =
      status === null
        ? { kind: "unavailable" }
        : status === "accepting"
          ? { kind: "form" }
          : { kind: "status", status };
  }

  return (
    <MessageForm
      candidate={candidate}
      source={source}
      initialTheme={
        source === "results" ? initialThemeFor(candidate.district, q) : ""
      }
      state={state}
      turnstileSiteKey={process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY ?? ""}
    />
  );
}
