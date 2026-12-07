import { createHash, randomInt, randomUUID } from "node:crypto";
import { candidates2026, getCandidate2026 } from "../candidates2026.ts";
import {
  DAILY_LIMIT,
  DAILY_WINDOW_MS,
  DELIVERED_RETENTION_DAYS,
  MASK_MARK,
  PER_CANDIDATE_WINDOW_MS,
  UNCONSENTED_RETENTION_DAYS,
  UNDELIVERED_RETENTION_DAYS,
  canDeliverAt,
  isReceptionPausedAt,
  jstDateLabel,
  jstDateTimeLabel,
  jstParts,
  replyDeadlineOf,
} from "./config.ts";
import { clientHash, decryptText, encryptText, stopToken } from "./crypto.ts";
import {
  DEFAULT_RECIPIENT_STATUS,
  isMessageSource,
  isClosedRecipientStatus,
  isRecipientStatus,
  isRejectReason,
  recipientStatusLabels,
  type RecipientStatus,
} from "./fields.ts";
import {
  composeDigest,
  composeRejectionNotice,
  composeReplyForward,
  type Mailer,
} from "./mail.ts";
import type { MessageStore, Recipient, StoredMessage } from "./store.ts";
import {
  looksLikePersonalInfo,
  validateMessage,
  type MessageErrors,
} from "./validate.ts";

export interface ServiceContext {
  readonly store: MessageStore;
  /** MESSAGE_SECRET */
  readonly secret: string;
  readonly now: Date;
}

/* ------------------------------------------------------------------ */
/* 受付（POST /api/messages）                                           */
/* ------------------------------------------------------------------ */

export type SubmitResult =
  | { readonly ok: true }
  | { readonly ok: false; readonly reason: "invalid"; readonly errors: MessageErrors }
  | {
      readonly ok: false;
      readonly reason: "not-accepting";
      readonly status: RecipientStatus;
    }
  | { readonly ok: false; readonly reason: "unknown-candidate" | "paused" }
  | {
      readonly ok: false;
      readonly reason: "rate-limited";
      readonly scope: "candidate" | "daily";
    };

export async function recipientStatusOf(
  store: MessageStore,
  candidateId: string,
): Promise<RecipientStatus> {
  return (await store.getRecipient(candidateId))?.status ?? DEFAULT_RECIPIENT_STATUS;
}

/**
 * 自動チェックを通ったものだけを「確認待ち」として保存する。止まったものは保存しない。
 * 受け取るのはフォームの項目と接続元だけで、診断の回答・一致度は扱わない。
 */
export async function submitMessage(
  context: ServiceContext,
  candidateId: string,
  raw: Record<string, unknown>,
  ip: string,
): Promise<SubmitResult> {
  const { store, secret, now } = context;
  const candidate = getCandidate2026(candidateId);
  if (!candidate) return { ok: false, reason: "unknown-candidate" };
  if (isReceptionPausedAt(now)) return { ok: false, reason: "paused" };
  // 同意を得る前の候補者宛ても受け付けて預かる。届けるのは同意を得てから（runDelivery）。
  const status = await recipientStatusOf(store, candidate.id);
  if (isClosedRecipientStatus(status))
    return { ok: false, reason: "not-accepting", status };

  const checked = validateMessage(raw, candidate.district);
  if (!checked.ok) return { ok: false, reason: "invalid", errors: checked.errors };

  const hash = clientHash(secret, ip);
  const at = now.getTime();
  if (
    (await store.countFromClient(
      hash,
      new Date(at - PER_CANDIDATE_WINDOW_MS).toISOString(),
      candidate.id,
    )) > 0
  )
    return { ok: false, reason: "rate-limited", scope: "candidate" };
  if (
    (await store.countFromClient(
      hash,
      new Date(at - DAILY_WINDOW_MS).toISOString(),
    )) >= DAILY_LIMIT
  )
    return { ok: false, reason: "rate-limited", scope: "daily" };

  const input = checked.value;
  const message = {
    id: randomUUID(),
    candidateId: candidate.id,
    source: input.source,
    theme: input.theme,
    body: input.body,
    nickname: input.nickname,
    ageBand: input.ageBand,
    area: input.area,
    senderEmailEnc: input.email ? encryptText(secret, input.email) : null,
    personalInfoFlag: looksLikePersonalInfo(input.body),
    clientHash: hash,
    createdAt: now.toISOString(),
  };
  // メッセージ番号は6桁の乱数。すでに使われていたら、番号を変えてやり直す。
  let saved = false;
  for (let attempt = 0; attempt < 8 && !saved; attempt += 1)
    saved = await store.insertMessage({ ...message, number: newMessageNumber() });
  if (!saved) throw new Error("could not allocate a message number");
  await store.addCount(jstParts(now).date, "submitted", input.source);
  return { ok: true };
}

