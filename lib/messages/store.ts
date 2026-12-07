import type { MessageSource, MessageStatus, RecipientStatus } from "./fields.ts";

/**
 * メッセージと候補者の受信設定の保存先（非公開）。
 * 公開用の掲載データ（data/sheet・lib/generated）やリポジトリには置かない。
 * 実体は store-postgres.ts（本番）と、下の MemoryMessageStore（テスト・手元確認用）。
 */
export interface StoredMessage {
  readonly id: string;
  /**
   * メッセージ番号（6桁）。候補者に届けるメールに載せ、返信がどのメッセージ宛てかを確かめるのに使う。
   * 連番にしない（番号から全体の件数が分からないようにするため）。
   */
  readonly number: string;
  readonly candidateId: string;
  readonly source: MessageSource;
  readonly theme: string;
  /** 送信者が書いた本文。書き換えない。 */
  readonly body: string;
  /** 個人情報を伏せた配信用の本文。伏せていなければ null（body をそのまま届ける）。 */
  readonly deliveryBody: string | null;
  readonly nickname: string;
  readonly ageBand: string;
  readonly area: string;
  /** 暗号化済み。候補者には渡さない。 */
  readonly senderEmailEnc: string | null;
  readonly status: MessageStatus;
  readonly rejectReason: string | null;
  /** 脅迫などで記録を保全するもの。保存期間が来ても消さない。 */
  readonly preserved: boolean;
  /** 電話番号・メールアドレスらしき文字列があった（確認のときの目印）。 */
  readonly personalInfoFlag: boolean;
  readonly reviewedBy: string | null;
  readonly reviewedAt: string | null;
  readonly deliveredAt: string | null;
  /** 候補者からの返信を送信者に転送した日時（最後の1回）。 */
  readonly replyForwardedAt: string | null;
  readonly statusChangedAt: string;
  readonly clientHash: string;
  readonly createdAt: string;
}

export type NewMessage = Pick<
  StoredMessage,
  | "id"
  | "number"
  | "candidateId"
  | "source"
  | "theme"
  | "body"
  | "nickname"
  | "ageBand"
  | "area"
  | "senderEmailEnc"
  | "personalInfoFlag"
  | "clientHash"
  | "createdAt"
>;

export interface Recipient {
  readonly candidateId: string;
  readonly status: RecipientStatus;
  /** 届け先（本人でも陣営でもよい）。サイトのビルドには含めない。 */
  readonly deliveryEmail: string;
  /** 同意の記録：同意した日時・回答者名。 */
  readonly consentAt: string | null;
  readonly consentBy: string;
  /** 選挙後も受け取りを続けるか。未確認は null。 */
  readonly continueAfterElection: boolean | null;
  readonly note: string;
  readonly updatedAt: string;
  readonly updatedBy: string;
}

export type MessagePatch = Partial<
  Pick<
    StoredMessage,
    | "status"
    | "deliveryBody"
    | "rejectReason"
    | "preserved"
    | "reviewedBy"
    | "reviewedAt"
    | "deliveredAt"
    | "replyForwardedAt"
    | "statusChangedAt"
  >
>;

/** 内部だけで見る件数。利用者の診断の回答とは紐づけない。 */
export type CounterKind = "click" | "submitted" | "approved";

export interface CounterRow {
  readonly day: string;
  readonly kind: CounterKind;
  readonly source: string;
  readonly count: number;
}

export interface DeliveredCountRow {
  readonly candidateId: string;
  readonly day: string;
  readonly count: number;
}

export interface AuditEntry {
  readonly at: string;
  readonly actor: string;
  readonly action: string;
  readonly target: string;
  readonly detail: string;
}

export interface MessageStore {
  getRecipient(candidateId: string): Promise<Recipient | null>;
  listRecipients(): Promise<Recipient[]>;
  saveRecipient(recipient: Recipient): Promise<void>;

