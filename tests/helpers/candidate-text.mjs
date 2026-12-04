import {
  candidateBackgroundAnswers,
  candidatePolicyAnswers,
} from "../../lib/candidates2026.ts";

/**
 * 候補者本人が書いた文章（回答理由・背景回答）を、検査用の本文から取り除く。
 * 「一致度や点数（◯％）を画面に出さない」検査は、オシセン側の文言だけを対象にするため。
 * 本人の回答に「77％」のような数字が含まれていても、そのまま掲載してよい。
 */
const entities = {
  "&amp;": "&",
  "&lt;": "<",
  "&gt;": ">",
  "&quot;": '"',
  "&#x27;": "'",
  "&#39;": "'",
};

const excerpt = (text) =>
  Array.from(text.replace(/\s+/g, " ").trim()).slice(0, 80).join("");

const authored = [
  ...candidatePolicyAnswers.map((answer) => answer.reason),
  ...candidateBackgroundAnswers.map((answer) => answer.text),
]
  .filter((text) => text.trim().length > 0)
  .flatMap((text) => [text, excerpt(text)])
  .sort((a, b) => b.length - a.length);

export function withoutCandidateText(content) {
  let text = content.replace(
    /&(?:amp|lt|gt|quot|#x27|#39);/g,
    (entity) => entities[entity],
  );
  for (const piece of authored) text = text.split(piece).join(" ");
  return text;
}
