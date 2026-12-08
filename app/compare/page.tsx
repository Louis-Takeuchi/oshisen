import { pageMetadata } from "@/lib/seo";
import { parseComparisonParams } from "@/lib/comparison";
import { CandidateComparison } from "@/components/candidates/candidate-comparison";

export const metadata = pageMetadata("/compare", {
  title: "2人の政策回答を比較する",
  description:
    "候補者2人の政策回答とその理由を一問ずつ見比べる画面です。同じ選挙区の候補者を、立候補届出順の一覧から選べます。",
  index: false,
});

type Props = {
  searchParams: Promise<{
    a?: string | string[];
    b?: string | string[];
    order?: string | string[];
  }>;
};

/**
 * ?a=・?b= で選んだ2人、?order=diff で質問の並びを受け取る（共有されたリンクを同じ画面で開くため）。
 * 候補者ページからは ?a= だけが付く。もう1人は利用者が選ぶ。
 */
export default async function Page({ searchParams }: Props) {
  const selection = parseComparisonParams(await searchParams);
  return (
    <CandidateComparison
      // URLが変わったら（別の候補者ページから来たときなど）選択をその内容に合わせ直す。
      key={`${selection.firstId}|${selection.secondId}|${selection.order}`}
      initial={selection}
    />
  );
}