  /** メッセージ番号がすでに使われていたら保存せずに false を返す（番号を変えてやり直す）。 */
  insertMessage(message: NewMessage): Promise<boolean>;
  /** 連投の制限用：この端末から since 以降に受け付けた件数（候補者を指定すればその人宛てだけ）。 */
  countFromClient(
    clientHash: string,
    since: string,
    candidateId?: string,
  ): Promise<number>;
  getMessage(id: string): Promise<StoredMessage | null>;
  getMessageByNumber(number: string): Promise<StoredMessage | null>;
  listMessages(
    status: MessageStatus,
    limit: number,
    offset: number,
  ): Promise<StoredMessage[]>;
  countByStatus(): Promise<Record<MessageStatus, number>>;
  /** 状態が from のどれかのときだけ更新する。更新できたら true。 */
  updateMessage(
    id: string,
    from: readonly MessageStatus[],
    patch: MessagePatch,
  ): Promise<boolean>;
  /** 候補者が受付を止めたとき：確認待ち・配信待ちを held にする。件数を返す。 */
  holdOpenMessages(candidateId: string, at: string): Promise<number>;
  /** 一括送信の対象：確認済みで、まだ届けていないもの（受付順）。 */
  listApproved(): Promise<StoredMessage[]>;
  /**
   * 保存期間が来たものを消す。preserved は消さない。
   * 配信済みは deliveredBefore より前、却下・未配信は undeliveredBefore より前。
   */
  purge(
    deliveredBefore: string,
    undeliveredBefore: string,
  ): Promise<{ delivered: number; undelivered: number }>;
  /**
   * 受け取りに同意していない候補者宛てで、createdBefore より前に受け付けた
   * 確認待ち・確認済みのメッセージを消す。preserved は消さない。消した数を返す。
   */
  purgeUnconsented(
    createdBefore: string,
    consentedCandidateIds: readonly string[],
  ): Promise<number>;

  addCount(day: string, kind: CounterKind, source: string): Promise<void>;
  listCounts(sinceDay: string): Promise<CounterRow[]>;
  /** 候補者ごと・日ごとの配信件数。本文を消したあとも残す。 */
  addDeliveredCount(candidateId: string, day: string, count: number): Promise<void>;
  listDeliveredCounts(): Promise<DeliveredCountRow[]>;

  recordLoginFailure(adminId: string, at: string): Promise<void>;
  countLoginFailures(adminId: string, since: string): Promise<number>;
  appendAudit(entry: AuditEntry): Promise<void>;
  listAudit(limit: number): Promise<AuditEntry[]>;
}

const emptyCounts = (): Record<MessageStatus, number> => ({
  pending: 0,
  approved: 0,
  delivered: 0,
  rejected: 0,
  held: 0,
});

/** テストと手元確認用。プロセスを止めると消える。 */
export class MemoryMessageStore implements MessageStore {
  messages: StoredMessage[] = [];
  recipients = new Map<string, Recipient>();
  counts: CounterRow[] = [];
  deliveredCounts: DeliveredCountRow[] = [];
  loginFailures: { adminId: string; at: string }[] = [];
  audit: AuditEntry[] = [];

  async getRecipient(candidateId: string) {
    return this.recipients.get(candidateId) ?? null;
  }
  async listRecipients() {
    return [...this.recipients.values()];
  }
  async saveRecipient(recipient: Recipient) {
    this.recipients.set(recipient.candidateId, recipient);
  }

