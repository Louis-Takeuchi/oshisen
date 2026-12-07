import assert from "node:assert/strict";
import { test } from "node:test";
import { candidates2026, candidatesInDistrict } from "../lib/candidates2026.ts";
import { questionsForDistrict } from "../lib/election2026.ts";
import {
  BATCH_DELIVERY_FROM,
  MASK_MARK,
  canDeliverAt,
  isMessageReceptionOpen,
  jstDateLabel,
  jstDateTimeLabel,
  messageReception,
  replyDeadlineOf,
} from "../lib/messages/config.ts";
import {
  clientHash,
  decryptText,
  encryptText,
  hashPassword,
  newTotpSecret,
  signSession,
  stopToken,
  totpCode,
  verifyPassword,
  verifySession,
  verifyStopToken,
  verifyTotp,
} from "../lib/messages/crypto.ts";
import {
  initialThemeFor,
  messageFormPath,
  recipientStatusLabels,
  themeLabel,
  themeOptionsFor,
} from "../lib/messages/fields.ts";
import { composeDigest, type OutgoingMail } from "../lib/messages/mail.ts";
import { PostgresMessageStore } from "../lib/messages/store-postgres.ts";
import {
  approveMessage,
  forwardReply,
  isMaskedVersionOf,
  newMessageNumber,
  normalizeMessageNumber,
  recordButtonClick,
  rejectMessage,
  runDelivery,
  runRetention,
  stopReceiving,
  submitMessage,
  updateRecipient,
  type ServiceContext,
} from "../lib/messages/service.ts";
import { MemoryMessageStore } from "../lib/messages/store.ts";
import {
  containsUrl,
  countChars,
  looksLikePersonalInfo,
  validateMessage,
} from "../lib/messages/validate.ts";

const SECRET = "test-secret-test-secret-test-secret-0123456789";
const candidate = candidates2026[0];
const other = candidates2026[1];
const at = (value: string) => new Date(value);

function context(store: MemoryMessageStore, now: string): ServiceContext {
  return { store, secret: SECRET, now: at(now) };
}

async function accept(store: MemoryMessageStore, candidateId: string, now: string) {
  const result = await updateRecipient(context(store, now), "堀下", {
    candidateId,
    status: "accepting",
    deliveryEmail: `${candidateId}@example.org`,
    consentAt: at(now).toISOString(),
    consentBy: "本人",
    continueAfterElection: null,
    note: "",
  });
  assert.deepEqual(result, { ok: true, held: 0 });
}

const validForm = {
  source: "results",
  theme: "",
  body: "路線バスの補助について、通学で使っている立場から意見を送ります。",
  nickname: "",
  ageBand: "10s",
  area: "in-district",
  email: "",
  agree: true,
};

test("受付は公開中。開いていても、候補者への送信は選挙が終わってから", () => {
  assert.equal(messageReception, "open");
  assert.equal(isMessageReceptionOpen, true);
  // 受付を始めても、投票日が終わるまでは候補者に何も届けない。
  assert.ok(
    Date.parse(BATCH_DELIVERY_FROM) >= Date.parse("2026-12-14T00:00:00+09:00"),
  );
});

test("フォームへのリンクには出どころと設問IDだけを載せ、回答や一致度は載せない", () => {
  assert.equal(
    messageFormPath("abc", "results", "P01"),
    "/candidates/abc/message?from=results&q=P01",
  );
  assert.equal(messageFormPath("abc", "profile", "P01"), "/candidates/abc/message?from=profile");
  // テーマは、その選挙区の政策の質問8問＋「人となり・動画の感想」「その他」。
  for (const district of ["tsukuba", "tsuchiura"] as const) {
    const options = themeOptionsFor(district);
    assert.equal(options.length, questionsForDistrict(district).length + 2);
    assert.deepEqual(
      options.slice(-2).map((option) => option.label),
      ["人となり・動画の感想", "その他"],
    );
  }
  assert.equal(initialThemeFor("tsukuba", "p01"), "P01");
  // 別の選挙区の設問や不正な値は、最初の選択にしない。
  assert.equal(initialThemeFor("tsukuba", "U01"), "");
  assert.equal(initialThemeFor("tsukuba", "<script>"), "");
  assert.equal(themeLabel(""), "選択なし");
  assert.doesNotMatch(Object.values(recipientStatusLabels).join(""), /拒否/);
});

test("入力チェック：文字数・URL・同意・テーマ", () => {
  assert.equal(countChars("𠮷野家👍"), 4);
  const district = candidate.district;
  assert.equal(validateMessage(validForm, district).ok, true);
  const errors = (form: Record<string, unknown>) => {
    const result = validateMessage({ ...validForm, ...form }, district);
    return result.ok ? {} : result.errors;
  };
  assert.deepEqual(errors({ body: "短い" }), { body: "body-too-short" });
  assert.deepEqual(errors({ body: "あ".repeat(801) }), { body: "body-too-long" });
  assert.equal(validateMessage({ ...validForm, body: "あ".repeat(800) }, district).ok, true);
  assert.deepEqual(errors({ body: "くわしくは https://example.com を見てください" }), {
    body: "body-has-url",
  });
  assert.deepEqual(errors({ agree: false }), { agree: "agree-required" });
  assert.deepEqual(errors({ nickname: "あ".repeat(21) }), {
    nickname: "nickname-too-long",
  });
  assert.deepEqual(errors({ email: "not-an-address" }), { email: "email-invalid" });
  assert.deepEqual(errors({ theme: "Z99" }), { theme: "theme-invalid" });
  // 項目にないもの（診断の回答・一致度）は、渡されても受け取らない。
  const withExtras: Record<string, unknown> = {
    ...validForm,
    answers: { P01: 7 },
    matchScore: 80,
  };
  const result = validateMessage(withExtras, district);
  assert.ok(result.ok);
  assert.deepEqual(Object.keys(result.value).sort(), [
    "ageBand",
    "area",
    "body",
    "email",
    "nickname",
    "source",
    "theme",
  ]);
});

