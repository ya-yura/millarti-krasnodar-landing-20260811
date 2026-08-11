import { cp, mkdir, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { resolve } from "node:path";

const root = resolve(import.meta.dirname, "..");
const output = resolve(root, "dist");
const entries = ["index.html", "styles.css", "script.js", ".nojekyll", "assets/images"];

await rm(output, { recursive: true, force: true });
await mkdir(output, { recursive: true });

for (const entry of entries) {
  await cp(resolve(root, entry), resolve(output, entry), { recursive: true });
}

await mkdir(resolve(output, "assets/fonts"), { recursive: true });
const fontFiles = (await readdir(resolve(root, "assets/fonts"))).filter((file) => file.endsWith(".woff2"));
for (const font of fontFiles) {
  await cp(resolve(root, "assets/fonts", font), resolve(output, "assets/fonts", font));
}

const cssPath = resolve(output, "styles.css");
const css = await readFile(cssPath, "utf8");
const minifiedCss = css
  .replace(/\s+/g, " ")
  .replace(/\s*([{}:;,>])\s*/g, "$1")
  .trim();
await writeFile(cssPath, minifiedCss);

console.log(`Production build created: ${output}`);
