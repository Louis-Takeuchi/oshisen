import { pageMetadata } from "@/lib/seo";
import { CandidateComparison } from "@/components/candidates/candidate-comparison";

export const metadata = pageMetadata("/compare", {
  title: "2人の政策回答を比較する",
  description:
    "候補者2人の政策回答とその理由を一問ずつ見比べる画面です。同じ選挙区の候補者を、立候補届出順の一覧から選べます。",
  index: false,
});

export default function Page() {
  return <CandidateComparison />;
}