test("URLは送信不可、電話番号・メールアドレスらしき文字列は確認を出すだけ", () => {
  for (const text of [
    "http://example.com",
    "ｈｔｔｐｓ：／／example.jp/a",
    "www.example.org を見て",
    "くわしくは example.com まで",
    "bit.ly/abc です",
  ])
    assert.equal(containsUrl(text), true, text);
  for (const text of [
    "バスの本数を1.5倍にしてほしいです。",
    "予算は3.2億円と聞きました。よろしくお願いします。",
    "連絡は taro@example.com までお願いします",
    "午後3時.までに",
  ])
    assert.equal(containsUrl(text), false, text);
  for (const text of [
    "電話は 090-1234-5678 です",
    "０２９ー８５３ー１２３４",
    "taro@example.com に連絡を",
  ])
    assert.equal(looksLikePersonalInfo(text), true, text);
  for (const text of ["2026年12月13日の投票", "予算は1200000円"])
    assert.equal(looksLikePersonalInfo(text), false, text);
});

test("秘密情報：連投制限のハッシュ・メールの暗号化・停止リンク・2段階認証", () => {
  const hash = clientHash(SECRET, "203.0.113.5");
  assert.equal(hash, clientHash(SECRET, "203.0.113.5"));
  assert.notEqual(hash, clientHash(SECRET, "203.0.113.6"));
  assert.doesNotMatch(hash, /203/);

  const stored = encryptText(SECRET, "sender@example.com");
  assert.doesNotMatch(stored, /sender|example/);
  assert.equal(decryptText(SECRET, stored), "sender@example.com");
  assert.equal(decryptText("another-secret-another-secret-12345", stored), null);

  const token = stopToken(SECRET, candidate.id);
  assert.equal(verifyStopToken(SECRET, candidate.id, token), true);
  assert.equal(verifyStopToken(SECRET, other.id, token), false);

  const password = hashPassword("correct horse battery");
  assert.equal(verifyPassword("correct horse battery", password), true);
  assert.equal(verifyPassword("wrong", password), false);

  // RFC 6238 の検査値（SHA-1・秘密 "12345678901234567890"・59秒 → 287082）。
  const rfcSecret = "GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ";
  assert.equal(totpCode(rfcSecret, new Date(59_000)), "287082");
  assert.equal(verifyTotp(rfcSecret, "287082", new Date(59_000)), true);
  assert.equal(verifyTotp(rfcSecret, "287082", new Date(59_000 + 5 * 60_000)), false);
  assert.match(newTotpSecret(), /^[A-Z2-7]{32}$/);

  const now = at("2026-12-08T10:00:00+09:00");
  const session = signSession(SECRET, {
    adminId: "horishita",
    expiresAt: now.getTime() + 60_000,
  });
  assert.equal(verifySession(SECRET, session, now)?.adminId, "horishita");
  assert.equal(verifySession(SECRET, session, new Date(now.getTime() + 61_000)), null);
  assert.equal(verifySession(SECRET, `${session}x`, now), null);
});

test("一括送信ができる時刻と、返信を転送できる期限（日本時間）", () => {
  // 選挙期間が終わるまで（〜12/13）は、候補者に何も送らない。
  assert.equal(canDeliverAt(at("2026-12-13T23:59:00+09:00")), false);
  assert.equal(canDeliverAt(at(BATCH_DELIVERY_FROM)), true);
  assert.equal(canDeliverAt(at("2026-12-20T10:00:00+09:00")), true);
  // 返信の転送は、一括送信から30日以内に届いたものだけ。
  assert.equal(
    replyDeadlineOf("2026-12-20T10:00:00+09:00").toISOString(),
    at("2027-01-19T10:00:00+09:00").toISOString(),
  );
  assert.equal(jstDateLabel(at("2027-01-19T10:00:00+09:00")), "2027年1月19日");
  assert.equal(
    jstDateTimeLabel(at("2026-12-08T05:32:00Z")),
    "2026年12月8日（火）14:32",
  );
});

test("メッセージ番号：6桁で重ならず、連番にしない", async () => {
  for (let index = 0; index < 200; index += 1)
    assert.match(newMessageNumber(), /^[1-9]\d{5}$/);
  assert.equal(normalizeMessageNumber(" No. 482913 "), "482913");
  assert.equal(normalizeMessageNumber("４８２９１３"), "482913");
  assert.equal(normalizeMessageNumber("48291"), null);
  assert.equal(normalizeMessageNumber("4829133"), null);

  const store = new MemoryMessageStore();
  const now = "2026-12-08T10:00:00+09:00";
  await accept(store, candidate.id, now);
  for (let index = 0; index < 5; index += 1)
    await submitMessage(context(store, now), candidate.id, validForm, `192.0.2.${index + 1}`);
  const numbers = store.messages.map((message) => message.number);
  assert.equal(new Set(numbers).size, 5);
  for (const number of numbers) assert.match(number, /^\d{6}$/);
  assert.equal((await store.getMessageByNumber(numbers[2]))?.id, store.messages[2].id);
  assert.equal(await store.getMessageByNumber("000000"), null);
  // 同じ番号は保存しない（受付側が番号を変えてやり直す）。
  const { number, ...rest } = store.messages[0];
  assert.equal(await store.insertMessage({ ...rest, id: "another", number }), false);
  assert.equal(store.messages.length, 5);
});