/** 6桁のメッセージ番号。連番にしない（番号から全体の件数が分からないようにするため）。 */
export function newMessageNumber(): string {
  return String(randomInt(100_000, 1_000_000));
}

/** 管理画面での番号検索用：「No. 482913」「４８２９１３」のような書き方も6桁の数字にそろえる。 */
export function normalizeMessageNumber(value: string): string | null {
  const digits = value.normalize("NFKC").replace(/\D/g, "");
  return /^\d{6}$/.test(digits) ? digits : null;
}

/** ボタンのクリック数（from 別）。誰が押したかは持たない。 */
export async function recordButtonClick(
  context: Pick<ServiceContext, "store" | "now">,
  source: unknown,
): Promise<boolean> {
  if (!isMessageSource(source)) return false;
  await context.store.addCount(jstParts(context.now).date, "click", source);
  return true;
}

/* ------------------------------------------------------------------ */
/* 成人の責任者による確認                                                */
/* ------------------------------------------------------------------ */

/**
 * 配信用の本文が「元の本文の一部を MASK_MARK に置き換えただけ」になっているか。
 * 伏せる以外の書き換え（言い回しの変更・削除・追記）は通さない。
 */
export function isMaskedVersionOf(original: string, masked: string): boolean {
  const parts = masked.split(MASK_MARK);
  if (parts.length === 1) return masked === original;
  const first = parts[0];
  const last = parts[parts.length - 1];
  if (!original.startsWith(first)) return false;
  let position = first.length;
  for (const part of parts.slice(1, -1)) {
    // 伏せた箇所は1字以上。印が連続する書き方は認めない。
    if (part === "") return false;
    const found = original.indexOf(part, position + 1);
    if (found < 0) return false;
    position = found + part.length;
  }
  return (
    original.endsWith(last) && original.length - last.length >= position + 1
  );
}

export type ReviewResult =
  | { readonly ok: true }
  | {
      readonly ok: false;
      readonly reason: "not-found" | "not-pending" | "invalid-mask" | "invalid-reason";
    };

export async function approveMessage(
  context: ServiceContext,
  reviewer: string,
  id: string,
  maskedBody?: string,
): Promise<ReviewResult> {
  const { store, now } = context;
  const message = await store.getMessage(id);
  if (!message) return { ok: false, reason: "not-found" };
  let deliveryBody: string | null = null;
  if (maskedBody !== undefined) {
    const normalized = maskedBody.replace(/\r\n?/g, "\n").trim();
    if (normalized !== message.body) {
      if (!isMaskedVersionOf(message.body, normalized))
        return { ok: false, reason: "invalid-mask" };
      deliveryBody = normalized;
    }
  }
  const at = now.toISOString();
  const updated = await store.updateMessage(id, ["pending"], {
    status: "approved",
    deliveryBody,
    reviewedBy: reviewer,
    reviewedAt: at,
    statusChangedAt: at,
  });
  if (!updated) return { ok: false, reason: "not-pending" };
  await store.addCount(jstParts(now).date, "approved", message.source);
  await store.appendAudit({
    at,
    actor: reviewer,
    action: "approve",
    target: id,
    detail: deliveryBody === null ? "" : "個人情報を伏せた",
  });
  return { ok: true };
}