  async insertMessage(message: NewMessage) {
    if (this.messages.some((entry) => entry.number === message.number))
      return false;
    this.messages.push({
      ...message,
      deliveryBody: null,
      status: "pending",
      rejectReason: null,
      preserved: false,
      reviewedBy: null,
      reviewedAt: null,
      deliveredAt: null,
      replyForwardedAt: null,
      statusChangedAt: message.createdAt,
    });
    return true;
  }
  async countFromClient(clientHash: string, since: string, candidateId?: string) {
    return this.messages.filter(
      (message) =>
        message.clientHash === clientHash &&
        message.createdAt >= since &&
        (candidateId === undefined || message.candidateId === candidateId),
    ).length;
  }
  async getMessage(id: string) {
    return this.messages.find((message) => message.id === id) ?? null;
  }
  async getMessageByNumber(number: string) {
    return this.messages.find((message) => message.number === number) ?? null;
  }
  async listMessages(status: MessageStatus, limit: number, offset: number) {
    return this.messages
      .filter((message) => message.status === status)
      .sort(
        (a, b) =>
          a.createdAt.localeCompare(b.createdAt) || a.id.localeCompare(b.id),
      )
      .slice(offset, offset + limit);
  }
  async countByStatus() {
    const counts = emptyCounts();
    for (const message of this.messages) counts[message.status] += 1;
    return counts;
  }
  async updateMessage(
    id: string,
    from: readonly MessageStatus[],
    patch: MessagePatch,
  ) {
    const index = this.messages.findIndex(
      (message) => message.id === id && from.includes(message.status),
    );
    if (index < 0) return false;
    this.messages[index] = { ...this.messages[index], ...patch };
    return true;
  }
  async holdOpenMessages(candidateId: string, at: string) {
    let held = 0;
    this.messages = this.messages.map((message) => {
      if (
        message.candidateId !== candidateId ||
        (message.status !== "pending" && message.status !== "approved")
      )
        return message;
      held += 1;
      return { ...message, status: "held", statusChangedAt: at };
    });
    return held;
  }
  async listApproved() {
    return this.messages
      .filter((message) => message.status === "approved")
      .sort(
        (a, b) =>
          a.createdAt.localeCompare(b.createdAt) || a.id.localeCompare(b.id),
      );
  }
  async purge(deliveredBefore: string, undeliveredBefore: string) {
    const before = this.messages.length;
    let delivered = 0;
    this.messages = this.messages.filter((message) => {
      if (message.preserved) return true;
      if (
        message.status === "delivered" &&
        message.deliveredAt !== null &&
        message.deliveredAt < deliveredBefore
      ) {
        delivered += 1;
        return false;
      }
      return !(
        (message.status === "rejected" || message.status === "held") &&
        message.statusChangedAt < undeliveredBefore
      );
    });
    return {
      delivered,
      undelivered: before - this.messages.length - delivered,
    };
  }

  async purgeUnconsented(
    createdBefore: string,
    consentedCandidateIds: readonly string[],
  ) {
    const before = this.messages.length;
    this.messages = this.messages.filter(
      (message) =>
        message.preserved ||
        (message.status !== "pending" && message.status !== "approved") ||
        message.createdAt >= createdBefore ||
        consentedCandidateIds.includes(message.candidateId),
    );
    return before - this.messages.length;
  }

  async addCount(day: string, kind: CounterKind, source: string) {
    const index = this.counts.findIndex(
      (row) => row.day === day && row.kind === kind && row.source === source,
    );
    if (index < 0) this.counts.push({ day, kind, source, count: 1 });
    else this.counts[index] = { ...this.counts[index], count: this.counts[index].count + 1 };
  }
  async listCounts(sinceDay: string) {
    return this.counts
      .filter((row) => row.day >= sinceDay)
      .sort(
        (a, b) =>
          b.day.localeCompare(a.day) ||
          a.kind.localeCompare(b.kind) ||
          a.source.localeCompare(b.source),
      );
  }
  async addDeliveredCount(candidateId: string, day: string, count: number) {
    const index = this.deliveredCounts.findIndex(
      (row) => row.candidateId === candidateId && row.day === day,
    );
    if (index < 0) this.deliveredCounts.push({ candidateId, day, count });
    else
      this.deliveredCounts[index] = {
        candidateId,
        day,
        count: this.deliveredCounts[index].count + count,
      };
  }
  async listDeliveredCounts() {
    return [...this.deliveredCounts].sort(
      (a, b) =>
        b.day.localeCompare(a.day) || a.candidateId.localeCompare(b.candidateId),
    );
  }

  async recordLoginFailure(adminId: string, at: string) {
    this.loginFailures.push({ adminId, at });
  }
  async countLoginFailures(adminId: string, since: string) {
    return this.loginFailures.filter(
      (failure) => failure.adminId === adminId && failure.at >= since,
    ).length;
  }
  async appendAudit(entry: AuditEntry) {
    this.audit.push(entry);
  }
  async listAudit(limit: number) {
    return [...this.audit].reverse().slice(0, limit);
  }
}
