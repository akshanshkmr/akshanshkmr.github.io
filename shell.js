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
    <p class="boot-kicker">~/akshansh</p>
    <h1>Akshansh Kumar</h1>
    <p class="boot-role">Senior Software Engineer · performance attribution · risk GenAI</p>
    <div class="boot-actions">
      <span>/resume</span>
      <span>/contact</span>
      <span>/theme</span>
      <span>ask anything</span>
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

  // Quick-action HUD: tappable buttons that run a command (mobile)
  const hud = document.getElementById("hud");
  if (hud) {
    hud.addEventListener("click", (e) => {
      const btn = e.target.closest(".hud-btn");
      if (!btn) return;
      const cmd = btn.dataset.cmd;
      if (!cmd) return;
      input.value = cmd;
      ghostText.textContent = "";
      promptForm.requestSubmit();
    });
  }

  document.addEventListener("click", (e) => {
    if (
      e.target.closest(
        "a, button, .snake-overlay, .vim-modal, input",
      )
    )
      return;
    input.focus();
  });
  input.focus();

  // Populate the status-bar visitor count (fail-silent; leaves "online" on error).
  fetchTotals()
    .then(({ count }) => {
      const el = document.getElementById("visit-count");
      if (el && count != null) el.textContent = `${count} views`;
    })
    .catch(() => {});

  // First-visit demo: auto-type /help once so newcomers see the terminal react.
  maybeRunFirstVisitDemo();

  function maybeRunFirstVisitDemo() {
    if (localStorage.getItem("visited")) return;
    localStorage.setItem("visited", "1");
    if (initial.name !== "help") return; // a deep link already ran a command
    const demo = "/help";
    let i = 0;
    function typeNext() {
      if (input.value !== demo.slice(0, i)) return; // user started typing — abort
      if (i < demo.length) {
        input.value = demo.slice(0, i + 1);
        i++;
        updateAutosuggest();
        setTimeout(typeNext, 110);
      } else {
        setTimeout(() => {
          if (input.value === demo) promptForm.requestSubmit();
        }, 450);
      }
    }
    setTimeout(typeNext, 650);
  }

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
