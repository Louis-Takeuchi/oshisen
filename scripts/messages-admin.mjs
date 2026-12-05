// 管理画面に入る成人の責任者を1人ぶん作り、環境変数 MESSAGE_ADMINS に入れる値を表示する。
// 使い方：npm run messages:admin -- <ID（半角英数）> <確認者として記録する名前>
// 例    ：npm run messages:admin -- horishita 堀下
// パスワードは画面に表示されない形で入力する。表示された値は秘密として扱い、コミットしない。
import { randomBytes } from "node:crypto";
import { createInterface } from "node:readline/promises";
import { Writable } from "node:stream";
import { hashPassword, newTotpSecret } from "../lib/messages/crypto.ts";

const [id, name] = process.argv.slice(2);
if (!id || !name || !/^[a-z0-9_-]{2,32}$/.test(id)) {
  console.error(
    "使い方：npm run messages:admin -- <ID（半角の英小文字・数字・-_、2〜32字）> <名前>",
  );
  process.exit(1);
}

let muted = false;
const output = new Writable({
  write(chunk, _encoding, callback) {
    if (!muted) process.stdout.write(chunk);
    callback();
  },
});
const prompt = createInterface({ input: process.stdin, output, terminal: true });
async function hidden(question) {
  process.stdout.write(question);
  muted = true;
  const answer = await prompt.question("");
  muted = false;
  process.stdout.write("\n");
  return answer;
}

const password = await hidden("パスワード（12文字以上）：");
const again = await hidden("もう一度：");
prompt.close();
if (password.length < 12 || password !== again) {
  console.error("パスワードが12文字未満か、2回の入力が一致しません。");
  process.exit(1);
}

const totpSecret = newTotpSecret();
const entry = { id, name, passwordHash: hashPassword(password), totpSecret };
const otpauth = `otpauth://totp/${encodeURIComponent(`オシセン メッセージ確認:${id}`)}?secret=${totpSecret}&issuer=${encodeURIComponent("オシセン")}`;

console.log(`
1) 認証アプリ（Google Authenticator など）に、次のキーを手入力で登録してください。
   アカウント名：オシセン メッセージ確認（${id}）
   キー：${totpSecret}
   （QRコードにする場合のURL：${otpauth}）

2) 環境変数 MESSAGE_ADMINS は JSON の配列です。次の1件を配列に入れてください。
   1人だけなら：
   MESSAGE_ADMINS='${JSON.stringify([entry])}'
   すでに登録がある場合は、配列の中に次を足します：
   ${JSON.stringify(entry)}

3) MESSAGE_SECRET がまだなら、次の値を使えます（1回決めたら変えない）：
   MESSAGE_SECRET=${randomBytes(32).toString("base64url")}
`);