test("保存先（Postgres）：番号が重なったら保存せず、番号で引ける", async () => {
  const calls: { text: string; params: readonly unknown[] }[] = [];
  let returned: Record<string, unknown>[] = [];
  const store = new PostgresMessageStore(async (text, params) => {
    calls.push({ text, params });
    return returned;
  });
  const message = {
    id: "id-1",
    number: "482913",
    candidateId: candidate.id,
    source: "results" as const,
    theme: "",
    body: "本文です。よろしくお願いします。",
    nickname: "",
    ageBand: "none",
    area: "none",
    senderEmailEnc: null,
    personalInfoFlag: false,
    clientHash: "x",
    createdAt: "2026-12-08T01:00:00.000Z",
  };
  returned = [{ id: "id-1" }];
  assert.equal(await store.insertMessage(message), true);
  assert.match(calls[0].text, /on conflict \(number\) do nothing returning id/);
  assert.equal(calls[0].params[1], "482913");
  assert.equal(calls[0].params.length, 13);
  returned = [];
  assert.equal(await store.insertMessage(message), false);
  assert.equal(await store.getMessageByNumber("482913"), null);
  assert.match(calls[2].text, /where number = \$1/);
  await store.listApproved();
  assert.match(calls[3].text, /where status = 'approved' order by created_at, id/);
});

test("受付：同意を得る前の候補者宛ても預かる。止めた・不参加の候補者宛ては受け付けない", async () => {
  const store = new MemoryMessageStore();
  const now = "2026-12-08T10:00:00+09:00";
  const setStatus = (candidateId: string, status: string) =>
    updateRecipient(context(store, now), "堀下", {
      candidateId,
      status,
      deliveryEmail: "",
      consentAt: null,
      consentBy: "",
      continueAfterElection: null,
      note: "",
    });
  // 記録のない候補者（受付準備中）宛ても受け付けて、確認待ちとして預かる。
  assert.equal(
    (await submitMessage(context(store, now), candidate.id, validForm, "203.0.113.5")).ok,
    true,
  );
  assert.equal(store.messages.length, 1);
  assert.equal(store.messages[0].status, "pending");
  // 依頼中にしても、預かったメッセージは配信しない扱いにならない。
  assert.deepEqual(await setStatus(candidate.id, "requested"), { ok: true, held: 0 });
  assert.equal(store.messages[0].status, "pending");
  assert.equal(
    (await submitMessage(context(store, now), candidate.id, validForm, "203.0.113.6")).ok,
    true,
  );
  // 届け先・同意日時・回答者名がそろわないと「受付中」にできない（沈黙は同意ではない）。
  assert.deepEqual(await setStatus(candidate.id, "accepting"), {
    ok: false,
    reason: "consent-required",
  });
  // 受付停止中・不参加の候補者宛ては受け付けず、預かっていた分も配信しない扱いにする。
  assert.deepEqual(await setStatus(candidate.id, "declined"), { ok: true, held: 2 });
  assert.deepEqual(
    store.messages.map((message) => message.status),
    ["held", "held"],
  );
  assert.deepEqual(
    await submitMessage(context(store, now), candidate.id, validForm, "203.0.113.7"),
    { ok: false, reason: "not-accepting", status: "declined" },
  );
  await setStatus(other.id, "paused");
  assert.deepEqual(
    await submitMessage(context(store, now), other.id, validForm, "203.0.113.8"),
    { ok: false, reason: "not-accepting", status: "paused" },
  );
  assert.equal(store.messages.length, 2);
  assert.deepEqual(
    await submitMessage(context(store, now), "not-a-candidate", validForm, "203.0.113.5"),
    { ok: false, reason: "unknown-candidate" },
  );
});

test("一括送信：同意待ちの候補者宛ては送らずに預かり、同意を得たあとの一括送信で届ける", async () => {
  const store = new MemoryMessageStore();
  const setup = "2026-12-08T10:00:00+09:00";
  await accept(store, candidate.id, setup);
  await submitMessage(context(store, setup), candidate.id, validForm, "192.0.2.1");
  await submitMessage(context(store, setup), other.id, validForm, "192.0.2.2");
  for (const message of store.messages)
    await approveMessage(context(store, setup), "堀下", message.id);
  const sent: OutgoingMail[] = [];
  const options = {
    actor: "堀下",
    mailer: async (mail: OutgoingMail) => void sent.push(mail),
    origin: "https://www.oshisen.com",
    contactEmail: "info@oshisen.com",
  };
  const first = await runDelivery(context(store, "2026-12-20T10:00:00+09:00"), options);
  assert.deepEqual(first, {
    status: "done",
    mails: 1,
    messages: 1,
    held: 0,
    waiting: 1,
    failed: [],
  });
  assert.deepEqual(sent.map((mail) => mail.to), [`${candidate.id}@example.org`]);
  assert.equal(store.messages[1].status, "approved");
  assert.match(store.audit.at(-1)?.detail ?? "", /同意待ちで預かり1通/);

  // 尋ねた結果、同意があったら、次の一括送信で届ける。
  await accept(store, other.id, "2026-12-22T09:00:00+09:00");
  const next = await runDelivery(context(store, "2026-12-22T10:00:00+09:00"), options);
  assert.equal(next.messages, 1);
  assert.equal(next.waiting, 0);
  assert.deepEqual(sent.map((mail) => mail.to).slice(1), [`${other.id}@example.org`]);
});

