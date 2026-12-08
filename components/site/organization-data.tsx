import { contactEmail, officialSocialLinks } from "@/lib/site-contact";
import { publicSiteOrigin, serializeJsonLd, siteDescription } from "@/lib/seo";

function organizationId(origin: URL): string {
  return new URL("/#organization", origin).href;
}

/** 運営主体の構造化データ。全ページ共通で、ルートのレイアウトから1回だけ出す。 */
export function OrganizationData() {
  const origin = publicSiteOrigin();
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{
        __html: serializeJsonLd({
          "@context": "https://schema.org",
          "@type": "Organization",
          "@id": organizationId(origin),
          name: "オシセン",
          alternateName: "オシセン！",
          url: new URL("/", origin).href,
          logo: new URL("/icon-512.png?v=logo-2", origin).href,
          description: siteDescription,
          email: contactEmail,
          sameAs: officialSocialLinks.map((link) => link.href),
        }),
      }}
    />
  );
}

/** サイトそのものの構造化データ。トップページだけに出す。 */
export function WebSiteData() {
  const origin = publicSiteOrigin();
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{
        __html: serializeJsonLd({
          "@context": "https://schema.org",
          "@type": "WebSite",
          "@id": new URL("/#website", origin).href,
          name: "オシセン",
          alternateName: "オシセン！",
          url: new URL("/", origin).href,
          inLanguage: "ja",
          publisher: { "@id": organizationId(origin) },
        }),
      }}
    />
  );
}
