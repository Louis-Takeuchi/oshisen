/** Operator-provided facts only. This is NOT candidate or matching data. */
export const teamQuestions = [
  { id: "personality", label: "自分の性格を、ひと言で表すと？" },
  { id: "day-off", label: "休みが1日あったら？" },
  { id: "favorite", label: "最近、ハマっていることは？" },
  { id: "decision", label: "判断に迷ったとき、最後に信じるものは？" },
  { id: "failure", label: "これまでで一番大きかった失敗は？" },
  { id: "motivation", label: "オシセンをつくろうと思ったきっかけは？" },
  { id: "partner", label: "一緒につくる相手の、ここがいいなと思うところは？" },
] as const;

export type TeamQuestionId = (typeof teamQuestions)[number]["id"];
export type TeamMemberId = "oya" | "takeuchi";

export interface TeamMember {
  readonly id: TeamMemberId;
  /** Shown everywhere the member is named: full real name, no nickname. */
  readonly fullName: string;
  readonly role: "代表" | "共同代表";
  readonly headline: string;
  readonly responsibilities: readonly {
    readonly label: string;
    readonly description: string;
  }[];
  /** Background exactly as the member supplied it; shown in small print. */
  readonly career?: readonly string[];
  readonly photo: {
    readonly src: string;
    readonly width: number;
    readonly height: number;
    readonly position: string;
  };
  /** Publish only answers supplied/approved by this member; never infer them. */
  readonly answers: Readonly<Partial<Record<TeamQuestionId, string>>>;
}

export const teamMembers: readonly TeamMember[] = [
  {
    id: "oya",
    fullName: "大屋諒",
    role: "代表",
    headline: "企画から、取材の現場へ。",
    responsibilities: [
      { label: "企画", description: "コンテンツや取材の企画づくり" },
      { label: "取材", description: "候補者への取材・インタビュー" },
      { label: "営業", description: "プロジェクトの提案・対外折衝" },
    ],
    career: ["S高等学校 2年", "茨城frogs 7期生（テーマ：20代の投票率向上）"],
    photo: {
      src: "/team/oya.jpg",
      width: 815,
      height: 930,
      position: "50% 28%",
    },
    answers: {
      personality: "クレイジーネゴシエーター",
      "day-off": "政策提言立案",
      favorite: "サッカー観戦、ランニング",
    },
  },
  {
    id: "takeuchi",
    fullName: "竹内琉瑛",
    role: "共同代表",
    headline: "アイデアを、使えるかたちに。",
    responsibilities: [
      { label: "開発", description: "サイトの機能づくり・実装" },
      { label: "デザイン", description: "見た目と使いやすさの設計" },
      { label: "研究", description: "体験の検証・研究設計" },
    ],
    career: [
      "安心マップ 代表",
      "茨城県立土浦第一高等学校",
      "書籍『放課後の哲学』（あっぷる出版社）執筆者の一人",
      "TOKYO STARTUP GATEWAY 2026 W受賞",
      "慶應医学部主催健康医療ベンチャー大賞 学生ビジネスチャレンジ部門 第三位",
      "日本科学協会サイエンスメンタープログラム採択",
    ],
    photo: {
      src: "/team/takeuchi.jpg",
      width: 814,
      height: 1440,
      position: "50% 32%",
    },
    answers: {
      personality: "見習い科学哲学者",
      "day-off": "本と論文を読む",
      favorite: "認知科学、AI開発、日本古代史探究",
      decision: "自分の感覚。違和感を感じたらそこには間違いが存在している。",
      failure:
        "AIの可能性を信じ切って基礎を捨てて研究に半年間取り組んでしまったこと",
      motivation:
        "市民の適切な病院選びを支援するサービス「安心マップ」を開発してきたノウハウを活かせると感じた。どちらも、情報を公正に届けることで市民の意思決定を支え、社会を良くするという共通の仕組みを持っている。",
      partner:
        "対大人の圧倒的なネゴシエーションのスキル。彼でなければオシセンは成立しなかっただろう。",
    },
  },
];

export function getTeamAnswer(
  member: TeamMember,
  questionId: TeamQuestionId,
): string | null {
  return member.answers[questionId]?.trim() || null;
}
