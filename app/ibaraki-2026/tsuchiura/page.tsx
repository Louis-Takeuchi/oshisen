import {
  ElectionHub,
  electionHubMetadata,
} from "@/components/elections/election-hub";

export const metadata = electionHubMetadata("tsuchiura");

export default function ElectionPage() {
  return <ElectionHub district="tsuchiura" />;
}
