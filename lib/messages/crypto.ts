import {
  createCipheriv,
  createDecipheriv,
  createHmac,
  randomBytes,
  scryptSync,
  timingSafeEqual,
} from "node:crypto";

/**
 * メッセージ機能の秘密情報の扱い。元になる鍵は環境変数 MESSAGE_SECRET の1つだけで、
 * 用途ごとに別の鍵を作って使う（連投制限のハッシュ／メールアドレスの暗号化／
 * 受け取り停止リンク／管理画面のセッション）。
 */
function derive(secret: string, purpose: string): Buffer {
  return createHmac("sha256", secret).update(`oshisen-messages:${purpose}`).digest();
}

function safeEqual(a: string, b: string): boolean {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  return left.length === right.length && timingSafeEqual(left, right);
}

/** 連投制限用。IPアドレスはそのまま保存せず、ソルト付きのハッシュだけを持つ。 */
export function clientHash(secret: string, ip: string): string {
  return createHmac("sha256", derive(secret, "client-hash"))
    .update(ip)
    .digest("hex")
    .slice(0, 40);
}

/** 送信者のメールアドレスは暗号化して保存する（AES-256-GCM）。 */
export function encryptText(secret: string, plain: string): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", derive(secret, "sender-email"), iv);
  const body = Buffer.concat([cipher.update(plain, "utf8"), cipher.final()]);
  return ["v1", iv, body, cipher.getAuthTag()]
    .map((part) => (typeof part === "string" ? part : part.toString("base64url")))
    .join(".");
}

export function decryptText(secret: string, stored: string): string | null {
  try {
    const [version, iv, body, tag] = stored.split(".");
    if (version !== "v1" || !iv || !body || !tag) return null;
    const decipher = createDecipheriv(
      "aes-256-gcm",
      derive(secret, "sender-email"),
      Buffer.from(iv, "base64url"),
    );
    decipher.setAuthTag(Buffer.from(tag, "base64url"));
    return Buffer.concat([
      decipher.update(Buffer.from(body, "base64url")),
      decipher.final(),
    ]).toString("utf8");
  } catch {
    return null;
  }
}

/** 配信メール末尾の「受け取りを止める」リンク用。候補者IDごとに決まる。 */
export function stopToken(secret: string, candidateId: string): string {
  return createHmac("sha256", derive(secret, "stop-link"))
    .update(candidateId)
    .digest("base64url");
}

export function verifyStopToken(
  secret: string,
  candidateId: string,
  token: string,
): boolean {
  return safeEqual(stopToken(secret, candidateId), token);
}

/* ------------------------------------------------------------------ */
/* 管理画面（成人の責任者だけが入る。パスワード＋ワンタイムコードの2段階）   */
/* ------------------------------------------------------------------ */

export function hashPassword(password: string, salt = randomBytes(16)): string {
  const hash = scryptSync(password, salt, 32);
  // 区切りに「$」を使わない（.env やシェルで変数として展開され、値が壊れるため）。
  return `scrypt:${salt.toString("base64url")}:${hash.toString("base64url")}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const [scheme, salt, hash] = stored.split(":");
  if (scheme !== "scrypt" || !salt || !hash) return false;
  try {
    const expected = Buffer.from(hash, "base64url");
    const actual = scryptSync(password, Buffer.from(salt, "base64url"), expected.length);
    return timingSafeEqual(actual, expected);
  } catch {
    return false;
  }
}

const base32Alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";

export function base32Encode(bytes: Uint8Array): string {
  let bits = "";
  for (const byte of bytes) bits += byte.toString(2).padStart(8, "0");
  let output = "";
  for (let index = 0; index < bits.length; index += 5)
    output += base32Alphabet[parseInt(bits.slice(index, index + 5).padEnd(5, "0"), 2)];
  return output;
}

export function base32Decode(value: string): Buffer {
  let bits = "";
  for (const char of value.toUpperCase().replace(/[\s=-]/g, "")) {
    const index = base32Alphabet.indexOf(char);
    if (index < 0) throw new Error("invalid base32");
    bits += index.toString(2).padStart(5, "0");
  }
  const bytes: number[] = [];
  for (let index = 0; index + 8 <= bits.length; index += 8)
    bytes.push(parseInt(bits.slice(index, index + 8), 2));
  return Buffer.from(bytes);
}

/** RFC 6238（SHA-1・6桁・30秒）。認証アプリ（Google Authenticator など）と同じ計算。 */
export function totpCode(secretBase32: string, at: Date, stepOffset = 0): string {
  const counter = Math.floor(at.getTime() / 30000) + stepOffset;
  const message = Buffer.alloc(8);
  message.writeBigUInt64BE(BigInt(counter));
  const digest = createHmac("sha1", base32Decode(secretBase32)).update(message).digest();
  const offset = digest[digest.length - 1] & 0x0f;
  const binary = digest.readUInt32BE(offset) & 0x7fffffff;
  return String(binary % 1_000_000).padStart(6, "0");
}

/** 端末の時計のずれを見込んで、前後30秒のコードも通す。 */
export function verifyTotp(secretBase32: string, code: string, at: Date): boolean {
  const cleaned = code.replace(/\s/g, "");
  if (!/^\d{6}$/.test(cleaned)) return false;
  try {
    return [-1, 0, 1].some((offset) =>
      safeEqual(totpCode(secretBase32, at, offset), cleaned),
    );
  } catch {
    return false;
  }
}

export function newTotpSecret(): string {
  return base32Encode(randomBytes(20));
}

export interface AdminSession {
  readonly adminId: string;
  /** 期限（ミリ秒）。 */
  readonly expiresAt: number;
}

export const ADMIN_SESSION_HOURS = 8;

export function signSession(secret: string, session: AdminSession): string {
  const payload = Buffer.from(JSON.stringify(session)).toString("base64url");
  const signature = createHmac("sha256", derive(secret, "admin-session"))
    .update(payload)
    .digest("base64url");
  return `${payload}.${signature}`;
}

export function verifySession(
  secret: string,
  token: string | undefined,
  now: Date,
): AdminSession | null {
  if (!token) return null;
  const [payload, signature] = token.split(".");
  if (!payload || !signature) return null;
  const expected = createHmac("sha256", derive(secret, "admin-session"))
    .update(payload)
    .digest("base64url");
  if (!safeEqual(expected, signature)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as unknown;
    if (!parsed || typeof parsed !== "object") return null;
    const { adminId, expiresAt } = parsed as Record<string, unknown>;
    if (typeof adminId !== "string" || typeof expiresAt !== "number") return null;
    if (expiresAt <= now.getTime()) return null;
    return { adminId, expiresAt };
  } catch {
    return null;
  }
}