test("受付：自動チェックで止まったものは保存しない。連投は10分に1通・1日10通まで", async () => {
  const store = new MemoryMessageStore();
  const now = "2026-12-08T10:00:00+09:00";
  for (const entry of candidates2026) await accept(store, entry.id, now);

  const invalid = await submitMessage(
    context(store, now),
    candidate.id,
    { ...validForm, body: "https://example.com を見てください。お願いします。" },
    "203.0.113.5",
  );
  assert.deepEqual(invalid, {
    ok: false,
    reason: "invalid",
    errors: { body: "body-has-url" },
  });
  assert.equal(store.messages.length, 0);

  const first = await submitMessage(
    context(store, now),
    candidate.id,
    { ...validForm, email: "sender@example.com", answers: { P01: 7 } },
    "203.0.113.5",
  );
  assert.deepEqual(first, { ok: true });
  const [saved] = store.messages;
  assert.equal(saved.status, "pending");
  assert.equal(saved.source, "results");
  // IPアドレスもメールアドレスも、そのままの形では保存しない。
  assert.doesNotMatch(JSON.stringify(saved), /203\.0\.113\.5|sender@example\.com/);
  assert.equal(decryptText(SECRET, saved.senderEmailEnc ?? ""), "sender@example.com");
  assert.equal("answers" in saved, false);

  // 同じ端末から同じ候補者へは10分に1通。
  assert.deepEqual(
    await submitMessage(context(store, "2026-12-08T10:09:00+09:00"), candidate.id, validForm, "203.0.113.5"),
    { ok: false, reason: "rate-limited", scope: "candidate" },
  );
  assert.equal(
    (await submitMessage(context(store, "2026-12-08T10:11:00+09:00"), candidate.id, validForm, "203.0.113.5")).ok,
    true,
  );
  // 別の端末は制限されない。
  assert.equal(
    (await submitMessage(context(store, now), candidate.id, validForm, "198.51.100.7")).ok,
    true,
  );
  // 全体で1日10通まで（別の候補者宛てを足していく）。
  const others = candidates2026.filter((entry) => entry.id !== candidate.id);
  let accepted = 2;
  let limited = false;
  for (const entry of others) {
    const result = await submitMessage(
      context(store, "2026-12-08T11:00:00+09:00"),
      entry.id,
      validForm,
      "203.0.113.5",
    );
    if (result.ok) accepted += 1;
    else {
      assert.deepEqual(result, { ok: false, reason: "rate-limited", scope: "daily" });
      limited = true;
      break;
    }
  }
  assert.equal(accepted, 10);
  assert.equal(limited, others.length >= 9);
});

test("確認：本文は書き換えず、個人情報を伏せるときは印を残す", async () => {
  const original = "電話は 090-1234-5678 です。\n折り返しをお願いします。";
  assert.equal(isMaskedVersionOf(original, original), true);
  assert.equal(
    isMaskedVersionOf(original, `電話は ${MASK_MARK} です。\n折り返しをお願いします。`),
    true,
  );
  assert.equal(isMaskedVersionOf(original, `${MASK_MARK}\n折り返しをお願いします。`), true);
  assert.equal(isMaskedVersionOf(original, `電話は 090-1234-5678 です。\n${MASK_MARK}`), true);
  // 言い回しの変更・削除・追記、何も伏せていない印は通さない。
  assert.equal(isMaskedVersionOf(original, "電話は です。\n折り返しをお願いします。"), false);
  assert.equal(
    isMaskedVersionOf(original, `電話は ${MASK_MARK} です。\n折り返しは不要です。`),
    false,
  );
  assert.equal(isMaskedVersionOf(original, `${original}${MASK_MARK}`), false);
  assert.equal(isMaskedVersionOf(original, `${MASK_MARK}${original}`), false);

  const store = new MemoryMessageStore();
  const now = "2026-12-08T10:00:00+09:00";
  await accept(store, candidate.id, now);
  await submitMessage(
    context(store, now),
    candidate.id,
    { ...validForm, body: original },
    "203.0.113.5",
  );
  const [message] = store.messages;
  assert.equal(message.personalInfoFlag, true);
  assert.deepEqual(
    await approveMessage(context(store, now), "堀下", message.id, "まったく別の文章に書き換え"),
    { ok: false, reason: "invalid-mask" },
  );
  assert.deepEqual(
    await approveMessage(
      context(store, now),
      "堀下",
      message.id,
      `電話は ${MASK_MARK} です。\r\n折り返しをお願いします。`,
    ),
    { ok: true },
  );
  const approved = store.messages[0];
  assert.equal(approved.status, "approved");
  assert.equal(approved.body, original);
  assert.equal(approved.deliveryBody?.includes("090"), false);
  assert.equal(approved.reviewedBy, "堀下");
  // 確認済みのものをもう一度確認・却下することはできない。
  assert.deepEqual(await approveMessage(context(store, now), "堀下", message.id), {
    ok: false,
    reason: "not-pending",
  });
  assert.deepEqual(
    await rejectMessage(context(store, now), "堀下", message.id, {
      reason: "abuse",
      preserve: false,
      notify: false,
    }),
    { ok: false, reason: "not-pending" },
  );
});