export async function rejectMessage(
  context: ServiceContext,
  reviewer: string,
  id: string,
  options: {
    readonly reason: unknown;
    /** 5-2 身の安全にかかわる内容：配信せずに記録を保全する。 */
    readonly preserve: boolean;
    /** 送信者がメールアドレスを書いていれば、理由の区分だけを知らせる。 */
    readonly notify: boolean;
  },
  notice?: {
    readonly mailer: Mailer;
    readonly rulesUrl: string;
    readonly contactEmail: string;
  },
): Promise<ReviewResult & { readonly notified?: boolean }> {
  const { store, secret, now } = context;
  if (!isRejectReason(options.reason)) return { ok: false, reason: "invalid-reason" };
  const message = await store.getMessage(id);
  if (!message) return { ok: false, reason: "not-found" };
  const at = now.toISOString();
  const updated = await store.updateMessage(id, ["pending"], {
    status: "rejected",
    rejectReason: options.reason,
    preserved: options.preserve,
    reviewedBy: reviewer,
    reviewedAt: at,
    statusChangedAt: at,
  });
  if (!updated) return { ok: false, reason: "not-pending" };
  let notified = false;
  const address = message.senderEmailEnc
    ? decryptText(secret, message.senderEmailEnc)
    : null;
  if (options.notify && notice && address) {
    const candidate = getCandidate2026(message.candidateId);
    const mail = composeRejectionNotice({
      candidateName: candidate?.name ?? "候補者",
      message: { createdAt: message.createdAt, rejectReason: options.reason },
      rulesUrl: notice.rulesUrl,
      contactEmail: notice.contactEmail,
    });
    try {
      await notice.mailer({ to: address, ...mail, idempotencyKey: `reject-${id}` });
      notified = true;
    } catch {
      notified = false;
    }
  }
  await store.appendAudit({
    at,
    actor: reviewer,
    action: "reject",
    target: id,
    detail: [
      options.reason,
      options.preserve ? "記録を保全" : "",
      notified ? "送信者に理由区分を通知" : "",
    ]
      .filter(Boolean)
      .join("／"),
  });
  return { ok: true, notified };
}

/* ------------------------------------------------------------------ */
/* 候補者の受信設定                                                      */
/* ------------------------------------------------------------------ */

export type RecipientUpdateResult =
  | { readonly ok: true; readonly held: number }
  | {
      readonly ok: false;
      readonly reason:
        | "unknown-candidate"
        | "invalid-status"
        | "invalid-email"
        | "consent-required";
    };

const deliveryEmailPattern = /^[\w.+-]+@[\w-]+(?:\.[\w-]+)+$/;

/**
 * 「受付中」にできるのは、本人の明示的な同意の記録（日時・回答者名）と届け先がそろったときだけ。
 * 沈黙は同意ではない。受付停止中・不参加にしたら、確認待ち・配信待ちのメッセージは配信しない（held）。
 * 受付準備中・依頼中に戻したときは、預かったまま同意を待つ。
 */
