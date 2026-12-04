"use client";
import { useEffect, useRef, useState } from "react";
import { questionTagLabel, type SentQuestion } from "../lib/election2026.ts";
import { getApprovedExplainer } from "../lib/explainers.ts";
import type { QuestionLevel } from "../lib/question-levels.ts";
import {
  QUESTION_SHORT_SPEAKER,
  getQuestionShort,
  questionShortEmbedUrl,
  questionShortThumbnailUrl,
} from "../lib/question-shorts";
import { trackSiteEvent } from "../lib/site-events";
import { QuestionExplainerBody } from "./question-explainer";
import styles from "./question-short.module.css";

function PlayIcon({ size }: { size: number }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="currentColor"
      aria-hidden="true"
    >
      <path d="M8 5.5v13l11-6.5z" />
    </svg>
  );
}

/**
 * 設問ごとの解説ショート動画（仕様 v1.1 4-2・4-3）。
 * 質問文のすぐ下に1行のボタンを置き、押すと下から出るシート（PCは中央の縦長の窓）で再生する。
 * - 動画がない・未承認の設問、スイッチが切れているときは、行ごと出さない。
 * - YouTubeのプレーヤーはシートを開いたときにはじめて読み込み、閉じたら取り外して再生を止める。
 * - シートは <dialog>。開いたら「閉じる」に焦点が移り、Escで閉じ、閉じたら元のボタンに戻る。
 * - 回答の状態はこの部品の外（質問画面）にあるため、開閉しても答えかけの内容は消えない。
 */
export function QuestionShort({
  question,
  level,
  onOpen,
}: {
  question: SentQuestion;
  level: QuestionLevel;
  /** 「次へ」の計測で、この設問のショートを開いたかどうかを残すために呼ぶ。 */
  onOpen?: (questionId: string) => void;
}) {
  const short = getQuestionShort(question.id);
  const dialog = useRef<HTMLDialogElement>(null);
  const rowButton = useRef<HTMLButtonElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const openedAt = useRef<number | null>(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    // Esc・「閉じる」・「質問に戻る」・背景のタップのどれで閉じても、ここを通る。
    const onClose = () => {
      setOpen(false);
      // 元の位置（この行のボタン）に焦点を戻す。Safariはボタンを押しても焦点が移らないため明示する。
      rowButton.current?.focus();
      if (openedAt.current !== null) {
        trackSiteEvent({
          name: "short_close",
          questionId: question.id,
          seconds: (Date.now() - openedAt.current) / 1000,
        });
        openedAt.current = null;
      }
    };
    // シートの外（暗くした背景）を押したら閉じる。キーボードでは Esc と「閉じる」で閉じられる。
    const onBackdrop = (event: MouseEvent) => {
      if (event.target === element) element.close();
    };
    element.addEventListener("close", onClose);
    element.addEventListener("click", onBackdrop);
    return () => {
      element.removeEventListener("close", onClose);
      element.removeEventListener("click", onBackdrop);
    };
  }, [question.id]);

  if (!short) return null;
  const explainer = getApprovedExplainer(question.id);
  const tag = questionTagLabel(question);
  const lengthLabel = short.seconds !== null ? `・${short.seconds}秒` : "";

  function show() {
    const element = dialog.current;
    if (!element || element.open) return;
    element.showModal();
    closeButton.current?.focus();
    openedAt.current = Date.now();
    setOpen(true);
    trackSiteEvent({ name: "short_open", questionId: question.id });
    onOpen?.(question.id);
  }

  function hide() {
    dialog.current?.close();
  }

  return (
    <>
      <button
        ref={rowButton}
        type="button"
        className={styles.row}
        onClick={show}
      >
        <span className={styles.thumb}>
          {/* プレーヤーは開くまで読み込まない。サムネイル画像だけを遅延読み込みする。 */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={questionShortThumbnailUrl(short.videoId)}
            alt=""
            loading="lazy"
            width={45}
            height={80}
          />
          <span className={styles.thumbPlay}>
            <PlayIcon size={12} />
          </span>
        </span>
        <span className={styles.rowText}>
          <span className={styles.rowLabel}>60秒でわかる</span>
          <strong className={styles.rowTitle}>この質問のポイント</strong>
          <span className={styles.rowMeta}>
            話す人：{QUESTION_SHORT_SPEAKER}
            {lengthLabel}
          </span>
        </span>
        <span className={styles.rowAction}>
          見る
          <PlayIcon size={11} />
        </span>
      </button>

      <dialog
        ref={dialog}
        className={styles.sheet}
        aria-labelledby={`short-title-${question.id}`}
      >
        <div className={styles.sheetInner}>
          <div className={styles.sheetHead}>
            <div>
              <p className={styles.sheetTag}>{tag}</p>
              <h2 id={`short-title-${question.id}`} className={styles.sheetTitle}>
                この質問のポイント
              </h2>
            </div>
            <button
              ref={closeButton}
              type="button"
              className={styles.closeButton}
              onClick={hide}
            >
              閉じる
            </button>
          </div>
          <div className={styles.player}>
            {open && (
              <iframe
                src={questionShortEmbedUrl(short.videoId)}
                title={`${tag}：この質問のポイント（話す人：${QUESTION_SHORT_SPEAKER}）`}
                allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                allowFullScreen
                referrerPolicy="origin"
              />
            )}
          </div>
          <p className={styles.playerMeta}>
            話す人：{QUESTION_SHORT_SPEAKER}
            {lengthLabel}
          </p>
          {(explainer || short.transcript) && (
            <details className={styles.transcript}>
              <summary>動画の内容を文字で読む</summary>
              {explainer ? (
                <QuestionExplainerBody explainer={explainer} level={level} />
              ) : (
                <p className={styles.transcriptText}>{short.transcript}</p>
              )}
            </details>
          )}
          <button type="button" className={styles.backButton} onClick={hide}>
            質問に戻る
          </button>
        </div>
      </dialog>
    </>
  );
}
