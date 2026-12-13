import {
  RegionPage,
  regionPageMetadata,
} from "@/components/elections/region-page";

export const metadata = regionPageMetadata("tsukuba");

export default function Page() {
  return <RegionPage region="tsukuba" />;
}
