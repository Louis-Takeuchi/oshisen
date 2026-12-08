import { pageMetadata } from "@/lib/seo";
import { ALL_ANSWERS_PATH, parseAllAnswersDistrict } from "@/lib/all-answers";
import { AllAnswers } from "@/components/questions/all-answers";

export const metadata = pageMetadata(ALL_ANSWERS_PATH, {
  title: "候補者全員の回答を見くらべる（政策回答 比較表）",
  description:
    "同じ質問に、候補者それぞれが7段階のどこで答えたかを、1本の目盛りに名前で並べた画面です。選挙区ごとに、立候補届出順で全員を載せています。",
  index: false,
});

type Props = {
  searchParams: Promise<{ district?: string | string[] }>;
};

/**
 * ?district= で選挙区を受け取る（共有されたリンクを同じ選挙区で開くため）。
 * 指定がなければ、利用者が質問で選んだ選挙区（未選択ならつくば市）を表示する。
 */
export default async function Page({ searchParams }: Props) {
  const { district } = await searchParams;
  return <AllAnswers urlDistrict={parseAllAnswersDistrict(district)} />;
}