test("却下：理由区分を記録し、送信者には理由区分だけを知らせる", async () => {
  const store = new MemoryMessageStore();
  const now = "2026-12-08T10:00:00+09:00";
  await accept(store, candidate.id, now);
  await submitMessage(
    context(store, now),
    candidate.id,
    { ...validForm, email: "sender@example.com" },
    "203.0.113.5",
  );
  const [message] = store.messages;
  const sent: OutgoingMail[] = [];
  assert.deepEqual(
    await rejectMessage(context(store, now), "堀下", message.id, {
      reason: "unknown-reason",
      preserve: false,
      notify: true,
    }),
    { ok: false, reason: "invalid-reason" },
  );
  const result = await rejectMessage(
    context(store, now),
    "堀下",
    message.id,
    { reason: "promotion", preserve: true, notify: true },
    {
      mailer: async (mail) => void sent.push(mail),
      rulesUrl: "https://www.oshisen.com/message-rules",
      contactEmail: "info@oshisen.com",
    },
  );
  assert.deepEqual(result, { ok: true, notified: true });
  assert.equal(store.messages[0].status, "rejected");
  assert.equal(store.messages[0].rejectReason, "promotion");
  assert.equal(store.messages[0].preserved, true);
  assert.equal(sent.length, 1);
  assert.equal(sent[0].to, "sender@example.com");
  assert.match(sent[0].text, /理由の区分：宣伝や勧誘/);
  // 本文は送り返さない。
  assert.ok(!sent[0].text.includes(message.body));
});

test("一括送信：選挙が終わる前には何も送らず、確認済みだけを候補者ごとに1通にまとめる", async () => {
  const store = new MemoryMessageStore();
  const setup = "2026-12-08T10:00:00+09:00";
  await accept(store, candidate.id, setup);
  await accept(store, other.id, setup);
  const sent: OutgoingMail[] = [];
  const mailer = async (mail: OutgoingMail) => void sent.push(mail);
  const options = {
    actor: "堀下",
    mailer,
    origin: "https://www.oshisen.com",
    contactEmail: "info@oshisen.com",
  };
  const submit = (candidateId: string, body: string, ip: string, now = setup, extra = {}) =>
    submitMessage(context(store, now), candidateId, { ...validForm, body, ...extra }, ip);

  await submit(candidate.id, "一通目のメッセージです。よろしくお願いします。", "192.0.2.1", setup, {
    email: "first@example.com",
    nickname: "つくばの高校生",
    theme: "human",
  });
  await submit(candidate.id, "二通目のメッセージです。批判的な意見も届けます。", "192.0.2.2");
  await submit(candidate.id, "三通目は確認が終わっていないメッセージです。", "192.0.2.3");
  await submit(candidate.id, "四通目はルール違反として届けないメッセージです。", "192.0.2.4");
  await submit(other.id, "別の候補者宛てのメッセージです。よろしくお願いします。", "192.0.2.5");
  const [m1, m2, m3, m4, m5] = store.messages;
  const review = "2026-12-09T11:00:00+09:00";
  await approveMessage(context(store, review), "堀下", m1.id);
  await approveMessage(context(store, review), "堀下", m2.id);
  await rejectMessage(context(store, review), "堀下", m4.id, {
    reason: "abuse",
    preserve: false,
    notify: false,
  });
  await approveMessage(context(store, review), "堀下", m5.id);

  // 選挙期間中（〜12/13）は、何度実行しても送らない。
  for (const now of ["2026-12-12T18:00:00+09:00", "2026-12-13T18:30:00+09:00", "2026-12-13T23:59:00+09:00"]) {
    const report = await runDelivery(context(store, now), options);
    assert.equal(report.status, "too-early", now);
  }
  assert.equal(sent.length, 0);
  assert.equal(store.messages.filter((message) => message.status === "delivered").length, 0);

  // 事務局が決めた日（ここでは12/20）に一括で送る。
  const batchAt = "2026-12-20T10:00:00+09:00";
  const first = await runDelivery(context(store, batchAt), options);
  assert.deepEqual(first, { status: "done", mails: 2, messages: 3, held: 0, waiting: 0, failed: [] });
  assert.equal(sent.length, 2);
  // 届出順に送る。
  assert.deepEqual(
    sent.map((mail) => mail.to),
    [`${candidate.id}@example.org`, `${other.id}@example.org`],
  );
  const digest = sent[0];
  assert.equal(digest.subject, "【オシセン】有権者からのメッセージ（2通）");
  assert.match(digest.text, new RegExp(`^${candidate.name} 様`));
  // 1件ごとに、メッセージ番号・受付日時・テーマ・呼び名・年代・選挙区・本文を載せる。
  assert.ok(digest.text.includes(`メッセージ番号：${m1.number}`));
  assert.ok(digest.text.includes(`メッセージ番号：${m2.number}`));
  assert.match(digest.text, /受付日時：2026年12月8日（火）10:00/);
  assert.match(digest.text, /テーマ：人となり・動画の感想/);
  assert.match(digest.text, /呼び名：つくばの高校生/);
  assert.match(digest.text, /呼び名：匿名/);
  assert.match(digest.text, /年代：10代/);
  assert.match(digest.text, /選挙区：この選挙区内/);
  assert.ok(digest.text.includes("一通目のメッセージです。"));
  assert.ok(digest.text.includes("二通目のメッセージです。"));
  // 返信は事務局が受け取り、30日以内に届いたものだけ転送する（期限の日付も書く）。
  assert.match(digest.text, /返信は事務局が受け取ります/);
  assert.match(digest.text, /2027年1月19日まで（このメールの送信から30日以内）/);
  assert.match(digest.text, /送り主のメールアドレスはお渡ししません/);
  assert.match(digest.text, /https:\/\/www\.oshisen\.com\/messages\/stop\?c=/);
  // 未確認・却下、他の候補者宛て、送信者のメールアドレス、出どころは載せない。
  for (const hidden of ["三通目", "四通目", m3.number, m4.number, m5.number, "first@example.com", "results", "profile"])
    assert.ok(!digest.text.includes(hidden), hidden);
  assert.equal(store.messages.filter((message) => message.status === "delivered").length, 3);
  assert.deepEqual(await store.listDeliveredCounts(), [
    { candidateId: candidate.id, day: "2026-12-20", count: 2 },
    { candidateId: other.id, day: "2026-12-20", count: 1 },
  ]);
  // だれが実行したかを記録する。
  assert.equal(store.audit.at(-1)?.action, "deliver");
  assert.equal(store.audit.at(-1)?.actor, "堀下");

  // もう一度実行しても、二重には送らない。0通の候補者には送らない。
  const again = await runDelivery(context(store, "2026-12-20T10:05:00+09:00"), options);
  assert.deepEqual(again, { status: "done", mails: 0, messages: 0, held: 0, waiting: 0, failed: [] });
  assert.equal(sent.length, 2);

  // 一括送信のあとに確認した分は、次に実行したときに、その分だけを送る。
  await approveMessage(context(store, "2026-12-21T09:00:00+09:00"), "堀下", m3.id);
  const next = await runDelivery(context(store, "2026-12-22T10:00:00+09:00"), options);
  assert.equal(next.messages, 1);
  assert.equal(sent[2].subject, "【オシセン】有権者からのメッセージ（1通）");
  assert.ok(sent[2].text.includes("三通目"));
  assert.ok(!sent[2].text.includes("一通目"));
});

