import {
  ElectionHub,
  electionHubMetadata,
} from "@/components/elections/election-hub";

export const metadata = electionHubMetadata("tsukuba");

export default function ElectionPage() {
  return <ElectionHub district="tsukuba" />;
}
