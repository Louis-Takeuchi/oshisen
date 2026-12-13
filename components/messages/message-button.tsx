"use client";
import Link from "next/link";
import type { Candidate2026 } from "@/lib/candidates2026.ts";
import {
  MESSAGE_INTAKE_CLOSED_LABEL,
  isMessageIntakeClosed,
  isMessageReceptionOpen,
} from "@/lib/messages/config.ts";
import { messageFormPath, type MessageSource } from "@/lib/messages/fields.ts";
import styles from "./message-button.module.css";

export function MailIcon() {
  return (
    <svg
      className={styles.icon}
      viewBox="0 0 24 24"
      width="16"
      height="16"
      aria-hidden="true"
    >
      <rect
        x="3"
        y="5"
        width="18"
        height="14"
        rx="2.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
      />
      <path
        d="M4 7.5l8 6 8-6"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** 押された数だけを出どころ別に数える。候補者ID・回答・端末の情報は送らない。 */
function countClick(source: MessageSource) {
  try {
    const body = JSON.stringify({ from: source });
    if (navigator.sendBeacon?.("/api/messages/click", body)) return;
    void fetch("/api/messages/click", { method: "POST", body, keepalive: true });
  } catch {
    /* 計測できなくても、画面の移動は止めない。 */
  }
}

/**
 * 候補者宛てのメッセージ送信フォームへのボタン。
 * 全候補者に同じ文言・色・大きさで出す（回答の有無や受け取りの同意で出し分けない）。
 * リンクに載せるのは出どころと設問IDだけで、利用者の回答や一致度は載せない。
 */
export function MessageButton({
  candidate,
  source,
  questionId,
  wide = false,
}: {
  candidate: Pick<Candidate2026, "id" | "name">;
  source: MessageSource;
  questionId?: string;
  wide?: boolean;
}) {
  if (!isMessageReceptionOpen) return null;
  // 受付を締めたあとは、全候補者に同じ「受付終了」の表示（押せない）。
  if (isMessageIntakeClosed)
    return (
      <span className={`${styles.closed} ${wide ? styles.wide : ""}`}>
        {MESSAGE_INTAKE_CLOSED_LABEL}
      </span>
    );
  return (
    <Link
      href={messageFormPath(candidate.id, source, questionId)}
      className={`${styles.button} ${wide ? styles.wide : ""}`}
      aria-label={`${candidate.name}さんにメッセージを送る`}
      prefetch={false}
      onClick={() => countClick(source)}
    >
      <MailIcon />
      {source === "results"
        ? "この人にメッセージを送ってみる"
        : "この人にメッセージを送る"}
    </Link>
  );
}