test("一括送信：送信に失敗した分は配信待ちのまま残し、受付を止めた候補者には送らない", async () => {
  const store = new MemoryMessageStore();
  const setup = "2026-12-15T10:00:00+09:00";
  await accept(store, candidate.id, setup);
  await accept(store, other.id, setup);
  await submitMessage(context(store, setup), candidate.id, validForm, "192.0.2.1");
  await submitMessage(context(store, setup), other.id, validForm, "192.0.2.2");
  await submitMessage(context(store, setup), other.id, validForm, "192.0.2.3");
  const [m1, m2, m3] = store.messages;
  await approveMessage(context(store, setup), "堀下", m1.id);
  await approveMessage(context(store, setup), "堀下", m2.id);

  // 送信後に候補者が受付を止めた：確認待ち・配信待ちは held。停止後は送れない。
  const stopped = await stopReceiving(context(store, "2026-12-15T12:00:00+09:00"), other.id);
  assert.deepEqual(stopped, { ok: true, held: 2 });
  assert.equal((await store.getRecipient(other.id))?.status, "paused");
  assert.deepEqual(
    [m2.id, m3.id].map((id) => store.messages.find((message) => message.id === id)?.status),
    ["held", "held"],
  );
  assert.deepEqual(
    await submitMessage(context(store, "2026-12-15T12:30:00+09:00"), other.id, validForm, "192.0.2.4"),
    { ok: false, reason: "not-accepting", status: "paused" },
  );

  const failing = await runDelivery(context(store, "2026-12-15T18:00:00+09:00"), {
    actor: "堀下",
    mailer: async () => {
      throw new Error("mail service down");
    },
    origin: "https://www.oshisen.com",
    contactEmail: "info@oshisen.com",
  });
  assert.deepEqual(failing.failed, [candidate.id]);
  assert.equal(store.messages[0].status, "approved");

  const sent: OutgoingMail[] = [];
  const retry = await runDelivery(context(store, "2026-12-16T18:00:00+09:00"), {
    actor: "堀下",
    mailer: async (mail) => void sent.push(mail),
    origin: "https://www.oshisen.com",
    contactEmail: "info@oshisen.com",
  });
  assert.equal(retry.messages, 1);
  assert.deepEqual(sent.map((mail) => mail.to), [`${candidate.id}@example.org`]);
});

