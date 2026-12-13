import {
  RegionPage,
  regionPageMetadata,
} from "@/components/elections/region-page";

export const metadata = regionPageMetadata("tsuchiura");

export default function Page() {
  return <RegionPage region="tsuchiura" />;
}
