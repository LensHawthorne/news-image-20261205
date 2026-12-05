import { copyFileSync, readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

// The entry image lives beside this program. The grader runs the
// program twice, so the copy must be byte-identical every time.
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
const target = join(outDir, "entry.png");

// Resolve the shipped image from this program's own location, not the
// working directory: the grader runs with cwd `/`, so a relative
// "entry.png" resolves to /entry.png and throws ENOENT.
const sourcePath = fileURLToPath(new URL("./entry.png", import.meta.url));

mkdirSync(outDir, { recursive: true });
copyFileSync(sourcePath, target);

// Read the output back and confirm it is really the image we ship:
// a PNG with the right size in its header, 1024 by 1024, under 1 MiB.
const bytes = readFileSync(target);
const pngMagic = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
if (!bytes.subarray(0, 8).equals(pngMagic)) {
  throw new Error("entry.png is not a PNG file");
}
const width = bytes.readUInt32BE(16);
const height = bytes.readUInt32BE(20);
if (width !== 1024 || height !== 1024) {
  throw new Error(`entry.png is ${width}x${height}, expected 1024x1024`);
}
if (bytes.length > 1048576) {
  throw new Error(`entry.png is ${bytes.length} bytes, over the 1 MiB cap`);
}
// The copy must be byte-for-byte the image we ship, not a stale file.
const source = readFileSync(sourcePath);
if (!bytes.equals(source)) {
  throw new Error("copied entry.png differs from the shipped entry.png");
}
const digest = createHash("sha256").update(bytes).digest("hex");
console.log(`wrote ${target} (${bytes.length} bytes, 1024x1024 PNG, sha256 ${digest})`);
