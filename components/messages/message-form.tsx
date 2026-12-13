"use client";
import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import type { Candidate2026 } from "@/lib/candidates2026.ts";
import { districtLabels, questionsForDistrict } from "@/lib/election2026.ts";
import {
  BODY_MAX_CHARS,
  BODY_MIN_CHARS,
  MESSAGE_INTAKE_CLOSED_LABEL,
  MESSAGE_INTAKE_CLOSED_NOTE,
  NICKNAME_MAX_CHARS,
  UNCONSENTED_RETENTION_DAYS,
} from "@/lib/messages/config.ts";
import {
  ageBandLabel,
  ageBands,
  areaLabel,
  areas,
  recipientStatusLabels,
  themeLabel,
  themeOptionsFor,
  type AgeBand,
  type Area,
  type MessageSource,
  type RecipientStatus,
} from "@/lib/messages/fields.ts";
import {
  countChars,
  displayNickname,
  looksLikePersonalInfo,
  messageErrorText,
  normalizeBody,
  validateMessage,
  type MessageErrors,
} from "@/lib/messages/validate.ts";
import { explainerLevel } from "@/lib/question-levels.ts";
import { CandidatePhoto } from "@/components/candidates/candidate-photo";
import { useQuestionLevel } from "@/components/questions/question-level";
import styles from "./message-form.module.css";

export type MessageFormState =
  /** 受け付ける。status は受付中・依頼中・受付準備中のどれか（同意前なら事務局が預かる）。 */
  | { readonly kind: "form"; readonly status: RecipientStatus }
  /** 受付停止中・不参加の候補者：フォームを出さず、中立的な状態ラベルだけを出す。 */
  | { readonly kind: "status"; readonly status: RecipientStatus }
  | { readonly kind: "paused-today" }
  /** 受付を締めたあと（仕様 v1.2 8-2）：受付終了の案内と、候補者ページへ戻るリンクだけ。 */
  | { readonly kind: "intake-closed" }
  | { readonly kind: "unavailable" };

type Step = "input" | "confirm" | "done";

/** 4-1 注意書き（3行、常に表示）。「やさしい／ふつう」の切り替えに対応する。 */
const REPLY_NOTE =
  "候補者から返信があった場合は、一括送信から30日以内に事務局へ届いたものだけ、メールアドレスを書いた人に転送します。";

const notes = {
  normal: [
    "オシセンの事務局（成人の責任者）が内容を確認し、選挙が終わったあとに、候補者ごとにまとめて一括で届けます。",
    REPLY_NOTE,
    "あなたのメールアドレスや、質問への回答は候補者に渡しません。",
  ],
  easy: [
    "オシセンの大人のスタッフが読んでから、選挙のあとに、まとめて候補者に届けます。",
    "候補者から返事があったときは、まとめて届けた日から30日のあいだに届いたものだけ、メールアドレスを書いた人に送ります。",
    "あなたのメールアドレスと、質問への答えは、候補者に伝えません。",
  ],
} as const;

const copy = {
  normal: {
    delivery: "届けるのは選挙が終わったあと（12月14日以降）",
    rules:
      "悪口・おどし・差別、ほかの人の個人情報、宣伝や勧誘、同じ内容のくり返し、なりすまし、お金や便宜を求めるもの。こうしたメッセージは届けません。",
  },
  easy: {
    delivery: "届けるのは選挙のあと（12月14日から）",
    rules:
      "悪口、おどし、差別、ほかの人の名前や住所など、宣伝、同じ文をなんども送ること、ほかの人のふり、お金や物をたのむこと。こういうメッセージは届けません。",
  },
} as const;

/**
 * フォームの上と受付完了の画面に出す、受け取りの状態。どの候補者にも同じ形で出し、
 * 同意する前の候補者宛ては「事務局が預かり、同意があったときだけ届ける」ことを先に伝える。
 */
