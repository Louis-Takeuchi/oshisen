import {
  messageStatuses,
  type MessageSource,
  type MessageStatus,
  type RecipientStatus,
} from "./fields.ts";
import type {
  AuditEntry,
  CounterKind,
  CounterRow,
  DeliveredCountRow,
  MessagePatch,
  MessageStore,
  NewMessage,
  Recipient,
  StoredMessage,
} from "./store.ts";

/**
 * Postgres（Vercel のデータベース／Supabase など）への保存。テーブルは db/messages.sql。
 * 接続の実体は呼び出し側が渡す（本番は postgres パッケージ、検証では別の実装でもよい）。
 */
export type SqlRunner = (
  text: string,
  params: readonly unknown[],
) => Promise<readonly Record<string, unknown>[]>;

const T = "oshisen_private";

const iso = (value: unknown): string | null =>
  value === null || value === undefined
    ? null
    : new Date(value as string | Date).toISOString();

/** date 列は接続の実装によって Date でも文字列でも返るため、YYYY-MM-DD にそろえる。 */
const day = (value: unknown): string =>
  value instanceof Date
    ? `${value.getFullYear()}-${String(value.getMonth() + 1).padStart(2, "0")}-${String(value.getDate()).padStart(2, "0")}`
    : String(value).slice(0, 10);

const messageColumns = `id, number, candidate_id, source, theme, body, delivery_body, nickname,
  age_band, area, sender_email_enc, status, reject_reason, preserved, personal_info_flag,
  reviewed_by, reviewed_at, delivered_at, reply_forwarded_at, status_changed_at,
  client_hash, created_at`;

function toMessage(row: Record<string, unknown>): StoredMessage {
  return {
    id: String(row.id),
    number: String(row.number ?? ""),
    candidateId: String(row.candidate_id),
    source: row.source as MessageSource,
    theme: String(row.theme),
    body: String(row.body),
    deliveryBody: row.delivery_body === null ? null : String(row.delivery_body),
    nickname: String(row.nickname),
    ageBand: String(row.age_band),
    area: String(row.area),
    senderEmailEnc:
      row.sender_email_enc === null ? null : String(row.sender_email_enc),
    status: row.status as MessageStatus,
    rejectReason: row.reject_reason === null ? null : String(row.reject_reason),
    preserved: row.preserved === true,
    personalInfoFlag: row.personal_info_flag === true,
    reviewedBy: row.reviewed_by === null ? null : String(row.reviewed_by),
    reviewedAt: iso(row.reviewed_at),
    deliveredAt: iso(row.delivered_at),
    replyForwardedAt: iso(row.reply_forwarded_at),
    statusChangedAt: iso(row.status_changed_at) ?? "",
    clientHash: String(row.client_hash),
    createdAt: iso(row.created_at) ?? "",
  };
}

function toRecipient(row: Record<string, unknown>): Recipient {
  return {
    candidateId: String(row.candidate_id),
    status: row.status as RecipientStatus,
    deliveryEmail: String(row.delivery_email),
    consentAt: iso(row.consent_at),
    consentBy: String(row.consent_by),
    continueAfterElection:
      typeof row.continue_after_election === "boolean"
        ? row.continue_after_election
        : null,
    note: String(row.note),
    updatedAt: iso(row.updated_at) ?? "",
    updatedBy: String(row.updated_by),
  };
}

const patchColumns: Record<keyof MessagePatch, string> = {
  status: "status",
  deliveryBody: "delivery_body",
  rejectReason: "reject_reason",
  preserved: "preserved",
  reviewedBy: "reviewed_by",
  reviewedAt: "reviewed_at",
  deliveredAt: "delivered_at",
  replyForwardedAt: "reply_forwarded_at",
  statusChangedAt: "status_changed_at",
};

export class PostgresMessageStore implements MessageStore {
  private readonly run: SqlRunner;

  constructor(run: SqlRunner) {
    this.run = run;
  }

