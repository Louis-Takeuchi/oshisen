import Image from "next/image";
import type { Candidate2026 } from "../lib/candidates2026.ts";
import styles from "./candidates2026.module.css";

/**
 * 全員同じサイズの正方形（round を付けた一覧では同じサイズの円）。
 * 写真がない候補者も同じ枠で表示し、行は落とさない。
 */
export function CandidatePhoto({
  candidate,
  size = 120,
  round = false,
}: {
  candidate: Candidate2026;
  size?: number;
  round?: boolean;
}) {
  const shape = round ? styles.photoRound : "";
  if (!candidate.photoFilename)
    return (
      <span
        className={`${styles.photoPlaceholder} ${shape}`}
        style={{ width: size, height: size }}
        role="img"
        aria-label={`${candidate.name}：写真なし`}
      >
        {/* 小さい枠では文字が入らないため、枠だけを出す。 */}
        {size >= 80 && "写真なし"}
      </span>
    );
  return (
    <Image
      src={`/candidates/${candidate.photoFilename}`}
      alt={`${candidate.name}の写真`}
      width={size}
      height={size}
      className={`${styles.photo} ${shape}`}
      unoptimized
    />
  );
}
