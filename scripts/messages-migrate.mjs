// メッセージ機能のテーブルを作る（db/messages.sql を流す）。何度実行しても同じ結果になる。
// 使い方：MESSAGE_DATABASE_URL="postgres://..." npm run messages:migrate
import { readFile } from "node:fs/promises";
import postgres from "postgres";

const url =
  process.env.MESSAGE_DATABASE_URL ||
  process.env.POSTGRES_URL_NON_POOLING ||
  process.env.POSTGRES_URL ||
  process.env.DATABASE_URL;
if (!url) {
  console.error(
    "接続文字列がありません。MESSAGE_DATABASE_URL（または POSTGRES_URL / DATABASE_URL）を指定してください。",
  );
  process.exit(1);
}

const sql = postgres(url, { max: 1, onnotice: () => {} });
try {
  const ddl = await readFile(new URL("../db/messages.sql", import.meta.url), "utf8");
  await sql.unsafe(ddl);
  const tables = await sql`
    select table_name from information_schema.tables
    where table_schema = 'oshisen_private' order by table_name`;
  console.log(
    `messages:migrate 完了。oshisen_private のテーブル：${tables.map((row) => row.table_name).join(", ")}`,
  );
} finally {
  await sql.end();
}
