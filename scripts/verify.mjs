import { access, readFile } from "node:fs/promises";
import { resolve } from "node:path";

const root = resolve(import.meta.dirname, "..");
const html = await readFile(resolve(root, "index.html"), "utf8");
const css = await readFile(resolve(root, "styles.css"), "utf8");
const script = await readFile(resolve(root, "script.js"), "utf8");
const publicText = html.replace(/<[^>]+>/g, "").replace(/\s+/g, " ");
const errors = [];

const requiredContent = [
  "Мебель под ваше пространство. Начните с фото помещения",
  "5,0",
  "63 отзыва",
  "300 фотографий работ",
  "Какой результат вам ближе?",
  "Что можно прислать?",
  "Обсудить проект в WhatsApp",
  "+7 (962) 879-00-06",
  "+7 (928) 418-23-61",
  "Краснодар, улица КИМ, 166"
];

for (const content of requiredContent) {
  if (!publicText.includes(content)) errors.push(`Missing required content: ${content}`);
}

const localReferences = new Set();
for (const source of [html, css]) {
  for (const match of source.matchAll(/(?:src|href)=\"([^\"#]+)\"|url\(\"([^\"]+)\"\)/g)) {
    const reference = match[1] || match[2];
    if (!reference || /^(?:https?:|tel:|mailto:|data:)/.test(reference)) continue;
    localReferences.add(reference.split("?")[0]);
  }
}

for (const reference of localReferences) {
  try {
    await access(resolve(root, reference));
  } catch {
    errors.push(`Missing local asset: ${reference}`);
  }
}

if (!script.includes("encodeURIComponent(buildMessage")) {
  errors.push("WhatsApp message is not URL encoded");
}

if (!script.includes("https://wa.me/79628790006?text=")) {
  errors.push("Expected WhatsApp endpoint is missing");
}

if (!script.includes("Здравствуйте! Хочу обсудить проект мебели в Millarti")) {
  errors.push("Expected WhatsApp introduction is missing");
}

if (!html.includes('content="https://ya-yura.github.io/millarti-krasnodar-landing-20260811/assets/images/hero-kitchen.webp"')) {
  errors.push("og:image must use the absolute GitHub Pages URL");
}

if (!html.includes('href="tel:+79284182361"') || !html.includes('data-group="direction"')) {
  errors.push("Correct secondary phone or visual direction step is missing");
}

const forbiddenValues = ["+7 (928) 418-24-06", "+79284182406", 'data-group="room"', "Помещение:"];
for (const value of forbiddenValues) {
  if (html.includes(value) || script.includes(value)) errors.push(`Outdated value remains: ${value}`);
}

if (/\b(?:TODO|TBD|Lorem ipsum|undefined)\b/i.test(html)) {
  errors.push("Public HTML contains a development placeholder or undefined value");
}

if (errors.length) {
  console.error(errors.join("\n"));
  process.exitCode = 1;
} else {
  console.log(`Verified ${localReferences.size} local references and required landing content.`);
}