const receiveCopy = {
  normal: {
    accepting:
      "この候補者は、オシセンからのメッセージの受け取りに同意しています。",
    waiting:
      `この候補者は、まだメッセージの受け取りに同意していません。送ったメッセージはオシセンの事務局が預かって確認し、受け取るかどうかを候補者に尋ねます。届けるのは、候補者が同意した場合だけです。受付から${UNCONSENTED_RETENTION_DAYS}日のうちに同意がなければ、届けずに消します。`,
    waitingDone:
      `この候補者は、まだメッセージの受け取りに同意していません。受け取るかどうかを事務局から尋ね、同意があった場合にだけ届けます。受付から${UNCONSENTED_RETENTION_DAYS}日のうちに同意がなければ、届けずに消します。`,
  },
  easy: {
    accepting: "この人は、オシセンからのメッセージを受け取ると決めています。",
    waiting:
      `この人は、まだメッセージを受け取るかどうかを決めていません。オシセンがメッセージをあずかって読み、受け取るかどうかを本人に聞きます。受け取ると決めたときだけ届けます。${UNCONSENTED_RETENTION_DAYS}日たっても決まらなければ、届けずに消します。`,
    waitingDone:
      `この人は、まだメッセージを受け取るかどうかを決めていません。オシセンが本人に聞いて、受け取ると決めたときだけ届けます。${UNCONSENTED_RETENTION_DAYS}日たっても決まらなければ、届けずに消します。`,
  },
} as const;

function ReceiveStatusCard({
  status,
  easy,
  done = false,
}: {
  status: RecipientStatus;
  easy: boolean;
  done?: boolean;
}) {
  const words = receiveCopy[easy ? "easy" : "normal"];
  return (
    <section className={styles.statusCard} aria-label="受け取りの状態">
      <span className={styles.statusLabel}>
        {recipientStatusLabels[status]}
      </span>
      <p className={styles.statusText}>
        {status === "accepting"
          ? words.accepting
          : done
            ? words.waitingDone
            : words.waiting}
      </p>
    </section>
  );
}

declare global {
  interface Window {
    turnstile?: {
      render(
        element: HTMLElement,
        options: {
          sitekey: string;
          callback: (token: string) => void;
          "expired-callback"?: () => void;
          "error-callback"?: () => void;
        },
      ): string;
      remove(widgetId: string): void;
    };
  }
}

const TURNSTILE_SRC =
  "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";

/** 確認画面でだけ読み込む、見えにくいボット確認。サイトキーが未設定なら何も出さない。 */
function Turnstile({
  siteKey,
  onToken,
}: {
  siteKey: string;
  onToken: (token: string) => void;
}) {
  const container = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!siteKey) return;
    let widgetId: string | null = null;
    let cancelled = false;
    const render = () => {
      if (cancelled || !container.current || !window.turnstile) return;
      widgetId = window.turnstile.render(container.current, {
        sitekey: siteKey,
        callback: onToken,
        "expired-callback": () => onToken(""),
        "error-callback": () => onToken(""),
      });
    };
    if (window.turnstile) render();
    else {
      let script = document.querySelector<HTMLScriptElement>(
        `script[src="${TURNSTILE_SRC}"]`,
      );
      if (!script) {
        script = document.createElement("script");
        script.src = TURNSTILE_SRC;
        script.async = true;
        document.head.appendChild(script);
      }
      script.addEventListener("load", render);
    }
    return () => {
      cancelled = true;
      if (widgetId !== null) window.turnstile?.remove(widgetId);
    };
  }, [siteKey, onToken]);
  if (!siteKey) return null;
  return <div ref={container} className={styles.turnstile} />;
}

function DeliveryPill({ easy }: { easy: boolean }) {
  return (
    <span className={styles.pill}>{copy[easy ? "easy" : "normal"].delivery}</span>
  );
}

function RecipientCard({ candidate }: { candidate: Candidate2026 }) {
  return (
    <div className={styles.recipient}>
      <CandidatePhoto candidate={candidate} size={56} />
      <div>
        <p className={styles.recipientLabel}>宛先</p>
        <p className={styles.recipientName}>{candidate.name}</p>
        <p className={styles.recipientDistrict}>
          {districtLabels[candidate.district]}
        </p>
      </div>
    </div>
  );
}

