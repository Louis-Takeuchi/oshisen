import {
  ElectionRecord,
  electionRecordMetadata,
} from "@/components/elections/election-record";

export const metadata = electionRecordMetadata;

export default function ElectionRecordPage() {
  return <ElectionRecord />;
}
