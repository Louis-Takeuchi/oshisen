import {
  DistrictAnswers,
  districtAnswersMetadata,
} from "@/components/elections/district-answers";

export const metadata = districtAnswersMetadata("tsukuba");

export default function DistrictAnswersPage() {
  return <DistrictAnswers district="tsukuba" />;
}