export function MessageForm({
  candidate,
  source,
  initialTheme,
  state,
  turnstileSiteKey,
}: {
  candidate: Candidate2026;
  source: MessageSource;
  initialTheme: string;
  state: MessageFormState;
  turnstileSiteKey: string;
}) {
  const { level, setLevel } = useQuestionLevel();
  const easy = explainerLevel(level) === "easy";
  const text = copy[easy ? "easy" : "normal"];
  const formId = useId();
  const heading = useRef<HTMLHeadingElement>(null);

  const [step, setStep] = useState<Step>("input");
  const [theme, setTheme] = useState(initialTheme);
  const [body, setBody] = useState("");
  const [nickname, setNickname] = useState("");
  const [ageBand, setAgeBand] = useState<AgeBand>("none");
  const [area, setArea] = useState<Area>("none");
  const [email, setEmail] = useState("");
  const [agree, setAgree] = useState(false);
  const [website, setWebsite] = useState("");
  const [errors, setErrors] = useState<MessageErrors>({});
  const [serverError, setServerError] = useState("");
  const [sending, setSending] = useState(false);
  const [turnstileToken, setTurnstileToken] = useState("");
  const [closedStatus, setClosedStatus] = useState<RecipientStatus | null>(null);

  const back =
    source === "results"
      ? { href: "/results", label: "回答の見直しに戻る" }
      : {
          href: `/candidates/${candidate.id}`,
          label: `${candidate.name}さんのページに戻る`,
        };
  const themes = themeOptionsFor(candidate.district);
  const length = countChars(normalizeBody(body));
  const questionCount = questionsForDistrict(candidate.district).length;

  const moved = useRef(false);
  const goTo = (next: Step) => {
    moved.current = true;
    setStep(next);
  };
  // 画面が切り替わったことが分かるよう、先頭に戻して見出しへフォーカスを移す。
  useEffect(() => {
    if (!moved.current) return;
    moved.current = false;
    window.scrollTo({ top: 0 });
    heading.current?.focus({ preventScroll: true });
  }, [step]);
  /** 直した項目のエラー表示は、その場で消す。 */
  const clearError = (field: keyof MessageErrors) =>
    setErrors((current) => {
      if (!current[field]) return current;
      const next = { ...current };
      delete next[field];
      return next;
    });

  const form = { source, theme, body, nickname, ageBand, area, email, agree };

  const toConfirm = (event: React.FormEvent) => {
    event.preventDefault();
    const checked = validateMessage(form, candidate.district);
    setServerError("");
    if (!checked.ok) {
      setErrors(checked.errors);
      const first = (["theme", "body", "nickname", "email", "agree"] as const).find(
        (field) => checked.errors[field],
      );
      if (first) document.getElementById(`${formId}-${first}`)?.focus();
      return;
    }
    setErrors({});
    goTo("confirm");
  };

  const send = async () => {
    if (sending) return;
    setSending(true);
    setServerError("");
    try {
      const response = await fetch("/api/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        // 送るのはフォームの項目だけ。質問への回答や保存した候補は含めない。
        body: JSON.stringify({
          candidateId: candidate.id,
          ...form,
          website,
          turnstileToken,
        }),
      });
      const result = (await response.json().catch(() => null)) as {
        ok?: boolean;
        error?: string;
        errors?: MessageErrors;
        status?: RecipientStatus;
        message?: string;
      } | null;
      if (response.ok && result?.ok) {
        goTo("done");
        return;
      }
      if (result?.error === "invalid" && result.errors) {
        setErrors(result.errors);
        goTo("input");
        return;
      }
      if (result?.error === "not-accepting" && result.status) {
        setClosedStatus(result.status);
        goTo("input");
        return;
      }
      setServerError(
        result?.message ??
          "送信できませんでした。時間をおいて、もう一度お試しください。",
      );
    } catch {
      setServerError(
        "送信できませんでした。通信の状態を確かめて、もう一度お試しください。",
      );
    } finally {
      setSending(false);
    }
  };

  const backLink = (
    <Link href={back.href} className="quiet-link">
      ← {back.label}
    </Link>
  );

  const closed: MessageFormState =
    closedStatus !== null ? { kind: "status", status: closedStatus } : state;

  if (closed.kind !== "form")
    return (
      <main id="main" className={`container ${styles.page}`}>
        {backLink}
        <p className="eyebrow">MESSAGE / メッセージを送る</p>
        <h1 className={styles.title}>この人にメッセージを送る</h1>
        <RecipientCard candidate={candidate} />
        <section className={styles.statusCard} aria-label="受け付けの状態">
          {closed.kind === "status" ? (
            <>
              <span className={styles.statusLabel}>
                {recipientStatusLabels[closed.status]}
              </span>
              <p className={styles.statusText}>
                {closed.status === "paused"
                  ? "この候補者へのメッセージは、いま受け付けを止めています。"
                  : closed.status === "declined"
                    ? "この候補者へのメッセージは、受け付けていません。"
                    : "この候補者は、まだオシセンからのメッセージを受け付けていません。受け付けが始まると、ここから送れるようになります。"}
              </p>
              <p className={styles.statusNote}>
                状態は「受付中」「依頼中」「受付準備中」「受付停止中」「本人から不参加の連絡」のどれかで表示します。どの候補者にも同じ表示です。
              </p>
            </>
          ) : closed.kind === "intake-closed" ? (
            <>
              <p className={styles.statusText}>{MESSAGE_INTAKE_CLOSED_LABEL}</p>
              <p className={styles.statusText}>{MESSAGE_INTAKE_CLOSED_NOTE}</p>
            </>
          ) : closed.kind === "paused-today" ? (
            <p className={styles.statusText}>
              きょうはメッセージの受け付けを休んでいます。あす以降に、もう一度開いてください。
            </p>
          ) : (
            <p className={styles.statusText}>
              いまはメッセージを送れません。時間をおいて、もう一度開いてください。
            </p>
          )}
        </section>
        <Link href={back.href} className={`button secondary ${styles.wide}`}>
          {back.label}
        </Link>
      </main>
    );

  if (step === "done")
    return (
      <main id="main" className={`container ${styles.page}`}>
        <span className={styles.doneMark} aria-hidden="true">
          <svg viewBox="0 0 24 24" width="28" height="28">
            <path
              d="M5 12.5l4.5 4.5L19 7.5"
              fill="none"
              stroke="currentColor"
              strokeWidth="3"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </span>
        <h1 className={styles.title} ref={heading} tabIndex={-1}>
          受け付けました
        </h1>
        <p className={styles.doneLead}>
          {candidate.name}さんへのメッセージを受け付けました。
        </p>
        {state.kind === "form" && (
          <ReceiveStatusCard status={state.status} easy={easy} done />
        )}
        <div className={styles.deliveryCard}>
          <p className={styles.deliveryLabel}>届く日</p>
          <p className={styles.deliveryDate}>選挙が終わったあと</p>
          <p className={styles.deliveryText}>
            2026年12月14日以降に、事務局が確認したメッセージを、候補者ごとに1通のメールにまとめて一括で届けます。送る日は事務局が決めます。それより前には、候補者に何も送りません。
          </p>
        </div>
        <ul className={styles.doneNotes}>
          <li>
            送信ルールに反する内容は届けません。メールアドレスを書いた場合は、そのときだけ理由の区分をお知らせします。
          </li>
          <li>{REPLY_NOTE}</li>
        </ul>
        <div className={styles.actions}>
          {source === "results" && (
            <Link href="/results" className={`button secondary ${styles.wide}`}>
              回答の見直しに戻る
            </Link>
          )}
          <Link href="/candidates" className={`button secondary ${styles.wide}`}>
            候補者の一覧へ
          </Link>
        </div>
      </main>
    );

  if (step === "confirm") {
    const sendDisabled = sending || (turnstileSiteKey !== "" && !turnstileToken);
    return (
      <main id="main" className={`container ${styles.page}`}>
        <p className="eyebrow">MESSAGE / 確認</p>
        <h1 className={styles.title} ref={heading} tabIndex={-1}>
          この内容で送りますか？
        </h1>
        <DeliveryPill easy={easy} />
        <section
          className={styles.confirmCard}
          aria-label={`${candidate.name}さんに届く内容`}
        >
          <h2>{candidate.name}さんに届く内容</h2>
          <dl>
            <div>
              <dt>テーマ</dt>
              <dd>{themeLabel(theme)}</dd>
            </div>
            <div>
              <dt>伝えたいこと</dt>
              <dd className={styles.confirmBody}>{normalizeBody(body)}</dd>
            </div>
            <div>
              <dt>呼び名</dt>
              <dd>{displayNickname(nickname)}</dd>
            </div>
            <div>
              <dt>年代</dt>
              <dd>{ageBandLabel(ageBand)}</dd>
            </div>
            <div>
              <dt>住まい</dt>
              <dd>{areaLabel(area)}</dd>
            </div>
          </dl>
        </section>
        <section
          className={styles.privateCard}
          aria-label="候補者には届かないもの"
        >
          <h2>候補者には届かないもの</h2>
          <dl>
            <div>
              <dt>メール</dt>
              <dd>{email.trim() === "" ? "入力なし" : email.trim()}</dd>
            </div>
            <div>
              <dt>回答</dt>
              <dd>あなたの{questionCount}問の回答は送りません</dd>
            </div>
          </dl>
        </section>
        {looksLikePersonalInfo(body) && (
          <p className={styles.warning} role="note">
            個人情報が含まれていませんか。電話番号やメールアドレスのような文字があります。このまま送ることもできますが、事務局が確認して伏せることがあります。
          </p>
        )}
        <p className={styles.confirmNote}>
          送ったあとは取り消せません。事務局が送信ルールに沿って確認し、ルールに反するものは届けません。
        </p>
        <Turnstile siteKey={turnstileSiteKey} onToken={setTurnstileToken} />
        {serverError && (
          <p className={styles.error} role="alert">
            {serverError}
          </p>
        )}
        <div className={styles.actions}>
          <button
            type="button"
            className={`button primary ${styles.wide}`}
            disabled={sendDisabled}
            onClick={send}
          >
            {sending ? "送信しています…" : "送信する"}
          </button>
          <button
            type="button"
            className={`button secondary ${styles.wide}`}
            disabled={sending}
            onClick={() => goTo("input")}
          >
            ← 書き直す
          </button>
        </div>
      </main>
    );
  }

  const errorText = (field: keyof MessageErrors) => {
    const code = errors[field];
    return code ? (
      <p className={styles.error} id={`${formId}-${field}-error`} role="alert">
        {messageErrorText[code]}
      </p>
    ) : null;
  };
  const describedBy = (field: keyof MessageErrors, hint?: string) =>
    [errors[field] ? `${formId}-${field}-error` : "", hint ?? ""]
      .filter(Boolean)
      .join(" ") || undefined;

  return (
    <main id="main" className={`container ${styles.page}`}>
      {backLink}
      <p className="eyebrow">MESSAGE / メッセージを送る</p>
      <h1 className={styles.title} ref={heading} tabIndex={-1}>
        この人にメッセージを送る
      </h1>
      <RecipientCard candidate={candidate} />
      {state.kind === "form" && (
        <ReceiveStatusCard status={state.status} easy={easy} />
      )}

      <section className={styles.notes} aria-label="送る前に知っておくこと">
        <div className={styles.notesHead}>
          <DeliveryPill easy={easy} />
          <div
            className={styles.levelSwitch}
            role="group"
            aria-label="ことばのレベル"
          >
            <button
              type="button"
              aria-pressed={easy}
              onClick={() => setLevel("easy")}
            >
              やさしい
            </button>
            <button
              type="button"
              aria-pressed={!easy}
              onClick={() => setLevel("original")}
            >
              ふつう
            </button>
          </div>
        </div>
        <ul>
          {notes[easy ? "easy" : "normal"].map((note) => (
            <li key={note}>{note}</li>
          ))}
        </ul>
      </section>

      <form className={styles.form} onSubmit={toConfirm} noValidate>
        <div className={styles.field}>
          <label htmlFor={`${formId}-theme`}>
            テーマ <span className={styles.optional}>任意</span>
          </label>
          <select
            id={`${formId}-theme`}
            value={theme}
            onChange={(event) => {
              setTheme(event.target.value);
              clearError("theme");
            }}
            aria-describedby={describedBy(
              "theme",
              initialTheme ? `${formId}-theme-hint` : undefined,
            )}
          >
            <option value="">選ばない</option>
            {themes.map((option) => (
              <option key={option.id} value={option.id}>
                {option.label}
              </option>
            ))}
          </select>
          {initialTheme && (
            <p className={styles.hint} id={`${formId}-theme-hint`}>
              見ていた質問のテーマを選んであります。変えられます。
            </p>
          )}
          {errorText("theme")}
        </div>

        <div className={styles.field}>
          <label htmlFor={`${formId}-body`}>
            伝えたいこと <span className={styles.required}>必須</span>
          </label>
          <textarea
            id={`${formId}-body`}
            value={body}
            rows={8}
            onChange={(event) => {
              setBody(event.target.value);
              clearError("body");
            }}
            placeholder="例：路線バスの補助について、通学で使っている立場から考えを書きます。"
            aria-required="true"
            aria-invalid={errors.body ? true : undefined}
            aria-describedby={describedBy("body", `${formId}-body-count`)}
          />
          <p
            className={`${styles.count} ${length > BODY_MAX_CHARS ? styles.countOver : ""}`}
            id={`${formId}-body-count`}
          >
            {length} / {BODY_MAX_CHARS}字（{BODY_MIN_CHARS}字以上）
            <span className={styles.countRest}>
              {length > BODY_MAX_CHARS
                ? `${length - BODY_MAX_CHARS}字多いです`
                : length >= BODY_MIN_CHARS
                  ? `あと${BODY_MAX_CHARS - length}字`
                  : ""}
            </span>
          </p>
          {errorText("body")}
        </div>

        <div className={styles.field}>
          <label htmlFor={`${formId}-nickname`}>
            呼び名 <span className={styles.optional}>任意</span>
          </label>
          <input
            id={`${formId}-nickname`}
            type="text"
            value={nickname}
            maxLength={NICKNAME_MAX_CHARS * 2}
            onChange={(event) => {
              setNickname(event.target.value);
              clearError("nickname");
            }}
            placeholder="空欄なら「匿名」になります"
            autoComplete="off"
            aria-invalid={errors.nickname ? true : undefined}
            aria-describedby={describedBy("nickname")}
          />
          {errorText("nickname")}
        </div>

        <div className={styles.field}>
          <label htmlFor={`${formId}-age`}>
            年代 <span className={styles.optional}>任意</span>
          </label>
          <select
            id={`${formId}-age`}
            value={ageBand}
            onChange={(event) => setAgeBand(event.target.value as AgeBand)}
          >
            {ageBands.map((band) => (
              <option key={band.id} value={band.id}>
                {band.label}
              </option>
            ))}
          </select>
        </div>

        <fieldset className={styles.field}>
          <legend>
            住まい <span className={styles.optional}>任意</span>
          </legend>
          <div className={styles.radios}>
            {areas.map((option) => (
              <label
                key={option.id}
                className={area === option.id ? styles.radioActive : undefined}
              >
                <input
                  type="radio"
                  name={`${formId}-area`}
                  value={option.id}
                  checked={area === option.id}
                  onChange={() => setArea(option.id)}
                />
                {option.shortLabel}
              </label>
            ))}
          </div>
        </fieldset>

        <div className={styles.field}>
          <label htmlFor={`${formId}-email`}>
            メールアドレス <span className={styles.optional}>任意</span>
          </label>
          <input
            id={`${formId}-email`}
            type="email"
            inputMode="email"
            value={email}
            onChange={(event) => {
              setEmail(event.target.value);
              clearError("email");
            }}
            placeholder="example@mail.com"
            autoComplete="email"
            aria-invalid={errors.email ? true : undefined}
            aria-describedby={describedBy("email", `${formId}-email-hint`)}
          />
          <p className={styles.hint} id={`${formId}-email-hint`}>
            届けられなかったときのお知らせと、候補者から返信があったときの転送に使います。候補者には渡しません。
          </p>
          {errorText("email")}
        </div>

        {/* 自動送信の検出用。人には見えず、読み上げもされない。 */}
        <div className={styles.trap} aria-hidden="true">
          <label>
            ホームページ（入力しないでください）
            <input
              type="text"
              name="website"
              tabIndex={-1}
              autoComplete="off"
              value={website}
              onChange={(event) => setWebsite(event.target.value)}
            />
          </label>
        </div>

        <section className={styles.rules} aria-label="送れないメッセージ">
          <h2>送れないメッセージ</h2>
          <p>{text.rules}</p>
          <Link
            href="/message-rules"
            target="_blank"
            className={styles.rulesLink}
          >
            送信ルールの全文 ↗
          </Link>
        </section>

        <div className={styles.agree}>
          <input
            id={`${formId}-agree`}
            type="checkbox"
            checked={agree}
            onChange={(event) => {
              setAgree(event.target.checked);
              clearError("agree");
            }}
            aria-required="true"
            aria-invalid={errors.agree ? true : undefined}
            aria-describedby={describedBy("agree")}
          />
          <label htmlFor={`${formId}-agree`}>
            <Link href="/message-rules" target="_blank">
              送信ルール
            </Link>
            と
            <Link href="/privacy#messages" target="_blank">
              プライバシーポリシー
            </Link>
            に同意します
          </label>
        </div>
        {errorText("agree")}

        <button type="submit" className={`button primary ${styles.wide}`}>
          内容を確認する →
        </button>
      </form>
    </main>
  );
}
