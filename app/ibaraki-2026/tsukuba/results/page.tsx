import {
  ElectionResults,
  electionResultsMetadata,
} from "@/components/elections/election-results";

export const metadata = electionResultsMetadata("tsukuba");

export default function ElectionResultsPage() {
  return <ElectionResults district="tsukuba" />;
}
