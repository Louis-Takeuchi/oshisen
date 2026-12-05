import { notFound, redirect } from "next/navigation";
import { adminRuntime, currentAdmin } from "@/lib/messages/admin-auth";
import { adminMetadata } from "@/app/admin/messages/access";
import styles from "@/app/admin/messages/admin.module.css";

export const metadata = adminMetadata;

const errors: Record<string, string> = {
  invalid: "ID・パスワード・確認コードのどれかが違います。",
  locked:
    "まちがいが続いたため、しばらくログインできません。15分ほど待ってからやり直してください。",
};

export default async function AdminLoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string | string[] }>;
}) {
  if (!(await adminRuntime())) notFound();
  if (await currentAdmin()) redirect("/admin/messages");
  const { error } = await searchParams;
  const message = typeof error === "string" ? errors[error] : undefined;
  return (
    <main id="main" className={`container ${styles.page}`}>
      <p className={styles.kicker}>運営用・成人の責任者のみ</p>
      <h1>メッセージの確認：ログイン</h1>
      {message && (
        <p className={styles.alert} role="alert">
          {message}
        </p>
      )}
      <form
        method="post"
        action="/api/admin/messages/login"
        className={`${styles.card} ${styles.fields}`}
      >
        <label>
          ID
          <input type="text" name="id" autoComplete="username" required />
        </label>
        <label>
          パスワード
          <input
            type="password"
            name="password"
            autoComplete="current-password"
            required
          />
        </label>
        <label>
          確認コード（認証アプリの6桁）
          <input
            type="text"
            name="code"
            inputMode="numeric"
            autoComplete="one-time-code"
            pattern="[0-9 ]{6,7}"
            required
          />
        </label>
        <button type="submit" className={styles.submit}>
          ログイン
        </button>
      </form>
    </main>
  );
}
