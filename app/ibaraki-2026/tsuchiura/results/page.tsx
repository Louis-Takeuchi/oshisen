import {
  ElectionResults,
  electionResultsMetadata,
} from "@/components/elections/election-results";

export const metadata = electionResultsMetadata("tsuchiura");

export default function ElectionResultsPage() {
  return <ElectionResults district="tsuchiura" />;
}