  async getRecipient(candidateId: string) {
    const rows = await this.run(
      `select * from ${T}.message_recipients where candidate_id = $1`,
      [candidateId],
    );
    return rows[0] ? toRecipient(rows[0]) : null;
  }
  async listRecipients() {
    const rows = await this.run(`select * from ${T}.message_recipients`, []);
    return rows.map(toRecipient);
  }
  async saveRecipient(recipient: Recipient) {
    await this.run(
      `insert into ${T}.message_recipients
         (candidate_id, status, delivery_email, consent_at, consent_by,
          continue_after_election, note, updated_at, updated_by)
       values ($1, $2, $3, $4, $5, $6, $7, $8, $9)
       on conflict (candidate_id) do update set
         status = excluded.status,
         delivery_email = excluded.delivery_email,
         consent_at = excluded.consent_at,
         consent_by = excluded.consent_by,
         continue_after_election = excluded.continue_after_election,
         note = excluded.note,
         updated_at = excluded.updated_at,
         updated_by = excluded.updated_by`,
      [
        recipient.candidateId,
        recipient.status,
        recipient.deliveryEmail,
        recipient.consentAt,
        recipient.consentBy,
        recipient.continueAfterElection,
        recipient.note,
        recipient.updatedAt,
        recipient.updatedBy,
      ],
    );
  }

  async insertMessage(message: NewMessage) {
    const rows = await this.run(
      `insert into ${T}.messages
         (id, number, candidate_id, source, theme, body, nickname, age_band, area,
          sender_email_enc, personal_info_flag, client_hash, created_at, status_changed_at)
       values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $13)
       on conflict (number) do nothing returning id`,
      [
        message.id,
        message.number,
        message.candidateId,
        message.source,
        message.theme,
        message.body,
        message.nickname,
        message.ageBand,
        message.area,
        message.senderEmailEnc,
        message.personalInfoFlag,
        message.clientHash,
        message.createdAt,
      ],
    );
    return rows.length > 0;
  }
  async countFromClient(clientHash: string, since: string, candidateId?: string) {
    const rows =
      candidateId === undefined
        ? await this.run(
            `select count(*)::int as n from ${T}.messages
             where client_hash = $1 and created_at >= $2`,
            [clientHash, since],
          )
        : await this.run(
            `select count(*)::int as n from ${T}.messages
             where client_hash = $1 and created_at >= $2 and candidate_id = $3`,
            [clientHash, since, candidateId],
          );
    return Number(rows[0]?.n ?? 0);
  }
  async getMessage(id: string) {
    const rows = await this.run(
      `select ${messageColumns} from ${T}.messages where id = $1`,
      [id],
    );
    return rows[0] ? toMessage(rows[0]) : null;
  }
  async getMessageByNumber(number: string) {
    const rows = await this.run(
      `select ${messageColumns} from ${T}.messages where number = $1`,
      [number],
    );
    return rows[0] ? toMessage(rows[0]) : null;
  }
  async listMessages(status: MessageStatus, limit: number, offset: number) {
    const rows = await this.run(
      `select ${messageColumns} from ${T}.messages where status = $1
       order by created_at, id limit $2 offset $3`,
      [status, limit, offset],
    );
    return rows.map(toMessage);
  }
  async countByStatus() {
    const rows = await this.run(
      `select status, count(*)::int as n from ${T}.messages group by status`,
      [],
    );
    const counts = Object.fromEntries(
      messageStatuses.map((status) => [status, 0]),
    ) as Record<MessageStatus, number>;
    for (const row of rows) counts[row.status as MessageStatus] = Number(row.n);
    return counts;
  }
  async updateMessage(
    id: string,
    from: readonly MessageStatus[],
    patch: MessagePatch,
  ) {
    const keys = (Object.keys(patch) as (keyof MessagePatch)[]).filter(
      (key) => patch[key] !== undefined,
    );
    if (keys.length === 0) return false;
    const sets = keys.map((key, index) => `${patchColumns[key]} = $${index + 3}`);
    const rows = await this.run(
      `update ${T}.messages set ${sets.join(", ")}
       where id = $1 and status = any($2::text[]) returning id`,
      [id, [...from], ...keys.map((key) => patch[key])],
    );
    return rows.length > 0;
  }
  async holdOpenMessages(candidateId: string, at: string) {
    const rows = await this.run(
      `update ${T}.messages set status = 'held', status_changed_at = $2
       where candidate_id = $1 and status in ('pending', 'approved') returning id`,
      [candidateId, at],
    );
    return rows.length;
  }
  async listApproved() {
    const rows = await this.run(
      `select ${messageColumns} from ${T}.messages
       where status = 'approved' order by created_at, id`,
      [],
    );
    return rows.map(toMessage);
  }
  async purge(deliveredBefore: string, undeliveredBefore: string) {
    const delivered = await this.run(
      `delete from ${T}.messages
       where not preserved and status = 'delivered' and delivered_at < $1 returning id`,
      [deliveredBefore],
    );
    const undelivered = await this.run(
      `delete from ${T}.messages
       where not preserved and status in ('rejected', 'held') and status_changed_at < $1
       returning id`,
      [undeliveredBefore],
    );
    return { delivered: delivered.length, undelivered: undelivered.length };
  }