test("返信の転送：30日以内に届いたものだけ、メールアドレスを書いた人へ、本文を書き換えずに", async () => {
  const store = new MemoryMessageStore();
  const setup = "2026-12-08T10:00:00+09:00";
  await accept(store, candidate.id, setup);
  await submitMessage(
    context(store, setup),
    candidate.id,
    { ...validForm, email: "sender@example.com", theme: "human" },
    "192.0.2.1",
  );
  await submitMessage(context(store, setup), candidate.id, validForm, "192.0.2.2");
  await submitMessage(context(store, setup), candidate.id, validForm, "192.0.2.3");
  const [withEmail, withoutEmail, undelivered] = store.messages;
  await approveMessage(context(store, setup), "堀下", withEmail.id);
  await approveMessage(context(store, setup), "堀下", withoutEmail.id);
  const sent: OutgoingMail[] = [];
  const mailer = async (mail: OutgoingMail) => void sent.push(mail);
  const options = { mailer, contactEmail: "info@oshisen.com" };
  const reply = "メッセージをありがとうございます。\r\n  路線バスの件、議会で取り上げます。\n";
  const forward = (id: string, now: string, receivedAt: string | null, body = reply) =>
    forwardReply(context(store, now), "堀下", { id, replyBody: body, receivedAt }, options);

  // 候補者に届ける前のメッセージには転送しない。
  assert.deepEqual(
    await forward(withEmail.id, "2026-12-19T10:00:00+09:00", at("2026-12-19T09:00:00+09:00").toISOString()),
    { ok: false, reason: "not-delivered" },
  );
  const batchAt = "2026-12-20T10:00:00+09:00";
  await runDelivery(context(store, batchAt), {
    actor: "堀下",
    mailer: async () => {},
    origin: "https://www.oshisen.com",
    contactEmail: "info@oshisen.com",
  });
  const received = (value: string) => at(value).toISOString();
  const later = "2027-01-25T10:00:00+09:00";

  assert.deepEqual(await forward("missing", later, received("2026-12-25T09:00:00+09:00")), {
    ok: false,
    reason: "not-found",
  });
  assert.deepEqual(await forward(undelivered.id, later, received("2026-12-25T09:00:00+09:00")), {
    ok: false,
    reason: "not-delivered",
  });
  // メールアドレスを書いていない人には転送できない。
  assert.deepEqual(await forward(withoutEmail.id, later, received("2026-12-25T09:00:00+09:00")), {
    ok: false,
    reason: "no-email",
  });
  assert.deepEqual(await forward(withEmail.id, later, received("2026-12-25T09:00:00+09:00"), " \n "), {
    ok: false,
    reason: "empty",
  });
  // 届いた日時がない／一括送信より前／いまより先は受け付けない。
  for (const value of [null, received("2026-12-20T09:59:00+09:00"), received("2027-01-26T00:00:00+09:00")])
    assert.deepEqual(await forward(withEmail.id, later, value), {
      ok: false,
      reason: "invalid-received-at",
    });
  // 一括送信から30日を過ぎて届いた返信は転送しない。
  assert.deepEqual(await forward(withEmail.id, later, received("2027-01-19T10:01:00+09:00")), {
    ok: false,
    reason: "too-late",
  });
  assert.equal(sent.length, 0);
  assert.equal(store.messages[0].replyForwardedAt, null);

  // 30日以内に届いていれば、転送の作業がそのあとになっても送る。
  assert.deepEqual(await forward(withEmail.id, later, received("2027-01-19T10:00:00+09:00")), {
    ok: true,
  });
  assert.equal(sent.length, 1);
  assert.equal(sent[0].to, "sender@example.com");
  assert.equal(sent[0].subject, `【オシセン】${candidate.name}さんからの返信をお届けします`);
  // 本文は書き換えない（改行コードをそろえるだけ）。
  assert.ok(sent[0].text.includes("メッセージをありがとうございます。\n  路線バスの件、議会で取り上げます。\n"));
  assert.match(sent[0].text, /テーマ：人となり・動画の感想/);
  assert.match(sent[0].text, /あなたのメールアドレスは、.+さんに渡していません/);
  assert.equal(store.messages[0].replyForwardedAt, at(later).toISOString());
  const entry = store.audit.at(-1);
  assert.equal(entry?.action, "forward-reply");
  assert.equal(entry?.target, withEmail.number);
  // 操作の記録に、送信者のメールアドレスや返信の本文は残さない。
  assert.doesNotMatch(JSON.stringify(store.audit), /sender@example\.com|路線バスの件/);

  // 送信に失敗したら、転送済みにしない。
  const failed = await forwardReply(
    context(store, later),
    "堀下",
    { id: withEmail.id, replyBody: "二通目の返信です。", receivedAt: received("2027-01-10T09:00:00+09:00") },
    {
      mailer: async () => {
        throw new Error("mail service down");
      },
      contactEmail: "info@oshisen.com",
    },
  );
  assert.deepEqual(failed, { ok: false, reason: "send-failed" });
});

test("保存期間：配信済みは90日、却下・未配信は30日で消す。保全したものと件数は残す", async () => {
  const store = new MemoryMessageStore();
  const setup = "2026-12-15T10:00:00+09:00";
  await accept(store, candidate.id, setup);
  const ips = ["192.0.2.1", "192.0.2.2", "192.0.2.3", "192.0.2.4"];
  for (const ip of ips) await submitMessage(context(store, setup), candidate.id, validForm, ip);
  const [delivered, rejected, preserved, pending] = store.messages;
  await approveMessage(context(store, setup), "堀下", delivered.id);
  await rejectMessage(context(store, setup), "堀下", rejected.id, {
    reason: "promotion",
    preserve: false,
    notify: false,
  });
  await rejectMessage(context(store, setup), "堀下", preserved.id, {
    reason: "abuse",
    preserve: true,
    notify: false,
  });
  await runDelivery(context(store, "2026-12-15T18:00:00+09:00"), {
    actor: "堀下",
    mailer: async () => {},
    origin: "https://www.oshisen.com",
    contactEmail: "info@oshisen.com",
  });

  assert.deepEqual(await runRetention(context(store, "2027-01-13T18:00:00+09:00")), {
    delivered: 0,
    undelivered: 0,
    unconsented: 0,
  });
  assert.deepEqual(await runRetention(context(store, "2027-01-15T18:00:00+09:00")), {
    delivered: 0,
    undelivered: 1,
    unconsented: 0,
  });
  assert.deepEqual(await runRetention(context(store, "2027-03-16T18:00:00+09:00")), {
    delivered: 1,
    undelivered: 0,
    unconsented: 0,
  });
  assert.deepEqual(
    store.messages.map((message) => message.id).sort(),
    [preserved.id, pending.id].sort(),
  );
  // 本文を消したあとも、候補者ごと・日ごとの件数は残る。
  assert.deepEqual(await store.listDeliveredCounts(), [
    { candidateId: candidate.id, day: "2026-12-15", count: 1 },
  ]);
});

