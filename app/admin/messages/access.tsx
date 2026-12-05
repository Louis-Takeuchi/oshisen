import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import {
  adminRuntime,
  currentAdmin,
  type AdminAccess,
} from "../../../lib/messages/admin-auth";
import styles from "./admin.module.css";

/** ログイン済みの成人の責任者だけを通す。管理者が未登録の環境では、画面そのものを出さない。 */
export async function requireAdmin(): Promise<AdminAccess> {
  const access = await currentAdmin();
  if (access) return access;
  if (!(await adminRuntime())) notFound();
  redirect("/admin/messages/login");
}

export const adminMetadata = {
  title: "メッセージの確認（運営用）",
  robots: { index: false, follow: false },
};

export function AdminHeader({
  access,
  current,
}: {
  access: AdminAccess;
  current: "messages" | "recipients" | "delivery" | "log";
}) {
  const tab = (key: typeof current, href: string, label: string) => (
    <Link href={href} aria-current={current === key ? "page" : undefined}>
      {label}
    </Link>
  );
  return (
    <header className={styles.header}>
      <p className={styles.kicker}>運営用・成人の責任者のみ</p>
      <h1>メッセージの確認</h1>
      <nav className={styles.tabs} aria-label="管理画面">
        {tab("messages", "/admin/messages", "メッセージ")}
        {tab("recipients", "/admin/messages/recipients", "候補者の受信設定")}
        {tab("delivery", "/admin/messages/delivery", "一括送信")}
        {tab("log", "/admin/messages/log", "件数と記録")}
      </nav>
      <form
        method="post"
        action="/api/admin/messages/logout"
        className={styles.logout}
      >
        <span>{access.admin.name} さん</span>
        <button type="submit">ログアウト</button>
      </form>
    </header>
  );
}
