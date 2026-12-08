import {
  DistrictAnswers,
  districtAnswersMetadata,
} from "@/components/elections/district-answers";

export const metadata = districtAnswersMetadata("tsuchiura");

export default function DistrictAnswersPage() {
  return <DistrictAnswers district="tsuchiura" />;
}
