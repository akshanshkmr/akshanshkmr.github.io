import { parseInput } from "./shell/parser.js";
import { Registry } from "./shell/registry.js";
import { History } from "./shell/history.js";
import { pathToCommand } from "./shell/router.js";
import { parseResume } from "./shell/resume-parser.js";
import {
  renderEcho,
  renderBlock,
  showToast,
  clearScroll,
} from "./shell/render.js";

import help from "./commands/help.js";
import resume from "./commands/resume.js?v=20260829";
import clear from "./commands/clear.js";
import share from "./commands/share.js";
import snake from "./commands/snake.js";
import theme from "./commands/theme.js";
import sudo from "./commands/eggs/sudo.js";
import vim from "./commands/eggs/vim.js";
import matrix from "./commands/eggs/matrix.js";
import init from "./commands/eggs/ascii.js";
import whoami from "./commands/eggs/whoami.js";
import dino from "./commands/eggs/dino.js";
import barrelRoll from "./commands/eggs/barrel-roll.js";
import handleChatFallback from "./commands/chat.js?v=20260830-4";
import contact from "./commands/contact.js";
import stats, { fetchTotals } from "./commands/stats.js";

async function loadResume() {
  const res = await fetch("./resume.md", { cache: "no-store" });
  if (!res.ok) throw new Error(`resume.md not found (${res.status})`);
  return parseResume(await res.text());
}

function buildRegistry() {
  const r = new Registry();
  for (const cmd of [
    help,
    resume,
    clear,
    share,
    snake,
    theme,
    sudo,
    vim,
    matrix,
    init,
    whoami,
    dino,
    barrelRoll,
    contact,
    stats,
  ]) {
    r.register(cmd);
  }
  return r;
}

function renderInitial(scroll) {
  const boot = document.createElement("section");
  boot.className = "boot-card";
  boot.innerHTML = `
    <div class="hero-intro">
      <div>
        <p class="boot-kicker">Akshansh Kumar / Senior Software Engineer</p>
        <h1>Building systems for<br>high-stakes decisions.</h1>
        <p class="boot-role">I build reliable software and applied AI for risk teams at D. E. Shaw — from natural-language access to data to the systems behind portfolio decisions.</p>
        <div class="hero-actions">
          <button type="button" data-cmd="/resume">Explore my resume</button>
          <a href="mailto:akshanshkmr821@gmail.com">Get in touch</a>
          <a href="https://www.linkedin.com/in/akshanshkmr" target="_blank" rel="noopener noreferrer">LinkedIn</a>
        </div>
      </div>
      <aside class="hero-note"><span>Currently</span><strong>Senior Member, Tech</strong><span>D. E. Shaw · Gurugram</span><span>Building with Python, RAG &amp; data</span></aside>
    </div>
    <div class="work-heading"><h2>Selected impact</h2><span>From my work at D. E. Shaw</span></div>
    <div class="work-grid">
      <article><span class="work-tag">Applied AI</span><h3>Making risk knowledge searchable</h3><p>Built RAG over a 100k+ line codebase, using hierarchical routing to reduce hallucination rates by 45%.</p><span class="work-tech">FAISS / semantic search / LLMs</span></article>
      <article><span class="work-tag">Developer tools</span><h3>From hackathon to production</h3><p>Led a session replay platform that won the 2024 firm-wide hackathon and grew to 50+ daily engineers.</p><span class="work-tech">Telemetry / replay / test generation</span></article>
      <article><span class="work-tag">Risk engineering</span><h3>Faster paths to root cause</h3><p>Built validation and root-cause workflows for portfolio risk, cutting manual debugging cycles by 50%.</p><span class="work-tech">Attribution / analytics / automation</span></article>
    </div>
    <div class="explore-note"><strong>Curious about the details?</strong> Ask a question or choose a starting point. Answers come directly from my resume.</div>
    <div class="starter-questions" aria-label="Suggested questions">
      <button type="button" data-question="Tell me about your GenAI work">How have you used GenAI? <span>↗</span></button>
      <button type="button" data-question="Tell me about your hackathon wins">What have you built? <span>↗</span></button>
      <button type="button" data-question="What is your tech stack?">What is your tech stack? <span>↗</span></button>
    </div>
  `;
  scroll.appendChild(boot);
}

