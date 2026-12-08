import type { Metadata } from "next";
import { notFound } from "next/navigation";
import {
  getCandidate2026,
  isDemoData,
  type Candidate2026,
} from "@/lib/candidates2026";
import { districtLabels, electionHubPaths } from "@/lib/election2026";
import { CandidateDetail } from "@/components/candidates/candidate-detail";
import { prefectureHubCrumb } from "@/components/elections/election-hub";
import { Breadcrumbs } from "@/components/site/breadcrumbs";
import {
  filedRecordFor,
  hasSeparateReading,
  nameWithReading,
} from "@/lib/public-records";
import { pageMetadata, publicSiteOrigin, serializeJsonLd } from "@/lib/seo";

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const candidate = getCandidate2026(id);
  if (!candidate) notFound();
  const district = districtLabels[candidate.district];
  // 全候補者で同じ文面。読みと、確認できた別表記があれば同じ位置に添える。
  const displayName = nameWithReading(candidate.name, candidate.nameKana);
  const altNames = filedRecordFor(candidate)?.altNames ?? [];
  const altNote = altNames.length
    ? `ほかの表記：${altNames.join("、")}。`
    : "";
  return pageMetadata(`/candidates/${candidate.id}`, {
    title: `${displayName}｜${district}・2026年茨城県議選`,
    description: isDemoData
      ? "機能紹介のための架空データ（デモ表示）です。実在の候補者ではありません。実際の候補者情報は、立候補届出の確認後に掲載します。"
      : `2026年茨城県議会議員選挙・${district}の候補者、${displayName}さんのページです。${altNote}政策の質問への本人回答とインタビュー動画の掲載状況、県選挙管理委員会の候補者一覧・選挙公報へのリンクをまとめています。`,
    // 架空データのデモ表示中は検索に載せず、候補者用シェア画像も使わない。
    index: !isDemoData,
    ...(isDemoData ? {} : { image: `/share/candidate-${candidate.id}.png?v=1` }),
  });
}

/** 候補者ページの構造化データ。全員同じ項目で、ページに見えている情報だけを入れる。 */
function profileStructuredData(candidate: Candidate2026) {
  const origin = publicSiteOrigin();
  const alternateNames = [
    ...(hasSeparateReading(candidate.name, candidate.nameKana)
      ? [candidate.nameKana.trim()]
      : []),
    ...(filedRecordFor(candidate)?.altNames ?? []),
  ];
  const sameAs = Object.values(candidate.urls).filter(
    (url): url is string => Boolean(url),
  );
  return {
    "@context": "https://schema.org",
    "@type": "ProfilePage",
    url: new URL(`/candidates/${candidate.id}`, origin).href,
    mainEntity: {
      "@type": "Person",
      name: candidate.name,
      ...(alternateNames.length ? { alternateName: alternateNames } : {}),
      ...(candidate.photoFilename
        ? {
            image: new URL(`/candidates/${candidate.photoFilename}`, origin)
              .href,
          }
        : {}),
      ...(sameAs.length ? { sameAs } : {}),
    },
  };
}

export default async function Page({ params }: Props) {
  const { id } = await params;
  const candidate = getCandidate2026(id);
  if (!candidate) notFound();
  const district = districtLabels[candidate.district];
  return (
    <>
      {!isDemoData && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: serializeJsonLd(profileStructuredData(candidate)),
          }}
        />
      )}
      <CandidateDetail
        candidate={candidate}
        breadcrumbs={
          <Breadcrumbs
            items={[
              { label: "オシセン", href: "/" },
              prefectureHubCrumb,
              {
                label: district,
                href: electionHubPaths[candidate.district],
              },
              { label: candidate.name, href: `/candidates/${candidate.id}` },
            ]}
          />
        }
      />
    </>
  );
}
