export interface NewsItem {
  readonly id: string;
  readonly date: string;
  readonly category: string;
  readonly title: string;
  /** 段落は空行（\n\n）で区切ります。「> 」で始まる段落は引用として表示します。 */
  readonly body: string;
  readonly author?: string;
  readonly image?: {
    readonly src: string;
    readonly alt: string;
    readonly width: number;
    readonly height: number;
    readonly caption: string;
  };
  readonly link?: {
    readonly href: string;
    readonly label: string;
  };
  /** 同じ記事の配信先など、メインのリンクに添えるリンク */
  readonly extraLinks?: readonly {
    readonly href: string;
    readonly label: string;
  }[];
}

// 公開するお知らせを日付の新しい順に追加します。
export const newsItems: readonly NewsItem[] = [
  {
    id: "media-mainichi-2026-12-12",
    date: "2026-12-12",
    category: "メディア掲載",
    title: "毎日新聞（茨城版）で、オシセンが紹介されました！",
    body: "2026年12月12日付の毎日新聞朝刊（茨城版）に、「「気にピ」見つけ投票を　高校生が取材 サイト開設　候補者の人柄や政策紹介」という記事が掲載されました。記事の冒頭を紹介します。\n\n> 県議選に出馬している候補者の人柄や政策を知ってもらおうと、県南地区に住む高校生2人がサイト「オシセン！」を開設した。11日午後5時現在、土浦、つくば市区の12人分を公開。開設から7日間で閲覧数は5500PV、SNS動画は累計約3万5000回再生を数える。2人は「投票の参考に」と話している。\n\n記事では、候補者との折衝や取材を大屋が、技術面を竹内が担当していることなども紹介していただきました。取材してくださった皆さま、ありがとうございました！\n\n記事は、毎日新聞朝刊2026年12月12日付、および、ニュースサイト・毎日JPに掲載されています（Yahoo!ニュースにも配信されています）。続きは、下のリンクから毎日JPでお読みください。\n\n投票日は明日、12月13日（日）です。候補者の回答や動画を、投票の参考にしてください。",
    image: {
      src: "/news/mainichi-photo-2026-12-12.webp",
      alt: "オシセンのサイトを表示したパソコンを持つ竹内（左）と、スマートフォンを持つ大屋（右）",
      width: 1536,
      height: 1152,
      caption: "取材時の写真（毎日新聞・鈴木美穂記者提供）",
    },
    link: {
      href: "https://mainichi.jp/articles/20261212/ddl/k08/010/034000c",
      label: "記事を読む（毎日新聞・毎日JP）",
    },
    extraLinks: [
      {
        href: "https://news.yahoo.co.jp/articles/d58398dc9552ae5837f99741703f888678325729",
        label: "Yahoo!ニュースで見る",
      },
    ],
  },
  {
    id: "media-yomiuri-2026-12-11",
    date: "2026-12-11",
    category: "メディア掲載",
    title: "読売新聞（茨城版）で、オシセンが紹介されました！",
    body: "2026年12月11日付の読売新聞の茨城のページに、「候補者 高校生が紹介　サイト開設「投票の参考に」」という記事が掲載されました。\n\n記事では、県議選の土浦市選挙区・つくば市選挙区の立候補者について、政策アンケートへの回答やインタビュー動画を掲載していること、候補者への取材とサイトづくりを分担して進めてきたことなどを紹介していただきました。代表の大屋は「来年の土浦市議選や市長選でもやりたい」、共同代表の竹内は「高校生の仲間を増やし、活動を広げたい」と話しています。取材してくださった皆さま、ありがとうございました！\n\n投票日は12月13日（日）です。候補者の回答や動画を、投票の参考にしてください。",
    image: {
      src: "/news/yomiuri-article-2026-12-11.webp",
      alt: "読売新聞の記事「候補者 高校生が紹介　サイト開設「投票の参考に」」の紙面。オシセンのサイトを表示したパソコンを手に持つ大屋と竹内の写真",
      width: 700,
      height: 1480,
      caption: "掲載された記事（出典：読売新聞 茨城版、2026年12月11日。読売新聞社の許可を得て掲載しています）",
    },
    link: {
      href: "/candidates",
      label: "候補者一覧を見る",
    },
  },
  {
    id: "media-lucky-fm-2026-12-07",
    date: "2026-12-07",
    category: "メディア掲載",
    title: "LuckyFM 茨城放送のニュースで、オシセンが紹介されました！",
    body: "2026年12月7日、LuckyFM 茨城放送のウェブサイトに「「推し」見つける感覚で地方選挙を身近に　高校生開発の選挙情報サイト「オシセン！」」という記事が掲載されました。\n\n記事では、つくば市選挙区・土浦市選挙区の候補者の政策への考え方と対談動画を立候補届出順に掲載していること、すべての候補者に同じ条件でお願いしていることなど、オシセンの取り組みを紹介していただきました。取材してくださった皆さま、ありがとうございました！",
    image: {
      src: "/news/lucky-fm-article-2026-12-07.webp",
      alt: "LuckyFM 茨城放送のニュース記事の画面。見出しと、オシセンのサイトを表示したスマートフォンを手に持つメンバー2人の写真",
      width: 1640,
      height: 1462,
      caption: "掲載された記事の画面（出典：LuckyFM 茨城放送、2026年12月7日）",
    },
    link: {
      href: "https://lucky-ibaraki.com/news_list/872217/",
      label: "記事を読む（LuckyFM 茨城放送）",
    },
  },
  {
    id: "candidates-published",
    date: "2026-12-04",
    category: "お知らせ",
    title: "候補者の回答と対談動画「オシセン！トーク」の掲載を始めました",
    body: "2026年茨城県議会議員選挙（つくば市選挙区・土浦市選挙区）が告示されました。立候補者の政策の質問への回答と、対談動画「オシセン！トーク」を、選挙区ごとの立候補届出順に掲載しています。回答や動画がない方も、同じ順でそのまま掲載しています。オシセンは、特定の候補者の推薦や「おすすめ」はしていません。投票日は12月13日（日）です。",
    link: {
      href: "/candidates",
      label: "候補者一覧を見る",
    },
  },
  {
    id: "oshisen-talk-recording",
    // 公開日は大屋さんの確定待ち（要件定義P0-5）。確定したらこの日付だけ差し替える。
    date: "2026-11-25",
    category: "お知らせ",
    title: "候補者インタビュー「オシセン！トーク」の収録を始めました",
    body: "2026年茨城県議会議員選挙（つくば市選挙区・土浦市選挙区）に向けて、候補者の皆さんへのインタビュー「オシセン！トーク」の収録を進めています。インタビュー動画と政策の質問への回答は、12月4日（告示日）以降、立候補届出順に公開します。公開のお知らせは、Instagram・X・YouTubeでもお届けします。",
    link: {
      href: "https://www.youtube.com/@%E3%82%AA%E3%82%B7%E3%82%BB%E3%83%B3%E5%85%AC%E5%BC%8F%E3%83%81%E3%83%A3%E3%83%B3%E3%83%8D%E3%83%AB",
      label: "YouTubeチャンネルを見る",
    },
  },
  {
    id: "bench-mark-pitch-2026",
    date: "2026-10-14",
    category: "イベント",
    title: "代表の大屋が「BENCH MARK PITCH」に登壇しました！",
    author: "共同代表 竹内琉瑛",
    body: "2026年10月14日（水）、つくば市のベーカリー＆カフェ「BENCH」で開催された、つくばスタートアップパーク主催の「BENCH MARK PITCH」に、オシセン代表の大屋諒が登壇しました。\n\nプレゼンテーションでは、「政治家との出会い方を、変える。」という思いとともに、オシセンの取り組みを紹介しました。ご参加いただいた皆さま、主催・運営の皆さま、ありがとうございました！",
    image: {
      src: "/news/bench-mark-pitch-2026-10-14.webp",
      alt: "BENCH MARK PITCHで、オシセンのロゴを映したスクリーンの横でプレゼンテーションをする代表の大屋諒",
      width: 1800,
      height: 1086,
      caption: "2026年10月14日、BENCHでのプレゼンテーションの様子",
    },
    link: {
      href: "https://tsukuba-stapa.jp/event/4210/",
      label: "イベント詳細（つくばスタートアップパーク）",
    },
  },
  {
    id: "neutrality-policy-published",
    date: "2026-10-10",
    category: "お知らせ",
    title: "中立性ポリシーを公開しました",
    body: "オシセンの情報掲載や取材・編集の方針をまとめた「中立性ポリシー」を公開しました。さまざまな立場を共通の基準で紹介し、皆さんが自分で考え、判断できる情報を届けることを大切にしています。私たちの運営方針を、ぜひご覧ください。",
    link: {
      href: "/neutrality",
      label: "中立性ポリシーを読む",
    },
  },
  {
    id: "site-open",
    date: "2026-09-14",
    category: "お知らせ",
    title: "オシセンのサイトを開設しました！",
    body: "政治や選挙をもっと身近に感じてもらえるよう、オシセンのウェブサイトを開設しました。政策への考え方や本人の経験から、政治家を知るきっかけをつくっていきます。候補者情報やインタビューの掲載に向けて、現在準備を進めています。これからの活動も、News欄でお知らせします！",
    link: {
      href: "/about",
      label: "オシセンについて",
    },
  },
];

export function formatNewsDate(date: string): string {
  return date.replaceAll("-", ".");
}
