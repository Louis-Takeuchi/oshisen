/**
 * 候補者の顔写真を掲載用に取り込む（仕様 v1.1 3-3）。
 *
 * 使い方（届出順が確定して本ID＝candidate_id が決まってから）：
 *   npm run photo:import -- <元の写真ファイル> <candidate_id>
 *   例） npm run photo:import -- ~/Downloads/photo.jpg tsukuba-01
 *
 * - 共有Driveの「議員顔写真」の原本は移動・改名しない。手元にコピーしたものを渡す。
 * - 出力は public/candidates/<candidate_id>.jpg（正方形 800px・JPEG）。
 *   大きな原本（10MB超など）もここで縮小される。Exif などのメタデータは残さない。
 * - 色や顔の加工はしない。正方形に切り出すだけ（既定は上寄せ＝顔が切れにくい位置）。
 *   切り出し位置を変えるときは --position center（中央）を付ける。
 * - 出力したファイル名を、入力シート candidates タブの photo_filename に登録する。
 */
import { mkdir, stat } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SIZE = 800;

function fail(message) {
  console.error(`import-candidate-photo: ${message}`);
  process.exit(1);
}

const args = process.argv.slice(2);
const option = (name) => {
  const index = args.indexOf(name);
  if (index < 0) return undefined;
  const [, value] = args.splice(index, 2);
  return value;
};
const position = option("--position") ?? "top";
const outDir = option("--out-dir") ?? path.join(root, "public", "candidates");
const [source, candidateId] = args;

if (!source || !candidateId)
  fail("使い方： npm run photo:import -- <元の写真ファイル> <candidate_id>");
if (!/^(?:tsukuba|tsuchiura)-\d{2}$/.test(candidateId))
  fail(
    `candidate_id が本ID（例 tsukuba-01）ではありません: ${candidateId}。届出順の確定後に取り込んでください。`,
  );
if (!["top", "center"].includes(position))
  fail(`--position は top か center です: ${position}`);

const input = await stat(source).catch(() => null);
if (!input?.isFile()) fail(`写真ファイルが見つかりません: ${source}`);

await mkdir(outDir, { recursive: true });
const filename = `${candidateId}.jpg`;
const destination = path.join(outDir, filename);
const info = await sharp(source)
  .rotate() // Exif の向きを画素に反映してから、メタデータを落とす。
  .resize(SIZE, SIZE, { fit: "cover", position })
  .jpeg({ quality: 86, mozjpeg: true })
  .toFile(destination);

console.log(
  `import-candidate-photo: ${path.relative(root, destination)} を書き出しました（${info.width}×${info.height}px、${Math.round(info.size / 1024)}KB、元は${Math.round(input.size / 1024)}KB）。`,
);
console.log(
  `  → 入力シート candidates タブの photo_filename に「${filename}」を登録してください。`,
);