export async function updateRecipient(
  context: ServiceContext,
  actor: string,
  input: {
    readonly candidateId: string;
    readonly status: unknown;
    readonly deliveryEmail: string;
    readonly consentAt: string | null;
    readonly consentBy: string;
    readonly continueAfterElection: boolean | null;
    readonly note: string;
  },
): Promise<RecipientUpdateResult> {
  const { store, now } = context;
  const candidate = getCandidate2026(input.candidateId);
  if (!candidate) return { ok: false, reason: "unknown-candidate" };
  if (!isRecipientStatus(input.status)) return { ok: false, reason: "invalid-status" };
  const deliveryEmail = input.deliveryEmail.trim();
  if (deliveryEmail !== "" && !deliveryEmailPattern.test(deliveryEmail))
    return { ok: false, reason: "invalid-email" };
  const consentBy = input.consentBy.trim();
  if (
    input.status === "accepting" &&
    (deliveryEmail === "" || consentBy === "" || input.consentAt === null)
  )
    return { ok: false, reason: "consent-required" };
  const previous = await store.getRecipient(candidate.id);
  const at = now.toISOString();
  const next: Recipient = {
    candidateId: candidate.id,
    status: input.status,
    deliveryEmail,
    consentAt: input.consentAt,
    consentBy,
    continueAfterElection: input.continueAfterElection,
    note: input.note.trim(),
    updatedAt: at,
    updatedBy: actor,
  };
  await store.saveRecipient(next);
  const held = isClosedRecipientStatus(next.status)
    ? await store.holdOpenMessages(candidate.id, at)
    : 0;
  await store.appendAudit({
    at,
    actor,
    action: "recipient",
    target: candidate.id,
    detail: `${recipientStatusLabels[previous?.status ?? DEFAULT_RECIPIENT_STATUS]} → ${recipientStatusLabels[next.status]}${held > 0 ? `／未配信${held}通を配信しない扱いに` : ""}`,
  });
  return { ok: true, held };
}

/** 6-4 配信メール末尾のリンクから、候補者（陣営）が自分で受け取りを止める。 */
export async function stopReceiving(
  context: ServiceContext,
  candidateId: string,
): Promise<{ readonly ok: boolean; readonly held: number }> {
  const { store, now } = context;
  const recipient = await store.getRecipient(candidateId);
  if (!recipient || !getCandidate2026(candidateId)) return { ok: false, held: 0 };
  const at = now.toISOString();
  if (recipient.status === "accepting")
    await store.saveRecipient({
      ...recipient,
      status: "paused",
      updatedAt: at,
      updatedBy: "stop-link",
    });
  const held = await store.holdOpenMessages(candidateId, at);
  await store.appendAudit({
    at,
    actor: "stop-link",
    action: "recipient",
    target: candidateId,
    detail: `配信メールのリンクから受け取りを停止${held > 0 ? `／未配信${held}通を配信しない扱いに` : ""}`,
  });
  return { ok: true, held };
}

export function stopUrlFor(origin: string, secret: string, candidateId: string): string {
  const params = new URLSearchParams({
    c: candidateId,
    t: stopToken(secret, candidateId),
  });
  return `${origin.replace(/\/$/, "")}/messages/stop?${params.toString()}`;
}

/* ------------------------------------------------------------------ */
/* 一括送信（選挙期間が終わったあと）                                     */
/* ------------------------------------------------------------------ */

export interface DeliveryReport {
  /** "too-early"：選挙期間が終わる前（〜12/13）。何も送らない。 */
  readonly status: "too-early" | "done";
  /** 送ったメールの数（候補者の数）とメッセージの数。 */
  readonly mails: number;
  readonly messages: number;
  /** 受付停止中・不参加のため配信しない扱いにした数。 */
  readonly held: number;
  /** まだ受け取りに同意していない候補者宛てで、送らずに預かったままの数。 */
  readonly waiting: number;
  /** 送信に失敗した候補者ID。メッセージは配信待ちのまま残り、もう一度送れば届く。 */
  readonly failed: readonly string[];
}

/**
 * 確認済みのメッセージを、候補者ごとに1通のメールにまとめて一括で送る。0通の候補者には送らない。
 * 送る順は届出順。選挙期間が終わる前（〜12/13）には何も送らない。
 * 送る日は事務局が決め、成人の責任者が管理画面から実行する（定期実行はしない）。
 * もう一度実行すると、まだ届けていない確認済みだけを送る（送信失敗のやり直しにも使う）。
 */
