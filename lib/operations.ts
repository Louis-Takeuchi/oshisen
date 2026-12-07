/**
 * 運営体制の表示。書くのは「だれが何に責任を持つか」だけで、本人が確認した内容に限る
 * （氏名の掲載と役割の文言は、2026-12-07 に堀下さん本人が確認）。
 * 「成人の責任者がいるので法的に問題ない」という趣旨のことは、どのページにも書かない。
 */
export const responsibleAdult = {
  title: "運営責任者（成人）",
  name: "堀下恭平",
  duties: ["掲載内容の最終確認", "公開・停止の判断", "訂正・異議への対応"],
} as const;

export const responsibleAdultDuties = responsibleAdult.duties.join("、");

/** 全ページのフッターに出す一文。 */
export const operationsStatement =
  "オシセン！は高校生が中心となって企画・制作し、成人の運営責任者が公開・掲載の最終確認を行っています。";