  async purgeUnconsented(
    createdBefore: string,
    consentedCandidateIds: readonly string[],
  ) {
    const rows = await this.run(
      `delete from ${T}.messages
       where not preserved and status in ('pending', 'approved') and created_at < $1
         and not (candidate_id = any($2::text[]))
       returning id`,
      [createdBefore, [...consentedCandidateIds]],
    );
    return rows.length;
  }

  async addCount(dayValue: string, kind: CounterKind, source: string) {
    await this.run(
      `insert into ${T}.message_counts (day, kind, source, count) values ($1, $2, $3, 1)
       on conflict (day, kind, source) do update set count = ${T}.message_counts.count + 1`,
      [dayValue, kind, source],
    );
  }
  async listCounts(sinceDay: string): Promise<CounterRow[]> {
    const rows = await this.run(
      `select day::text as day, kind, source, count from ${T}.message_counts
       where day >= $1 order by day desc, kind, source`,
      [sinceDay],
    );
    return rows.map((row) => ({
      day: day(row.day),
      kind: row.kind as CounterKind,
      source: String(row.source),
      count: Number(row.count),
    }));
  }
  async addDeliveredCount(candidateId: string, dayValue: string, count: number) {
    await this.run(
      `insert into ${T}.message_delivered_counts (candidate_id, day, count)
       values ($1, $2, $3)
       on conflict (candidate_id, day) do update
         set count = ${T}.message_delivered_counts.count + excluded.count`,
      [candidateId, dayValue, count],
    );
  }
  async listDeliveredCounts(): Promise<DeliveredCountRow[]> {
    const rows = await this.run(
      `select candidate_id, day::text as day, count from ${T}.message_delivered_counts
       order by day desc, candidate_id`,
      [],
    );
    return rows.map((row) => ({
      candidateId: String(row.candidate_id),
      day: day(row.day),
      count: Number(row.count),
    }));
  }

  async recordLoginFailure(adminId: string, at: string) {
    await this.run(
      `insert into ${T}.message_login_failures (admin_id, at) values ($1, $2)`,
      [adminId, at],
    );
  }
  async countLoginFailures(adminId: string, since: string) {
    const rows = await this.run(
      `select count(*)::int as n from ${T}.message_login_failures
       where admin_id = $1 and at >= $2`,
      [adminId, since],
    );
    return Number(rows[0]?.n ?? 0);
  }
  async appendAudit(entry: AuditEntry) {
    await this.run(
      `insert into ${T}.message_audit (at, actor, action, target, detail)
       values ($1, $2, $3, $4, $5)`,
      [entry.at, entry.actor, entry.action, entry.target, entry.detail],
    );
  }
  async listAudit(limit: number): Promise<AuditEntry[]> {
    const rows = await this.run(
      `select at, actor, action, target, detail from ${T}.message_audit
       order by id desc limit $1`,
      [limit],
    );
    return rows.map((row) => ({
      at: iso(row.at) ?? "",
      actor: String(row.actor),
      action: String(row.action),
      target: String(row.target),
      detail: String(row.detail),
    }));
  }
}