export async function runDelivery(
  context: ServiceContext,
  options: {
    /** 実行した成人の責任者の名前（操作の記録に残す）。 */
    readonly actor: string;
    readonly mailer: Mailer;
    /** 受け取り停止リンクに使うサイトのURL。 */
    readonly origin: string;
    readonly contactEmail: string;
  },
): Promise<DeliveryReport> {
  const { store, secret, now } = context;
  if (!canDeliverAt(now))
    return {
      status: "too-early",
      mails: 0,
      messages: 0,
      held: 0,
      waiting: 0,
      failed: [],
    };

  const approved = await store.listApproved();
  const byCandidate = new Map<string, StoredMessage[]>();
  for (const message of approved)
    byCandidate.set(message.candidateId, [
      ...(byCandidate.get(message.candidateId) ?? []),
      message,
    ]);

  const at = now.toISOString();
  const day = jstParts(now).date;
  const replyUntilLabel = jstDateLabel(replyDeadlineOf(now));
  let mails = 0;
  let delivered = 0;
  let held = 0;
  let waiting = 0;
  const failed: string[] = [];
  // 届出順（candidates2026 の並び）。掲載から外れた候補者宛てが残っていれば最後に扱う。
  const order = [
    ...candidates2026.map((candidate) => candidate.id),
    ...[...byCandidate.keys()].filter((id) => !getCandidate2026(id)),
  ];
  for (const candidateId of order) {
    const list = byCandidate.get(candidateId);
    if (!list || list.length === 0) continue;
    const candidate = getCandidate2026(candidateId);
    const recipient = await store.getRecipient(candidateId);
    const status = recipient?.status ?? DEFAULT_RECIPIENT_STATUS;
    if (!candidate || isClosedRecipientStatus(status)) {
      held += await store.holdOpenMessages(candidateId, at);
      continue;
    }
    // まだ受け取りに同意していない候補者宛ては、送らずに確認済みのまま預かる。
    if (!recipient || status !== "accepting" || recipient.deliveryEmail === "") {
      waiting += list.length;
      continue;
    }
    const mail = composeDigest({
      candidateName: candidate.name,
      messages: list,
      replyUntilLabel,
      stopUrl: stopUrlFor(options.origin, secret, candidateId),
      contactEmail: options.contactEmail,
    });
    try {
      await options.mailer({
        to: recipient.deliveryEmail,
        ...mail,
        idempotencyKey: `digest-${createHash("sha256")
          .update(list.map((message) => message.id).join(","))
          .digest("hex")
          .slice(0, 40)}`,
      });
    } catch {
      failed.push(candidateId);
      continue;
    }
    let count = 0;
    for (const message of list)
      if (
        await store.updateMessage(message.id, ["approved"], {
          status: "delivered",
          deliveredAt: at,
          statusChangedAt: at,
        })
      )
        count += 1;
    await store.addDeliveredCount(candidateId, day, count);
    mails += 1;
    delivered += count;
  }
  await store.appendAudit({
    at,
    actor: options.actor,
    action: "deliver",
    target: day,
    detail: `メール${mails}通／メッセージ${delivered}通${held > 0 ? `／配信しない扱い${held}通` : ""}${waiting > 0 ? `／同意待ちで預かり${waiting}通` : ""}${failed.length > 0 ? `／送信失敗 ${failed.join(", ")}` : ""}`,
  });
  return { status: "done", mails, messages: delivered, held, waiting, failed };
}

/* ------------------------------------------------------------------ */
/* 候補者からの返信の転送                                                */
/* ------------------------------------------------------------------ */

/** 転送する返信の長さの上限（貼り付けまちがいを止めるため）。 */
export const REPLY_MAX_CHARS = 20_000;

export type ForwardResult =
  | { readonly ok: true }
  | {
      readonly ok: false;
      readonly reason:
        | "not-found"
        | "not-delivered"
        | "no-email"
        | "empty"
        | "too-long"
        | "invalid-received-at"
        | "too-late"
        | "send-failed";
    };

/**
 * 候補者（議員）からの返信を、送信者がフォームに書いたメールアドレスへ転送する。
 * - 転送するのは、一括送信から30日以内に事務局へ届いた返信だけ。
 * - メールアドレスを書いていない人には転送できない。
 * - 返信の本文は書き換えない（改行コードをそろえるだけ）。
 * - 送信者のメールアドレスは候補者に渡さず、操作の記録にも残さない。
 */