test("保存期間：同意のない候補者宛ては受付から30日で、届けずに消す。同意した候補者宛ては残す", async () => {
  const store = new MemoryMessageStore();
  const received = "2026-12-08T10:00:00+09:00";
  await accept(store, candidate.id, received);
  const third = candidates2026[2];
  await submitMessage(context(store, received), candidate.id, validForm, "192.0.2.1");
  await submitMessage(context(store, received), other.id, validForm, "192.0.2.2");
  await submitMessage(context(store, received), other.id, validForm, "192.0.2.3");
  await submitMessage(context(store, received), third.id, validForm, "192.0.2.4");
  const [toConsented, approvedWaiting, pendingWaiting, preservedWaiting] = store.messages;
  await approveMessage(context(store, received), "堀下", toConsented.id);
  await approveMessage(context(store, received), "堀下", approvedWaiting.id);
  // 保全の印が付いたものは、同意がなくても消さない。
  const index = store.messages.findIndex((message) => message.id === preservedWaiting.id);
  store.messages[index] = { ...store.messages[index], preserved: true };
  await updateRecipient(context(store, received), "堀下", {
    candidateId: other.id,
    status: "requested",
    deliveryEmail: "",
    consentAt: null,
    consentBy: "",
    continueAfterElection: null,
    note: "",
  });

  // 受付から30日を過ぎるまでは消さない。
  assert.equal(
    (await runRetention(context(store, "2027-01-07T09:00:00+09:00"))).unconsented,
    0,
  );
  const result = await runRetention(context(store, "2027-01-07T11:00:00+09:00"));
  assert.deepEqual(result, { delivered: 0, undelivered: 0, unconsented: 2 });
  assert.deepEqual(
    store.messages.map((message) => message.id).sort(),
    [toConsented.id, preservedWaiting.id].sort(),
  );
  assert.equal(pendingWaiting.candidateId, other.id);
  assert.match(store.audit.at(-1)?.detail ?? "", /同意のないまま30日を過ぎた2通を削除/);
});

test("計測：ボタンのクリック数（from別）・送信数・承認数だけを内部で数える", async () => {
  const store = new MemoryMessageStore();
  const now = "2026-12-08T10:00:00+09:00";
  await accept(store, candidate.id, now);
  assert.equal(await recordButtonClick(context(store, now), "results"), true);
  assert.equal(await recordButtonClick(context(store, now), "results"), true);
  assert.equal(await recordButtonClick(context(store, now), "profile"), true);
  assert.equal(await recordButtonClick(context(store, now), candidate.id), false);
  await submitMessage(context(store, now), candidate.id, validForm, "192.0.2.1");
  await approveMessage(context(store, now), "堀下", store.messages[0].id);
  const counts = await store.listCounts("2026-12-01");
  assert.deepEqual(
    counts.map((row) => `${row.kind}:${row.source}:${row.count}`).sort(),
    ["approved:results:1", "click:profile:1", "click:results:2", "submitted:results:1"],
  );
  // 件数に候補者や利用者の情報は入れない。
  assert.deepEqual(Object.keys(counts[0]).sort(), ["count", "day", "kind", "source"]);
});

test("配信メールは全候補者で同じ形（名前と件数だけが違う）", () => {
  const [a, b] = candidatesInDistrict("tsukuba");
  const message = {
    id: "m",
    number: "482913",
    candidateId: a.id,
    source: "profile" as const,
    theme: "",
    body: "本文です。よろしくお願いします。",
    deliveryBody: null,
    nickname: "",
    ageBand: "none",
    area: "none",
    senderEmailEnc: null,
    status: "approved" as const,
    rejectReason: null,
    preserved: false,
    personalInfoFlag: false,
    reviewedBy: "堀下",
    reviewedAt: "2026-12-14T01:00:00.000Z",
    deliveredAt: null,
    replyForwardedAt: null,
    statusChangedAt: "2026-12-14T01:00:00.000Z",
    clientHash: "x",
    createdAt: "2026-12-08T01:00:00.000Z",
  };
  const compose = (name: string) =>
    composeDigest({
      candidateName: name,
      messages: [message],
      replyUntilLabel: "2027年1月19日",
      stopUrl: "https://www.oshisen.com/messages/stop",
      contactEmail: "info@oshisen.com",
    });
  assert.equal(compose(a.name).subject, compose(b.name).subject);
  assert.equal(
    compose(a.name).text.replace(a.name, "◯"),
    compose(b.name).text.replace(b.name, "◯"),
  );
});