async function main() {
  const scroll = document.getElementById("scroll");
  const promptForm = document.getElementById("prompt");
  const input = document.getElementById("prompt-input");

  const savedTheme = localStorage.getItem("theme") || "dark";
  document.body.className = ""; // clear previous themes
  document.body.classList.add(`theme-${savedTheme}`);

  renderInitial(scroll);

  let resume;
  try {
    resume = await loadResume();
  } catch (err) {
    renderBlock(scroll, {
      type: "error",
      header: "startup error",
      meta: "resume.md",
      bodyText: `${err.message} — drop your resume.md at the project root`,
    });
    return;
  }

  const registry = buildRegistry();
  const history = new History();
  const ctx = {
    scroll,
    resume,
    registry,
    renderBlock,
    renderEcho,
    renderInitial,
    showToast,
    clearScroll,
  };

  // Initial deep-link routing only (URL is read once on load, never written
  // after — the user opted out of URL changes during in-session navigation).
  const initial = pathToCommand(location.pathname);
  if (initial.name !== "help") {
    await dispatch(initial);
  }

  const ghostText = document.getElementById("ghost-text");

  function updateAutosuggest() {
    const val = input.value;
    if (!val) {
      ghostText.textContent = "";
      return;
    }
    if (val.startsWith("/")) {
      const typed = val.slice(1).toLowerCase();
      if (!typed.includes(" ")) {
        const matches = registry.completions(typed);
        if (matches.length > 0) {
          ghostText.textContent = "/" + matches[0];
          return;
        }
      }
    }
    ghostText.textContent = "";
  }

  input.addEventListener("input", updateAutosuggest);

  promptForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const raw = input.value;
    input.value = "";
    ghostText.textContent = "";

    const trimmed = raw.trim();
    if (!trimmed) return;

    const parsed = parseInput(trimmed);
    const cmdName = parsed ? parsed.name : "";
    const isSlash = trimmed.startsWith("/");
    const isRegistered = !!registry.get(cmdName);

    history.push(raw);
    renderEcho(scroll, raw);

    if (isSlash || isRegistered) {
      if (cmdName === "chat") {
        let query = trimmed.slice(5).trim();
        if (query.startsWith("/")) query = query.slice(1).trim();
        await handleChatFallback(query || "hello", ctx);
      } else {
        await dispatch(parsed);
      }
    } else {
      // Any non-command text is a chat question.
      await handleChatFallback(trimmed, ctx);
    }
  });

  input.addEventListener("keydown", async (e) => {
    if (e.key === "ArrowUp") {
      e.preventDefault();
      const h = history.prev();
      if (h !== null) {
        input.value = h;
        updateAutosuggest();
      }
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      const h = history.next();
      if (h !== null) {
        input.value = h;
        updateAutosuggest();
      }
    } else if (e.key === "ArrowRight") {
      // Complete autosuggest if cursor is at the end
      if (input.selectionStart === input.value.length && ghostText.textContent) {
        e.preventDefault();
        input.value = ghostText.textContent;
        updateAutosuggest();
      }
    } else if (e.key === "Tab") {
      e.preventDefault();
      if (ghostText.textContent && input.value !== ghostText.textContent) {
        input.value = ghostText.textContent;
        updateAutosuggest();
      } else {
        handleTab(input, registry, scroll);
        updateAutosuggest();
      }
    } else if (e.key === "l" && e.ctrlKey) {
      e.preventDefault();
      clearScroll(scroll);
      renderInitial(scroll);
      ghostText.textContent = "";
    }
  });

  document.querySelector(".workspace").addEventListener("click", (e) => {
    const home = e.target.closest("[data-workspace-home]");
    if (home) {
      clearScroll(scroll);
      renderInitial(scroll);
      scroll.scrollTop = 0;
      return;
    }
    const button = e.target.closest("[data-cmd], [data-question]");
    if (!button) return;
    input.value = button.dataset.cmd || button.dataset.question;
    promptForm.requestSubmit();
  });

  document.addEventListener("click", (e) => {
    if (
      e.target.closest(
        "a, button, .snake-overlay, .vim-modal, input",
      )
    )
      return;
    input.focus();
  });
  // Populate the status-bar visitor count (fail-silent; leaves "online" on error).
  fetchTotals()
    .then(({ count }) => {
      const el = document.getElementById("visit-count");
      if (el && count != null) el.textContent = `${count} views`;
    })
    .catch(() => {});

  async function dispatch(parsed) {
    const result = await registry.dispatch(parsed, ctx);
    if (result && result.unknown) {
      const suggestion = registry.completions(result.name)[0];
      renderBlock(scroll, {
        type: "error",
        header: "command not found",
        meta: result.name,
        bodyText: suggestion ? `did you mean /${suggestion} ?` : "try /help",
      });
    }
  }
}

function handleTab(input, registry, scroll) {
  const raw = input.value.trim();
  const stripped = raw.startsWith("/") ? raw.slice(1) : raw;
  const matches = registry.completions(stripped.toLowerCase());
  if (matches.length === 0) return;
  if (matches.length === 1) {
    input.value = `/${matches[0]} `;
    return;
  }
  renderEcho(scroll, raw);
  renderBlock(scroll, {
    type: "tool",
    header: "autocomplete",
    count: matches.length,
    bodyText: matches.map((m) => `/${m}`).join("      "),
  });
}

main();
