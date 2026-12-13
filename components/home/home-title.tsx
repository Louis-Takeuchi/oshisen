import type { CSSProperties } from "react";
import { isArchive } from "@/lib/site-phase";
import styles from "./home-title.module.css";

function Letters({ text, start = 0 }: { text: string; start?: number }) {
  return Array.from(text).map((letter, index) => (
    <span
      className={styles.letter}
      style={{ "--letter": start + index } as CSSProperties}
      key={`${index}-${letter}`}
    >
      {letter}
    </span>
  ));
}

/**
 * トップのヒーロー（告示後版・仕様 v1.1 3-1）。
 * スマホの最初の画面に入口の2択が入るよう、見出しとステータスだけに縮めている。
 * 大きなロゴ画像ときくまるは外し、ロゴはヘッダー、きくまるは入口の見出し横に置く。
 */
export function HomeTitle() {
  return (
    <section className={styles.titleScreen} aria-labelledby="home-title">
      <div className={styles.scenery} aria-hidden="true">
        <span className={styles.yellowBlob} />
        <span className={styles.blueBlob} />
      </div>

      <div className={styles.center}>
        <h1 id="home-title" className={styles.headline}>
          <span className="sr-only">政治家の気にピ、つくってみない？</span>
          <span className={styles.line} aria-hidden="true">
            <Letters text="政治家の" />
            <span className={styles.highlight}>
              <Letters text="気にピ" start={4} />
            </span>
            <Letters text="、" start={7} />
          </span>
          <span className={styles.line} aria-hidden="true">
            <Letters text="つくってみない？" start={8} />
          </span>
        </h1>

        <p className={styles.tagline}>
          高校生にもわかる選挙の入口。つくば市・土浦市から、政策への考え方と本人の経験を知る。
        </p>

        <p className={styles.status}>
          <strong>2026 茨城県議選</strong>
          <span>{isArchive ? "12月13日 投票終了" : "投票日 12月13日（日）"}</span>
        </p>
      </div>
    </section>
  );
}
