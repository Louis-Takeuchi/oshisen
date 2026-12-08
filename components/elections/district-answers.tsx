import { Breadcrumbs } from "@/components/site/breadcrumbs";
import { AllAnswers } from "@/components/questions/all-answers";
import {
  districtLabels,
  districtNames,
  electionHubPaths,
  type District,
} from "@/lib/election2026";
import { candidatesInDistrict, isDemoData } from "@/lib/candidates2026";
import { districtAnswersPaths } from "@/lib/election-facts";
import { pageMetadata } from "@/lib/seo";
import { prefectureHubCrumb } from "./election-hub";

/**
 * 選挙区ごとの回答比較表のtitle・description。2つの選挙区で同じ文面。
 * /answers（?district= で切り替える操作画面・noindex）と中身は同じで、
 * こちらは選挙区ごとの固定URLとして検索に載せる。
 */
export function districtAnswersMetadata(district: District) {
  const label = districtLabels[district];
  const count = isDemoData ? 0 : candidatesInDistrict(district).length;
  return pageMetadata(districtAnswersPaths[district], {
    title: `${label} 候補者の政策回答 比較表｜茨城県議選2026`,
    description: `2026年茨城県議会議員選挙・${label}の候補者${count > 0 ? `${count}人` : ""}が、同じ8問（共通6問＋${districtNames[district]}の2問）に7段階のどこで答えたかを、1本の目盛りに並べた比較表です。立候補届出順で全員を載せ、回答の理由も読めます。点数や順位は出しません。`,
    // 架空データのデモ表示中は検索に載せない。
    index: !isDemoData,
  });
}

export function DistrictAnswers({ district }: { district: District }) {
  const label = districtLabels[district];
  return (
    <AllAnswers
      urlDistrict={district}
      districtPage
      breadcrumbs={
        <Breadcrumbs
          items={[
            { label: "オシセン", href: "/" },
            prefectureHubCrumb,
            { label, href: electionHubPaths[district] },
            { label: "回答 比較表", href: districtAnswersPaths[district] },
          ]}
        />
      }
    />
  );
}
