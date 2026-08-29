import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";

const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8");

const index = read("./index.html");
const shell = read("./shell.js");
const render = read("./shell/render.js");
const chat = read("./commands/chat.js");
const html404 = read("./404.html");
const css = read("./styles.css");
const snake = read("./commands/snake.js");
const ascii = read("./commands/eggs/ascii.js");
const { isKeyQuestAnswer } = await import("./commands/chat.js");

assert.equal(isKeyQuestAnswer("  discover-me  ", "discover-me"), true);
assert.equal(isKeyQuestAnswer("almost", "discover-me"), false);

assert.equal(existsSync(new URL("./mockup-preview.html", import.meta.url)), false);
assert.equal(existsSync(new URL("./commands/key.js", import.meta.url)), false);
assert.match(html404, /pathSegmentsToKeep\s*=\s*0/);

assert.doesNotMatch(index, /mobile-fallback/);
assert.doesNotMatch(shell, /setupMobileFallback|commands\/key\.js|renderBox|renderWelcomeBox/);
assert.match(shell, /commands\/chat\.js\?v=20260830-4/);
assert.doesNotMatch(render, /renderBox|renderWelcomeBox|renderBanner/);
assert.doesNotMatch(chat, /GEMINI_KEY_BASE64|GEMINI_KEY_RAW|gemini_api_key|\/key/);
assert.doesNotMatch(shell, /BANNER_ART|banner-gt/);
assert.doesNotMatch(render, /Gemini CLI|◆|⎿/);
assert.doesNotMatch(snake, /◆|⎿/);
assert.doesNotMatch(ascii, /BANNER_ART|banner/);
assert.doesNotMatch(css, /banner-gt|clamp\(/);
assert.doesNotMatch(index, /<form class="prompt-form"[^]*<span class="gt">/);
assert.doesNotMatch(index, /animate attributeName/);
assert.match(index, /<span class="shell-pill">online<\/span>/);
assert.doesNotMatch(shell, /Terminal portfolio/);
assert.match(index, /<title>Akshansh — terminal<\/title>/);
assert.match(index, /rel="icon" type="image\/svg\+xml"/);
assert.doesNotMatch(index, /✦/);
assert.match(index, /<text[^>]+>\$_<\/text>/);
assert.match(css, /width:\s*100vw/);
assert.match(css, /height:\s*100dvh/);
assert.match(css, /border-radius:\s*0/);
assert.match(css, /\.resume-tui/);
assert.match(css, /\.resume-project/);

assert.match(index, /class="app-shell"/);
assert.match(index, /shell\.js\?v=20260830-4/);
assert.match(index, /styles\.css\?v=20260830-4/);
assert.match(css, /--surface:/);
assert.match(css, /\.app-shell/);
assert.match(css, /\.boot-card/);