export async function forwardReply(
  context: ServiceContext,
  actor: string,
  input: {
    /** メッセージ番号で確かめた宛先のメッセージ。 */
    readonly id: string;
    readonly replyBody: string;
    /** 返信が事務局に届いた日時。 */
    readonly receivedAt: string | null;
  },
  options: { readonly mailer: Mailer; readonly contactEmail: string },
): Promise<ForwardResult> {
  const { store, secret, now } = context;
  const message = await store.getMessage(input.id);
  if (!message) return { ok: false, reason: "not-found" };
  if (message.status !== "delivered" || message.deliveredAt === null)
    return { ok: false, reason: "not-delivered" };
  const address = message.senderEmailEnc
    ? decryptText(secret, message.senderEmailEnc)
    : null;
  if (!address) return { ok: false, reason: "no-email" };
  const replyBody = input.replyBody.replace(/\r\n?/g, "\n");
  if (replyBody.trim() === "") return { ok: false, reason: "empty" };
  if (replyBody.length > REPLY_MAX_CHARS) return { ok: false, reason: "too-long" };
  const received = input.receivedAt === null ? NaN : Date.parse(input.receivedAt);
  if (
    Number.isNaN(received) ||
    received < Date.parse(message.deliveredAt) ||
    received > now.getTime()
  )
    return { ok: false, reason: "invalid-received-at" };
  if (received > replyDeadlineOf(message.deliveredAt).getTime())
    return { ok: false, reason: "too-late" };

  const candidate = getCandidate2026(message.candidateId);
  const mail = composeReplyForward({
    candidateName: candidate?.name ?? "候補者",
    message,
    replyBody,
    contactEmail: options.contactEmail,
  });
  try {
    await options.mailer({
      to: address,
      ...mail,
      idempotencyKey: `reply-${createHash("sha256")
        .update(`${message.id}\n${replyBody}`)
        .digest("hex")
        .slice(0, 40)}`,
    });
  } catch {
    return { ok: false, reason: "send-failed" };
  }
  const at = now.toISOString();
  await store.updateMessage(message.id, ["delivered"], { replyForwardedAt: at });
  await store.appendAudit({
    at,
    actor,
    action: "forward-reply",
    target: message.number,
    detail: `${jstDateTimeLabel(new Date(received))}に届いた返信を送信者へ転送`,
  });
  return { ok: true };
}

/* ------------------------------------------------------------------ */
/* 保存期間                                                              */
/* ------------------------------------------------------------------ */

/** 7-3 保存期間：配信済みは配信から90日、却下・未配信は30日で消す（保全したものは除く）。 */
export async function runRetention(
  context: Pick<ServiceContext, "store" | "now">,
): Promise<{
  readonly delivered: number;
  readonly undelivered: number;
  readonly unconsented: number;
}> {
  const at = context.now.getTime();
  const days = (count: number) => new Date(at - count * 86_400_000).toISOString();
  const purged = await context.store.purge(
    days(DELIVERED_RETENTION_DAYS),
    days(UNDELIVERED_RETENTION_DAYS),
  );
  // 届け先までそろった「受付中」の候補者宛てだけを残す（一括送信で届けられる状態）。
  const consented = (await context.store.listRecipients())
    .filter(
      (recipient) =>
        recipient.status === "accepting" && recipient.deliveryEmail !== "",
    )
    .map((recipient) => recipient.candidateId);
  const unconsented = await context.store.purgeUnconsented(
    days(UNCONSENTED_RETENTION_DAYS),
    consented,
  );
  const result = { ...purged, unconsented };
  if (result.delivered + result.undelivered + result.unconsented > 0)
    await context.store.appendAudit({
      at: context.now.toISOString(),
      actor: "retention",
      action: "purge",
      target: "",
      detail: `配信済み${result.delivered}通／却下・未配信${result.undelivered}通／同意のないまま${UNCONSENTED_RETENTION_DAYS}日を過ぎた${result.unconsented}通を削除`,
    });
  return result;
}
