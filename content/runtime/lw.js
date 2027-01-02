/* Lernwerk lesson runtime.
 *
 * Loaded by the native shell into a WKWebView (lw://app/runtime/index.html). The shell draws the Liquid Glass
 * chrome and talks to this file through two channels:
 *   native -> page: LW.start(options), LW.primary(), LW.setInsets({top, bottom}), LW.setTheme({accent}),
 *                   LW.revealCurrent(), LW.speech(), LW.insertText(text), LW.fillAnswer(text) (calculator),
 *                   LW.questionMarkdown() (note panel: the current step as Markdown)
 *   page -> native: window.webkit.messageHandlers.lw.postMessage({type: ...})
 *     ready | progress {index,total} | primary {label,enabled,style} | feedback {correct}
 *     finished {lessonId, results, score} | error {message}
 *     vault {path, title} (a widget asks to open a vault note; only sent when LW.start got vaultLinks: true)
 *   A wrong generated task in finished.results[].task may carry entered (the numbers entered) and videoProof (see
 *   LW.start mode "videoproof" and docs/council/videobeweis-vertrag.md).
 * Everything here ships over the air with the lessons, so new question types and widgets need no app update.
 */
(function () {
  "use strict";

  const LW = (window.LW = window.LW || {});
  LW.version = "1.10.0";
  LW.api = 1;
  LW.widgets = LW.widgets || {};
  LW.widget = function (name, def) { LW.widgets[name] = def; };

  // ------------------------------------------------------------------ bridge

  /** A message for the app goes through JSON once: NaN and Infinity become null, dates text, functions and undefined
   *  drop out. The app serialises it again, and a value JSON cannot hold closed the app at the end of a round. */
  function jsonSafe(msg) {
    try { return JSON.parse(JSON.stringify(msg)); } catch (e) { return msg; }
  }

  function post(msg) {
    try {
      const h = window.webkit && window.webkit.messageHandlers && window.webkit.messageHandlers.lw;
      if (h) h.postMessage(jsonSafe(msg));
      else if (typeof LW.devBridge === "function") LW.devBridge(msg);
    } catch (e) {
      /* the page must keep working even if the shell is gone */
    }
  }
  LW.post = post;

  window.addEventListener("error", function (e) {
    post({ type: "error", message: String((e && e.message) || e) });
  });

  // ------------------------------------------------------------------ small helpers

  const esc = (s) => String(s == null ? "" : s)
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

  function el(tag, attrs, children) {
    const n = document.createElement(tag);
    if (attrs) {
      for (const k in attrs) {
        const v = attrs[k];
        if (v == null || v === false) continue;
        if (k === "class") n.className = v;
        else if (k === "html") n.innerHTML = v;
        else if (k === "text") n.textContent = v;
        else if (k.startsWith("on") && typeof v === "function") n.addEventListener(k.slice(2), v);
        else n.setAttribute(k, v === true ? "" : v);
      }
    }
    if (children) for (const c of [].concat(children)) if (c != null) n.append(c);
    return n;
  }
  LW.el = el;
  LW.esc = esc;

  /** The accent as a text colour: same hue and saturation (HSL), the lightness moved only as far as needed for 4.6:1
   * (WCAG relative luminance) against the page and against 14 % accent on it. mode "light": darker until it holds
   * on #ffffff and #fbf8f5; mode "dark": lighter until it holds on #1c1c1e. Returns "#rrggbb"; anything that is not
   * a hex colour comes back unchanged. Mirrored in Python for the contrast table, keep both in step. */
  LW.accentText = (function () {
    const rgbOf = (hex) => {
      const m = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(String(hex == null ? "" : hex).trim());
      if (!m) return null;
      const h = m[1].length === 3 ? m[1].replace(/./g, "$&$&") : m[1];
      return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
    };
    const byte = (v) => Math.max(0, Math.min(255, Math.round(v)));
    const hexOf = (c) => "#" + c.map((v) => byte(v).toString(16).padStart(2, "0")).join("");
    const lin = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
    const lum = (c) => 0.2126 * lin(c[0]) + 0.7152 * lin(c[1]) + 0.0722 * lin(c[2]);
    const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
    const mix = (a, b, t) => a.map((v, i) => v * t + b[i] * (1 - t));
    const hslOf = (c) => {
      const r = c[0] / 255, g = c[1] / 255, b = c[2] / 255;
      const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn;
      if (!d) return [0, 0, l];
      let h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
      h *= 60;
      if (h < 0) h += 360;
      return [h, d / (1 - Math.abs(2 * l - 1)), l];
    };
    const rgbOfHsl = (h, s, l) => {
      const C = (1 - Math.abs(2 * l - 1)) * s, X = C * (1 - Math.abs(((h / 60) % 2) - 1)), m = l - C / 2;
      const p = [[C, X, 0], [X, C, 0], [0, C, X], [0, X, C], [X, 0, C], [C, 0, X]][Math.floor(h / 60) % 6];
      return p.map((v) => (v + m) * 255);
    };
    const PAGES = { light: ["#ffffff", "#fbf8f5"], dark: ["#1c1c1e"] };
    return function (hex, mode) {
      const c = rgbOf(hex);
      if (!c) return hex;
      const dark = mode === "dark";
      const pages = PAGES[dark ? "dark" : "light"].map(rgbOf);
      const grounds = pages.concat(pages.map((p) => mix(c, p, 0.14)));
      const ok = (rgb) => { const q = rgb.map(byte); return grounds.every((g) => ratio(q, g) >= 4.6); };
      if (ok(c)) return hexOf(c);
      const hsl = hslOf(c);
      let lo = hsl[2], hi = dark ? 1 : 0; // lo fails, hi (white or black) holds
      for (let i = 0; i < 24; i++) {
        const mid = (lo + hi) / 2;
        if (ok(rgbOfHsl(hsl[0], hsl[1], mid))) hi = mid;
        else lo = mid;
      }
      return hexOf(rgbOfHsl(hsl[0], hsl[1], hi));
    };
  })();

  function hash(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
    return h >>> 0;
  }
  function rng(seed) {
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function shuffled(list, seedStr) {
    const r = rng(hash(seedStr));
    const a = list.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(r() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    // Never present the solution order unshuffled when there is a choice.
    if (a.length > 1 && a.every((x, i) => x === list[i])) a.push(a.shift());
    return a;
  }
  LW.shuffled = shuffled;

  // the system setting, or the switch »Weniger Bewegung« in the app (theme.reduceMotion)
  let userReduceMotion = false;
  const reduceMotion = () => userReduceMotion || (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  LW.reduceMotion = reduceMotion;

  // ------------------------------------------------------------------ math

  const MACROS = {
    "\\R": "\\mathbb{R}", "\\N": "\\mathbb{N}", "\\Z": "\\mathbb{Z}", "\\Q": "\\mathbb{Q}",
    "\\C": "\\mathbb{C}", "\\K": "\\mathbb{K}", "\\eps": "\\varepsilon", "\\abs": "\\left|#1\\right|",
    "\\norm": "\\left\\|#1\\right\\|", "\\set": "\\left\\{#1\\right\\}", "\\folge": "(#1_n)_{n\\in\\mathbb{N}}",
  };

  function math(tex, display) {
    if (window.katex && typeof window.katex.renderToString === "function") {
      try {
        const html = window.katex.renderToString(tex, {
          displayMode: !!display, throwOnError: false, strict: "ignore", trust: false, output: "html", macros: MACROS,
        });
        // the source stays attached, so LW.speech can read the formula in words
        return html.replace('class="katex"', 'class="katex" data-tex="' + esc(tex) + '"');
      } catch (e) {
        return '<span class="lw-error">' + esc(tex) + "</span>";
      }
    }
    return display ? '<div class="katex-fallback">' + esc(tex) + "</div>" : "<code>" + esc(tex) + "</code>";
  }
  LW.math = math;

  // ------------------------------------------------------------------ formulas wider than the screen
  // A display formula that does not fit breaks at its relations (=, ≤, ⇔ …) into aligned rows; if that is not
  // enough it gets smaller, down to 72 percent. Only what is still too wide scrolls sideways.
  const FIT_REL = "=<>";
  const FIT_CMD = new Set(["le", "leq", "ge", "geq", "ne", "neq", "approx", "equiv", "Leftrightarrow", "iff", "Rightarrow", "implies", "Longrightarrow", "Longleftrightarrow", "coloneqq", "cong", "sim", "lt", "gt",
    // reaction arrows of chemistry
    "rightarrow", "longrightarrow", "rightleftharpoons", "leftrightarrow", "xrightarrow", "xrightleftharpoons", "to"]);
  // first only at arrows between statements (and reaction arrows), then at every relation
  const FIT_MAJOR = new Set(["Rightarrow", "Leftrightarrow", "iff", "implies", "Longrightarrow", "Longleftrightarrow",
    "rightarrow", "longrightarrow", "rightleftharpoons", "leftrightarrow", "xrightarrow", "xrightleftharpoons"]);
  function texRelSplit(tex, majorOnly) {
    if (/\\begin|&|\\\\/.test(tex)) return null;
    // a reaction written as one \mathrm{…}: the arrows come out of the group, so the equation can break there
    const mm = /^\s*\\mathrm\{([\s\S]*)\}\s*$/.exec(tex);
    if (mm) {
      let d = 0, out = "", ok = true;
      const s = mm[1];
      for (let i = 0; i < s.length; i++) {
        const c = s[i];
        if (c === "\\") {
          const m = /^\\([A-Za-z]+)/.exec(s.slice(i));
          if (m && d === 0 && /^(to|rightarrow|longrightarrow|rightleftharpoons|leftrightarrow)$/.test(m[1])) { out += "}" + m[0] + "\\mathrm{"; i += m[0].length - 1; continue; }
          const w = m ? m[0] : s.slice(i, i + 2);
          out += w; i += w.length - 1; continue;
        }
        if (c === "{") d++;
        else if (c === "}") { d--; if (d < 0) { ok = false; break; } }
        out += c;
      }
      if (ok && d === 0 && out !== s) tex = "\\mathrm{" + out + "}";
    }
    const parts = [], rels = [];
    let depth = 0, lr = 0, cur = "";
    for (let i = 0; i < tex.length; i++) {
      const c = tex[i];
      if (c === "\\") {
        const m = /^\\([A-Za-z]+)/.exec(tex.slice(i));
        if (!m) { cur += tex.slice(i, i + 2); i++; continue; }
        if (m[1] === "left") lr++;
        else if (m[1] === "right") lr = Math.max(0, lr - 1);
        if (depth === 0 && lr === 0 && (majorOnly ? FIT_MAJOR : FIT_CMD).has(m[1])) { parts.push(cur); rels.push(m[0]); cur = ""; }
        // a wide space between two statements (»… = 0:\quad …«) starts a new row as well
        else if (depth === 0 && lr === 0 && (m[1] === "quad" || m[1] === "qquad") && cur.trim()) { parts.push(cur); rels.push(""); cur = ""; }
        else cur += m[0];
        i += m[0].length - 1;
        continue;
      }
      if (c === "{") depth++;
      else if (c === "}") depth = Math.max(0, depth - 1);
      if (!majorOnly && depth === 0 && lr === 0 && FIT_REL.includes(c)) { parts.push(cur); rels.push(c); cur = ""; continue; }
      cur += c;
    }
    parts.push(cur);
    // »A\quad\Rightarrow\quad B«: the wide space only frames the arrow, the arrow breaks the row
    for (let k = 0; k < rels.length;) {
      if (!rels[k] && !parts[k + 1].trim()) { rels.splice(k, 1); parts.splice(k + 1, 1); } else k++;
    }
    for (let k = 0; k < parts.length; k++) parts[k] = parts[k].replace(/^\s*(\\q?quad\s*)+/, "").replace(/(\\q?quad\s*)+$/, "");
    if (!rels.length || parts.slice(1).some((x) => !x.trim())) return null;
    const rows = [];
    if (!parts[0].trim()) rows.push("&" + rels[0] + " " + parts[1]);
    else if (rels.length === 1 || !rels[0]) rows.push("& " + parts[0], "&" + rels[0] + " " + parts[1]);
    else rows.push(parts[0] + " &" + rels[0] + " " + parts[1]);
    for (let k = 1; k < rels.length; k++) rows.push("&" + rels[k] + " " + parts[k + 1]);
    return "\\begin{aligned}" + rows.join(" \\\\ ") + "\\end{aligned}";
  }
  LW.texRelSplit = texRelSplit;
  /** A formula that is mostly words (\text{…} pieces with a little mathematics) as running text with inline
   *  formulas, so it wraps like a sentence. null when there is no text piece at the top level. */
  function texAsSentence(tex) {
    if (/\\begin|&|\\\\/.test(tex)) return null;
    const pieces = [];
    let depth = 0, cur = "", hasText = false;
    for (let i = 0; i < tex.length; i++) {
      if (depth === 0 && tex.startsWith("\\text{", i)) {
        let d = 1, j = i + 6;
        while (j < tex.length && d > 0) { if (tex[j] === "{") d++; else if (tex[j] === "}") d--; j++; }
        if (cur.trim()) pieces.push({ m: cur });
        pieces.push({ t: tex.slice(i + 6, j - 1) });
        cur = "";
        hasText = true;
        i = j - 1;
        continue;
      }
      const c = tex[i];
      if (c === "\\" && i + 1 < tex.length) { cur += c + tex[i + 1]; i++; continue; }
      if (c === "{") depth++;
      else if (c === "}") depth = Math.max(0, depth - 1);
      cur += c;
    }
    if (cur.trim()) pieces.push({ m: cur });
    if (!hasText) return null;
    return pieces.map((p) => (p.t != null ? esc(p.t.replace(/\\[,;: ]|~/g, " ")) : math(p.m.replace(/^\s*(\\[,;:!]|\\quad|\\qquad|\\ )+|(\\[,;:!]|\\quad|\\qquad|\\ )+\s*$/g, ""), false))).join(" ");
  }
  const fitOrig = new WeakMap();
  function fitDisplay(kd) {
    const w = kd.clientWidth;
    if (!w || kd._fitW === w) return;
    kd._fitW = w;
    if (fitOrig.has(kd)) { kd.innerHTML = fitOrig.get(kd); kd.style.fontSize = ""; }
    delete kd.dataset.fit;
    if (kd.scrollWidth <= w + 1) return;
    if (!fitOrig.has(kd)) fitOrig.set(kd, kd.innerHTML);
    const k = kd.querySelector(".katex");
    const tex = (k && k.getAttribute("data-tex")) || "";
    const fits = () => kd.scrollWidth <= w + 1;
    const display = (t) => {
      const tmp = document.createElement("div");
      tmp.innerHTML = math(t, true);
      const inner = tmp.querySelector(".katex-display");
      if (inner) kd.innerHTML = inner.innerHTML;
    };
    // 1. break at the arrows between statements, 2. at every relation, 3. mostly words: as a sentence that wraps
    const major = texRelSplit(tex, true), all = texRelSplit(tex, false);
    if (major) { display(major); kd.dataset.fit = "umbruch"; if (fits()) return; }
    if (all && all !== major) { display(all); kd.dataset.fit = "umbruch"; if (fits()) return; }
    const sentence = texAsSentence(tex);
    if (sentence) {
      kd.innerHTML = '<div class="lw-fit-sentence">' + sentence + "</div>";
      kd.dataset.fit = "satz";
      if (fits()) return;
      // back to the rows (or the formula as it was) and smaller
      if (all || major) { display(all || major); kd.dataset.fit = "umbruch"; } else { kd.innerHTML = fitOrig.get(kd); delete kd.dataset.fit; }
    }
    kd.style.fontSize = Math.max(0.72, (w - 2) / kd.scrollWidth).toFixed(3) + "em";
    // read by the dev page: still wider than the screen after the smaller size
    kd.dataset.fit = kd.scrollWidth > kd.clientWidth + 1 ? "scrollt" : (kd.dataset.fit ? kd.dataset.fit + " kleiner" : "kleiner");
  }
  LW.fitDisplay = fitDisplay;
  let fitRO = null;
  function watchMath(root) {
    if (!window.ResizeObserver || !window.MutationObserver) return;
    if (!fitRO) fitRO = new ResizeObserver((entries) => entries.forEach((e) => fitDisplay(e.target)));
    const scan = (node) => {
      if (node.nodeType !== 1) return;
      if (node.classList.contains("katex-display")) fitRO.observe(node);
      node.querySelectorAll(".katex-display").forEach((x) => fitRO.observe(x));
    };
    scan(root);
    new MutationObserver((ms) => ms.forEach((m) => m.addedNodes.forEach(scan))).observe(root, { childList: true, subtree: true });
  }

  // ------------------------------------------------------------------ markdown (Obsidian-flavoured subset)

  const CALLOUT_ICON = {
    info: "i", note: "i", tip: "?", hint: "?", important: "!", warning: "!", caution: "!", danger: "!",
    error: "!", success: "✓", check: "✓", definition: "D", satz: "S", beispiel: "B", example: "B",
    question: "?", quote: "”", abstract: "≡", summary: "≡", artikel: "A",
  };

  function inline(src, stash) {
    let s = esc(src);
    s = s.replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>");
    s = s.replace(/(^|[^*\w])\*(?!\s)(.+?)\*(?!\w)/g, "$1<em>$2</em>");
    s = s.replace(/(^|[^\w])_(?!\s)(.+?)_(?!\w)/g, "$1<em>$2</em>");
    s = s.replace(/==(.+?)==/g, "<mark>$1</mark>");
    s = s.replace(/~~(.+?)~~/g, "<del>$1</del>");
    s = s.replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g, '<a href="$2">$1</a>');
    s = s.replace(/\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g, (m, t, a) => "<strong>" + (a || t) + "</strong>");
    return s.replace(/\u0000(\d+)\u0000/g, (m, i) => stash[+i]);
  }

  function md(src) {
    if (src == null) return "";
    if (Array.isArray(src)) src = src.join("\n");
    const stash = [];
    const keep = (html) => "\u0000" + (stash.push(html) - 1) + "\u0000";
    let text = String(src).replace(/\r\n?/g, "\n");

    // fenced code, then display math, inline code, inline math
    text = text.replace(/```[^\n]*\n([\s\S]*?)```/g, (m, code) => "\n" + keep("<pre><code>" + esc(code.replace(/\n$/, "")) + "</code></pre>") + "\n");
    text = text.replace(/\$\$([\s\S]+?)\$\$/g, (m, tex) => keep(math(tex.trim(), true)));
    text = text.replace(/`([^`\n]+)`/g, (m, code) => keep("<code>" + esc(code) + "</code>"));
    text = text.replace(/(^|[^\\$])\$(?!\s)([^$\n]+?)\$(?!\d)/g, (m, pre, tex) => pre + keep(math(tex, false)));
    text = text.replace(/\\\$/g, "$");
    // \* is a literal asterisk, as in Obsidian: reconstructed forms like \*ph₂tḗr
    text = text.replace(/\\\*/g, () => keep("*"));
    return blocks(text, stash);
  }

  /** Block-level Markdown on text whose code and math already sit in the stash. */
  function blocks(text, stash) {
    const lines = text.split("\n");
    const out = [];
    let i = 0;
    const isBlank = (l) => /^\s*$/.test(l);

    while (i < lines.length) {
      const line = lines[i];
      if (isBlank(line)) { i++; continue; }

      // block placeholders on their own line (code blocks, display math)
      const only = /^\s*\u0000(\d+)\u0000\s*$/.exec(line);
      if (only) { out.push(stash[+only[1]]); i++; continue; }

      let m;
      if ((m = /^(#{1,3})\s+(.*)$/.exec(line))) {
        out.push("<h" + m[1].length + ">" + inline(m[2], stash) + "</h" + m[1].length + ">");
        i++; continue;
      }
      if (/^\s*(---|\*\*\*)\s*$/.test(line)) { out.push("<hr>"); i++; continue; }

      if (/^\s*>/.test(line)) {
        const block = [];
        while (i < lines.length && /^\s*>/.test(lines[i])) { block.push(lines[i].replace(/^\s*>\s?/, "")); i++; }
        const head = /^\[!(\w+)\][+-]?\s*(.*)$/.exec(block[0] || "");
        if (head) {
          const kind = head[1].toLowerCase();
          const title = head[2] || kind.charAt(0).toUpperCase() + kind.slice(1);
          const inner = blocks(block.slice(1).join("\n"), stash);
          out.push('<div class="lw-callout" data-kind="' + esc(kind) + '"><div class="lw-callout-title"><span class="ico">' +
            esc(CALLOUT_ICON[kind] || "i") + "</span><span>" + inline(title, stash) + "</span></div>" + inner + "</div>");
        } else {
          out.push('<div class="lw-callout" data-kind="quote">' + blocks(block.join("\n"), stash) + "</div>");
        }
        continue;
      }

      // tables: header row, separator row, body rows
      if (/\|/.test(line) && i + 1 < lines.length && /^\s*\|?\s*:?-{2,}/.test(lines[i + 1])) {
        const cells = (l) => l.trim().replace(/^\|/, "").replace(/\|$/, "").split("|").map((c) => inline(c.trim(), stash));
        const headCells = cells(line);
        i += 2;
        const rows = [];
        while (i < lines.length && /\|/.test(lines[i]) && !isBlank(lines[i])) { rows.push(cells(lines[i])); i++; }
        out.push("<table><thead><tr>" + headCells.map((c) => "<th>" + c + "</th>").join("") + "</tr></thead><tbody>" +
          rows.map((r) => "<tr>" + r.map((c) => "<td>" + c + "</td>").join("") + "</tr>").join("") + "</tbody></table>");
        continue;
      }

      if ((m = /^\s*([-*]|\d+[.)])\s+/.exec(line))) {
        const ordered = /\d/.test(m[1]);
        const items = [];
        while (i < lines.length && !isBlank(lines[i])) {
          const lm = /^\s*([-*]|\d+[.)])\s+(.*)$/.exec(lines[i]);
          if (lm) items.push([lm[2]]);
          else if (items.length) items[items.length - 1].push(lines[i].trim());
          else break;
          i++;
        }
        const tag = ordered ? "ol" : "ul";
        out.push("<" + tag + ">" + items.map((it) => "<li>" + it.map((l) => inline(l, stash)).join("<br>") + "</li>").join("") + "</" + tag + ">");
        continue;
      }

      const para = [];
      while (i < lines.length && !isBlank(lines[i]) && !/^(#{1,3}\s|\s*>|\s*([-*]|\d+[.)])\s+|\s*```)/.test(lines[i]) &&
             !/^\s*\u0000\d+\u0000\s*$/.test(lines[i])) {
        para.push(lines[i]); i++;
      }
      if (!para.length) { para.push(lines[i]); i++; }
      out.push("<p>" + para.map((p) => inline(p, stash)).join("<br>") + "</p>");
    }
    return out.join("\n");
  }
  LW.md = md;

  function mdEl(src, cls) {
    return el("div", { class: "lw-md" + (cls ? " " + cls : ""), html: md(src) });
  }

  // ------------------------------------------------------------------ expressions (for widget parameters)

  const FUNCS = {
    sin: Math.sin, cos: Math.cos, tan: Math.tan, exp: Math.exp, ln: Math.log, log: Math.log10, sqrt: Math.sqrt,
    abs: Math.abs, floor: Math.floor, ceil: Math.ceil, round: Math.round, sign: Math.sign, atan: Math.atan,
    min: Math.min, max: Math.max, fact: (n) => { let r = 1; for (let k = 2; k <= n; k++) r *= k; return r; },
  };
  const CONSTS = { pi: Math.PI, e: Math.E };

  /**
   * Compiles "(-1)^n/n + 2" into a function of a variable object. Implicit products like "2n" are allowed.
   * Also understands comparisons (< <= > >= == !=), && and ||, the ternary a ? b : c, and calls of functions
   * passed in the variables under __f (used by widgets: "f(x0 + h)").
   */
  function expr(src) {
    const s = String(src).replace(/−/g, "-").replace(/·|⋅/g, "*").replace(/π/g, "pi");
    const toks = [];
    const re = /\s*(?:(\d+(?:\.\d+)?(?:e[+-]?\d+)?|\.\d+)|([A-Za-z_][A-Za-z_0-9]*'?)|(\*\*|<=|>=|==|!=|&&|\|\||[-+*/^(),!<>?:]))/gy;
    let m;
    while (re.lastIndex < s.length) {
      const at = re.lastIndex;
      m = re.exec(s);
      if (!m) {
        if (/^\s*$/.test(s.slice(at))) break;
        throw new Error("Unerwartetes Zeichen in " + src);
      }
      if (m[1]) toks.push({ t: "num", v: parseFloat(m[1]) });
      else if (m[2]) toks.push({ t: "id", v: m[2] });
      else toks.push({ t: "op", v: m[3] === "**" ? "^" : m[3] });
    }
    let p = 0;
    const peek = () => toks[p];
    const take = () => toks[p++];
    const isOp = (v) => peek() && peek().t === "op" && peek().v === v;
    const startsPrimary = () => peek() && (peek().t === "num" || peek().t === "id" || (peek().t === "op" && peek().v === "("));

    function args() {
      take(); // (
      const list = [ternary()];
      while (isOp(",")) { take(); list.push(ternary()); }
      if (!isOp(")")) throw new Error("Klammer fehlt in " + src);
      take();
      return list;
    }
    function primary() {
      const tk = take();
      if (!tk) throw new Error("Ausdruck endet zu früh: " + src);
      if (tk.t === "num") return () => tk.v;
      if (tk.t === "op" && tk.v === "(") { const e = ternary(); if (!isOp(")")) throw new Error("Klammer fehlt in " + src); take(); return e; }
      if (tk.t === "op" && tk.v === "-") { const e = power(); return (v) => -e(v); }
      if (tk.t === "op" && tk.v === "+") return power();
      if (tk.t === "id") {
        const name = tk.v;
        if (isOp("(")) {
          const a = args();
          if (FUNCS[name]) { const f = FUNCS[name]; return (v) => f.apply(null, a.map((x) => x(v))); }
          return (v) => {
            const uf = v && v.__f && v.__f[name];
            const vals = a.map((x) => x(v));
            if (uf) return uf.apply(null, vals);
            if (vals.length === 1 && v && name in v) return v[name] * vals[0];
            throw new Error("Unbekannte Funktion " + name);
          };
        }
        if (name in CONSTS && name !== "e") return () => CONSTS[name];
        return (v) => {
          if (v && name in v) return v[name];
          if (name in CONSTS) return CONSTS[name];
          throw new Error("Unbekannte Variable " + name);
        };
      }
      throw new Error("Unerwartetes Symbol in " + src);
    }
    function postfix() {
      let e = primary();
      while (isOp("!")) { take(); const inner = e; e = (v) => FUNCS.fact(inner(v)); }
      return e;
    }
    function power() {
      const base = postfix();
      if (isOp("^")) { take(); const ex = unary(); return (v) => Math.pow(base(v), ex(v)); }
      return base;
    }
    function unary() {
      if (isOp("-")) { take(); const e = unary(); return (v) => -e(v); }
      if (isOp("+")) { take(); return unary(); }
      return power();
    }
    function mul() {
      let e = unary();
      for (;;) {
        if (isOp("*") || isOp("/")) {
          const op = take().v; const r = unary(); const l = e;
          e = op === "*" ? (v) => l(v) * r(v) : (v) => l(v) / r(v);
        } else if (startsPrimary()) {
          const r = unary(); const l = e; e = (v) => l(v) * r(v);
        } else return e;
      }
    }
    function add() {
      let e = mul();
      while (isOp("+") || isOp("-")) {
        const op = take().v; const r = mul(); const l = e;
        e = op === "+" ? (v) => l(v) + r(v) : (v) => l(v) - r(v);
      }
      return e;
    }
    const CMP = { "<": (a, b) => a < b, "<=": (a, b) => a <= b, ">": (a, b) => a > b, ">=": (a, b) => a >= b, "==": (a, b) => Math.abs(a - b) < 1e-9, "!=": (a, b) => Math.abs(a - b) >= 1e-9 };
    function cmp() {
      const l = add();
      const tk = peek();
      if (tk && tk.t === "op" && CMP[tk.v]) { take(); const r = add(); const f = CMP[tk.v]; return (v) => (f(l(v), r(v)) ? 1 : 0); }
      return l;
    }
    function and() {
      let e = cmp();
      while (isOp("&&")) { take(); const l = e, r = cmp(); e = (v) => (l(v) && r(v) ? 1 : 0); }
      return e;
    }
    function or() {
      let e = and();
      while (isOp("||")) { take(); const l = e, r = and(); e = (v) => (l(v) || r(v) ? 1 : 0); }
      return e;
    }
    function ternary() {
      const c = or();
      if (isOp("?")) {
        take(); const a = ternary();
        if (!isOp(":")) throw new Error("Doppelpunkt fehlt in " + src);
        take(); const b = ternary();
        return (v) => (c(v) ? a(v) : b(v));
      }
      return c;
    }
    const fn = ternary();
    if (p < toks.length) throw new Error("Unerwartetes Ende in " + src);
    return fn;
  }
  LW.expr = expr;

  /** Reads "0,5", "1/3", "-2", "sqrt(2)", "pi/4". NaN if it is not a number. */
  function parseNumber(input) {
    let s = String(input || "").trim().replace(/\s+/g, "");
    if (!s) return NaN;
    // signs from the math keys and the iOS keyboard: √2, √(x), ², ³, ×, ÷
    s = s.replace(/√(\d+(?:[.,]\d+)?)/g, (m, n) => "sqrt(" + n.replace(",", ".") + ")").replace(/√/g, "sqrt")
      .replace(/²/g, "^2").replace(/³/g, "^3").replace(/×/g, "*").replace(/÷/g, "/");
    if (/^-?\d{1,3}(\.\d{3})+,\d+$/.test(s)) s = s.replace(/\./g, "");
    // decimal commas, also inside expressions such as 1,5/2
    s = s.replace(/(\d),(\d)/g, "$1.$2");
    try {
      const v = expr(s)({});
      return typeof v === "number" ? v : NaN;
    } catch (e) {
      return NaN;
    }
  }
  LW.parseNumber = parseNumber;

  const normText = (s) => String(s || "").normalize("NFC").toLowerCase().trim().replace(/\s+/g, " ").replace(/[.;:]+$/, "");

  // ------------------------------------------------------------------ icons (SVG, no emoji)

  const ICON_CHECK = '<svg viewBox="0 0 16 16" width="13" height="13" aria-hidden="true"><path d="M3.2 8.4l3 3 6.6-7" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const ICON_CROSS = '<svg viewBox="0 0 16 16" width="12" height="12" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>';

  // ------------------------------------------------------------------ step renderers
  //
  // Each renderer returns { el, question: bool, canCheck(), check() -> {correct, detail?}, reveal(), lock() }.

  const LABELS = {
    text: "Erklärung", widget: "Ausprobieren", choice: "Frage", multi: "Mehrfachauswahl", truefalse: "Wahr oder falsch",
    numeric: "Rechnen", cloze: "Lückentext", order: "Reihenfolge", match: "Zuordnen", sort: "Einordnen", reveal: "Selbst prüfen",
    summary: "Zusammenfassung", anim: "Animation", gen: "Aufgabe", rubric: "Klausuraufgabe", grade: "Bewertung", essay: "Writing Task",
    spot: "Fehler finden", proof: "Beweis bauen", estimate: "Schätzen", timeline: "Zeitstrahl", quadrant: "Vierfeldertafel",
    note: "Notiz durcharbeiten", gang: "Geführter Beweis",
  };

  // ------------------------------------------------------------------ difficulty levels
  //
  // Generated tasks come in four levels. The colours run from green to purple (lw.css, --lv1 … --lv4). Puzzles and the
  // admission tests (TMUA, TARA) have a fifth, Meister, in graphite and near-white (--lv5). A generator has it when
  // LW.extend gives it tasks on level 5 or its definition says meister: true; the others stay at Experte.

  const LEVELS = [null, { name: "Leicht" }, { name: "Mittel" }, { name: "Schwer" }, { name: "Experte" }, { name: "Meister" }];
  LW.levels = LEVELS;
  const clampLevel = (l) => Math.max(1, Math.min(5, Math.round(+l || 1)));
  const clampTier = (l) => Math.max(1, Math.min(5, Math.round(+l || 1)));

  function levelChip(level) {
    const lv = clampTier(level);
    const bars = el("span", { class: "bars", "aria-hidden": "true" }, (lv > 4 ? [1, 2, 3, 4, 5] : [1, 2, 3, 4]).map((k) => el("i", { class: k <= lv ? "on" : "" })));
    return el("span", { class: "lw-level lv" + lv, title: "Schwierigkeit: " + LEVELS[lv].name }, [bars, el("span", { text: LEVELS[lv].name })]);
  }
  LW.levelChip = levelChip;

  // ------------------------------------------------------------------ task generators
  //
  // LW.generator(name, { title, make(level, G, params) -> step }) returns an ordinary step (choice, numeric, cloze,
  // order, match, sort, truefalse, widget with goal) with fresh numbers for every seed. Lessons use them as
  // { "type": "gen", "gen": name, "level": 2 }, the training mode strings several together.

  LW.generators = LW.generators || {};
  LW.generator = function (name, def) { LW.generators[name] = def; };
  LW.rng = rng;
  LW.hash = hash;

  // More tasks for an existing generator, per level: LW.extend("oek-hayek", { 1: [step, …], 2: [(level, G, params) => step, …] }).
  // A plain object is one fixed task, a function a template with its own random values. realize() draws from the
  // generator's own make() and these entries together; "any" adds entries to every level.
  // o.replace lists levels on which the generator's own make() no longer takes part: those levels draw only from the
  // entries (used where the deep tasks of a course take over level 4 completely).
  // o.own: how many kinds of task the generator's own make() draws from (default 1), so that a generator with ten kinds
  // is not crowded out by single templates. "any" does not reach level 5: Meister tasks are written for it.
  LW.extensions = LW.extensions || {};
  LW.extend = function (name, byLevel, o) {
    const ext = LW.extensions[name] || (LW.extensions[name] = { 1: [], 2: [], 3: [], 4: [], 5: [] });
    for (const key of Object.keys(byLevel || {})) {
      const items = [].concat(byLevel[key] || []);
      const levels = key === "any" ? [1, 2, 3, 4] : [clampLevel(+key)];
      for (const lv of levels) ext[lv].push(...items);
    }
    for (const lv of (o && o.replace) || []) (ext.replace || (ext.replace = {}))[clampLevel(+lv)] = true;
    if (o && o.own) ext.own = Math.max(ext.own || 1, o.own);
  };

  // Task forms from content pools: one pool of statements, term pairs or grouped items becomes several task types
  // with many combinations. Each builder takes a plan { level: [form, …] } and returns templates for LW.extend.
  //   statements: [{ md, ok, why, lv }]  forms tf, multi, spot, sort
  //   pairs:      [{ a, b, why, lv }]    forms match, choice (what fits a?), reverse (which a fits b?)
  //   groups:     [{ md, cat, why, lv }] forms sort, choice (into which category?); o.cats lists the categories
  // lv (1 to 4, default 1) is the lowest level an entry suits; a level prefers entries of its own and the one below.
  LW.forms = (function () {
    const lvOf = (x) => x.lv || 1;
    function forLevel(pool, level, need) {
      // level 1 also takes the simple entries of level 2; every other level its own and the one below
      const top = level === 1 ? 2 : level;
      const near = pool.filter((x) => lvOf(x) <= top && lvOf(x) >= level - 1);
      if (near.length >= need) return near;
      const upTo = pool.filter((x) => lvOf(x) <= level);
      return upTo.length >= need ? upTo : pool;
    }
    function mix(G, list, n, minTrue, minFalse) {
      const t = G.shuffle(list.filter((s) => s.ok)), f = G.shuffle(list.filter((s) => !s.ok));
      if (t.length < minTrue || f.length < minFalse) return null;
      const out = t.slice(0, minTrue).concat(f.slice(0, minFalse));
      const rest = G.shuffle(t.slice(minTrue).concat(f.slice(minFalse)));
      while (out.length < n && rest.length) out.push(rest.pop());
      return G.shuffle(out);
    }
    const why = (list) => list.filter((s) => !s.ok).map((s) => s.why).join(" ");
    const statements = {
      tf: (pool) => (level, G) => {
        const s = G.pick(forLevel(pool, level, 1));
        return { type: "truefalse", md: s.md, answer: !!s.ok, whyNot: s.why, explain: s.why };
      },
      multi: (pool, o) => (level, G) => {
        const list = mix(G, forLevel(pool, level, 5), 4, 1, 1) || mix(G, pool, 4, 1, 1);
        return { type: "multi", md: o.multi || "Welche Aussagen treffen zu?",
          options: list.map((s) => ({ md: s.md, correct: !!s.ok, why: s.why })),
          explain: why(list) || "Alle Aussagen treffen zu." };
      },
      spot: (pool, o) => (level, G) => {
        const list = mix(G, forLevel(pool, level, 5), 4, 3, 1) || mix(G, pool, 4, 3, 1);
        const answer = list.findIndex((s) => !s.ok);
        return { type: "spot", md: o.spot || "Genau eine Aussage ist falsch. Welche?",
          lines: list.map((s) => ({ md: s.md, why: s.why })), answer, explain: list[answer].why };
      },
      sort: (pool, o) => (level, G) => {
        const list = mix(G, forLevel(pool, level, 6), 5, 2, 2) || mix(G, pool, 5, 2, 2);
        const cats = o.cats || ["stimmt", "stimmt nicht"];
        return { type: "sort", md: o.sort || "Stimmt die Aussage? Ordne jede ein.", categories: cats,
          items: list.map((s) => ({ md: s.md, cat: s.ok ? cats[0] : cats[1] })), explain: why(list) };
      },
    };
    const pairs = {
      match: (pool, o) => (level, G) => {
        // four pairs whose left and right sides are all different, so the matching is unambiguous
        const list = [];
        for (const p of G.shuffle(forLevel(pool, level, 4)).concat(G.shuffle(pool))) {
          if (list.length >= 4) break;
          if (!list.some((q) => q.a === p.a || q.b === p.b)) list.push(p);
        }
        return { type: "match", md: o.match || "Ordne zu.", pairs: list.map((p) => [p.a, p.b]),
          explain: list.map((p) => p.a + ": " + p.b).join(". ") + "." };
      },
      choice: (pool, o) => (level, G) => {
        const p = G.pick(forLevel(pool, level, 1));
        const wrong = G.shuffle(pool.filter((q) => q.a !== p.a && q.b !== p.b)).map((q) => ({ md: q.b, why: "Das passt zu " + q.a + "." }));
        return { type: "choice", md: o.ask ? o.ask(p.a) : "Was passt zu " + p.a + "?",
          options: G.options({ md: p.b, why: p.why }, wrong), explain: p.why || p.a + ": " + p.b };
      },
      reverse: (pool, o) => (level, G) => {
        const p = G.pick(forLevel(pool, level, 1));
        const wrong = G.shuffle(pool.filter((q) => q.a !== p.a && q.b !== p.b)).map((q) => ({ md: q.a, why: q.a + ": " + q.b }));
        return { type: "choice", md: o.askBack ? o.askBack(p.b) : "Wozu passt: " + p.b,
          options: G.options({ md: p.a, why: p.why }, wrong), explain: p.why || p.a + ": " + p.b };
      },
    };
    const groups = {
      sort: (pool, o) => (level, G) => {
        const cats = o.cats;
        let list = G.shuffle(forLevel(pool, level, 6)).slice(0, o.n || 5);
        if (new Set(list.map((x) => x.cat)).size < 2) list = G.shuffle(pool).slice(0, o.n || 5);
        return { type: "sort", md: o.sort || "Ordne zu.", categories: cats.filter((c) => pool.some((x) => x.cat === c)),
          items: list.map((x) => ({ md: x.md, cat: x.cat })),
          explain: list.filter((x) => x.why).map((x) => x.why).join(" ") || list.map((x) => x.md + ": " + x.cat).join(". ") + "." };
      },
      choice: (pool, o) => (level, G) => {
        const x = G.pick(forLevel(pool, level, 1));
        const cats = o.cats.filter((c) => pool.some((y) => y.cat === c));
        return { type: "choice", md: o.ask ? o.ask(x.md) : x.md,
          options: cats.map((c) => ({ md: c, correct: c === x.cat, why: c === x.cat ? null : x.why || "Gehört zu " + x.cat + "." })),
          explain: x.why || x.md + ": " + x.cat };
      },
    };
    // proofs: [{ lv, kind, given, claim, idea, steps: [{ md, by, why }], distractors: [{ md, why }], flaw: { line, md, why } }]
    // One proof becomes six kinds of task: order (build it from blocks), gaps (fill gaps), justify (a reason for
    // every line), flaw (find the wrong line), strategy (which structure fits?), next (how does it go on?).
    // kind names the structure (KINDS, or o.kinds for other pools such as arguments), idea the key idea in one sentence.
    const KINDS = {
      direkt: "Direkter Beweis", kontraposition: "Beweis durch Kontraposition", widerspruch: "Widerspruchsbeweis",
      induktion: "Vollständige Induktion", faelle: "Fallunterscheidung", zwei: "Beide Richtungen zeigen",
      gegenbeispiel: "Gegenbeispiel angeben", konstruktion: "Beispiel konstruieren", abschaetzung: "Abschätzung mit ε",
    };
    const KIND_WHY = {
      direkt: "Ein direkter Beweis geht ohne Umweg von der Voraussetzung zur Behauptung.",
      kontraposition: "Kontraposition heißt: aus der Verneinung der Behauptung die Verneinung der Voraussetzung folgern.",
      widerspruch: "Ein Widerspruchsbeweis nimmt das Gegenteil der Behauptung an und führt es zu einem Widerspruch.",
      induktion: "Induktion braucht eine Aussage über alle natürlichen Zahlen, gezeigt mit Anfang und Schritt von n auf n + 1.",
      faelle: "Eine Fallunterscheidung zerlegt die Lage in Fälle, die zusammen alles abdecken.",
      zwei: "Bei einer Äquivalenz oder einer Gleichheit von Mengen zeigt man beide Richtungen einzeln.",
      gegenbeispiel: "Ein Gegenbeispiel widerlegt eine Allaussage; eine Aussage beweisen kann es nicht.",
      konstruktion: "Eine Existenzaussage zeigt man am einfachsten mit einem konkreten Beispiel.",
      abschaetzung: "Grenzwert- und Stetigkeitsbeweise schätzen einen Abstand gegen ein beliebig kleines ε ab.",
    };
    const CONFUSE = { direkt: ["abschaetzung", "konstruktion"], abschaetzung: ["direkt"], konstruktion: ["direkt"], zwei: ["direkt"], faelle: ["direkt"] };
    const headMd = (p) => (p.given ? "**Voraussetzung:** " + p.given + "\n\n" : "") + (p.claim ? "**Behauptung:** " + p.claim : "");
    const proofExplain = (p, o) => p.explain || ((o.kinds || KINDS)[p.kind] ? (o.kinds || KINDS)[p.kind] + ". " : "") + (p.idea || "");
    const plain = (list) => list.map((s) => ({ md: s.md }));
    const proofs = {
      order: (pool, o) => (level, G) => {
        const p = G.pick(forLevel(pool, level, 1));
        return { type: "proof", md: o.order || "Baue den Beweis aus den Bausteinen.", given: p.given, claim: p.claim, hint: p.idea,
          steps: plain(p.steps), distractors: G.pickN(p.distractors || [], level <= 1 ? 0 : level === 2 ? 1 : 2), explain: proofExplain(p, o) };
      },
      gaps: (pool, o) => (level, G) => {
        const p = G.pick(forLevel(pool, level, 1));
        const k = Math.max(1, Math.min(p.steps.length - 1, level <= 2 ? 2 : 3));
        const gaps = G.pickN(p.steps.map((s, i) => i), k).sort((a, b) => a - b);
        return { type: "proof", mode: "gaps", md: o.gaps || "Im Beweis fehlen Zeilen. Fülle die Lücken.", given: p.given, claim: p.claim, hint: p.idea,
          steps: plain(p.steps), gaps, distractors: G.pickN(p.distractors || [], level >= 3 ? 2 : 1), explain: proofExplain(p, o) };
      },
      justify: (pool, o) => (level, G) => {
        const ok = (q) => q.steps.filter((s) => s.by).length >= 2;
        const near = forLevel(pool, level, 1).filter(ok);
        const p = G.pick(near.length ? near : pool.filter(ok));
        const own = new Set(p.steps.map((s) => s.by).filter(Boolean));
        const extra = G.pickN((o.reasons || []).filter((r) => !own.has(r)), level >= 3 ? 2 : 1);
        return { type: "proof", mode: "justify", md: o.justify || "Der Beweis steht da. Wähle für jede Zeile die Begründung.", given: p.given, claim: p.claim,
          steps: p.steps.map((s) => ({ md: s.md, by: s.by, why: s.why })), reasons: extra, explain: proofExplain(p, o) };
      },
      flaw: (pool, o) => (level, G) => {
        const near = forLevel(pool, level, 1).filter((q) => q.flaw);
        const p = G.pick(near.length ? near : pool.filter((q) => q.flaw));
        const f = p.flaw;
        return { type: "spot", md: (o.flaw || "In diesem Beweis steckt genau ein Fehler. In welcher Zeile?") + "\n\n" + headMd(p),
          lines: p.steps.map((s, i) => (i === f.line ? { md: f.md, why: f.why } : { md: s.md, why: s.why || "Diese Zeile stimmt." })),
          answer: f.line, explain: f.why + " Richtig wäre: " + p.steps[f.line].md };
      },
      strategy: (pool, o) => (level, G) => {
        const kinds = o.kinds || KINDS, why = o.kindWhy || KIND_WHY;
        const near = forLevel(pool, level, 1).filter((q) => kinds[q.kind]);
        const p = G.pick(near.length ? near : pool.filter((q) => kinds[q.kind]));
        const avoid = new Set([p.kind].concat((o.confuse || CONFUSE)[p.kind] || []));
        const wrong = G.shuffle(Object.keys(kinds).filter((k) => !avoid.has(k))).map((k) => ({ md: kinds[k], why: why[k] || null }));
        return { type: "choice", md: (o.strategy || "Welcher Aufbau passt am besten?") + "\n\n" + headMd(p),
          options: G.options({ md: kinds[p.kind], why: p.idea }, wrong), explain: kinds[p.kind] + ". " + (p.idea || "") };
      },
      next: (pool, o) => (level, G) => {
        const ok = (q) => q.steps.length >= 3 && (q.distractors || []).length >= 2;
        const near = forLevel(pool, level, 1).filter(ok);
        const p = G.pick(near.length ? near : pool.filter(ok));
        const k = G.int(1, p.steps.length - 1);
        const shown = p.steps.slice(0, k).map((s, i) => i + 1 + ". " + s.md).join("\n");
        const wrong = G.shuffle(p.distractors).map((d) => ({ md: d.md, why: d.why }));
        // a line from further down: true, but it needs the missing step first
        if (level >= 3 && k + 2 <= p.steps.length - 1) wrong.splice(1, 0, { md: p.steps[k + 2].md, why: "Diese Zeile kommt später, sie braucht den Schritt davor." });
        const right = p.steps[k];
        return { type: "choice", md: (o.next || "Wie geht der Beweis weiter?") + "\n\n" + headMd(p) + "\n\n" + shown,
          options: G.options({ md: right.md, why: right.why }, wrong), explain: "Zeile " + (k + 1) + ": " + right.md + (right.why ? " " + right.why : "") };
      },
    };
    const lib = { statements, pairs, groups, proofs };
    function build(kind, pool, plan, o) {
      const out = {};
      for (const lv of Object.keys(plan)) out[lv] = plan[lv].map((f) => lib[kind][f](pool, o || {}));
      return out;
    }
    return {
      statements: (pool, plan, o) => build("statements", pool, plan, o),
      pairs: (pool, plan, o) => build("pairs", pool, plan, o),
      groups: (pool, plan, o) => build("groups", pool, plan, o),
      proofs: (pool, plan, o) => build("proofs", pool, plan, o),
      proofKinds: KINDS,
    };
  })();

  function gcd(a, b) { a = Math.abs(a); b = Math.abs(b); while (b) [a, b] = [b, a % b]; return a || 1; }

  /** Helpers handed to generators: random numbers from the step's seed and number formatting. */
  function genKit(r) {
    const G = {
      r,
      int: (a, b) => a + Math.floor(r() * (b - a + 1)),
      pick: (arr) => arr[Math.floor(r() * arr.length)],
      chance: (p) => r() < p,
      sign: () => (r() < 0.5 ? -1 : 1),
      shuffle(arr) {
        const a = arr.slice();
        for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
        return a;
      },
      pickN: (arr, n) => G.shuffle(arr).slice(0, n),
      gcd,
      round: (x, d) => { const f = Math.pow(10, d == null ? 4 : d); return Math.round(x * f) / f; },
      fact(n) { let f = 1; for (let i = 2; i <= n; i++) f *= i; return f; },
      binom(n, k) { if (k < 0 || k > n) return 0; k = Math.min(k, n - k); let c = 1; for (let i = 1; i <= k; i++) c = (c * (n - k + i)) / i; return Math.round(c); },
      /** Number for running text: decimal comma, real minus sign. */
      fmt(x, d) {
        if (!isFinite(x)) return x > 0 ? "∞" : "−∞";
        const s = new Intl.NumberFormat("de-DE", { maximumFractionDigits: d == null ? 4 : d, useGrouping: Math.abs(x) >= 10000 }).format(Math.abs(x) < 1e-12 ? 0 : x);
        return s.replace("-", "−");
      },
      /** Number inside $…$: decimal comma as {,}. */
      tex(x, d) {
        if (!isFinite(x)) return x > 0 ? "\\infty" : "-\\infty";
        const s = new Intl.NumberFormat("en-US", { maximumFractionDigits: d == null ? 4 : d, useGrouping: false }).format(Math.abs(x) < 1e-12 ? 0 : x);
        return s.replace(".", "{,}");
      },
      /** Reduced fraction p/q in TeX (\tfrac, or an integer). */
      frac(p, q, big) {
        if (q < 0) { p = -p; q = -q; }
        const g = gcd(p, q);
        p /= g; q /= g;
        if (q === 1) return String(p);
        return (p < 0 ? "-" : "") + (big ? "\\frac{" : "\\tfrac{") + Math.abs(p) + "}{" + q + "}";
      },
      /** Signed term for sums: "+ 3", "- 2". */
      term(c, d) { return (c < 0 ? "- " : "+ ") + G.tex(Math.abs(c), d); },
      /** Choice options: the correct answer and distinct distractors, each with an optional reason. */
      options(correct, wrong) {
        const seen = new Set([String(correct.md)]);
        const out = [Object.assign({ correct: true }, correct)];
        for (const w of wrong) {
          if (out.length >= 4) break;
          if (!w || seen.has(String(w.md))) continue;
          seen.add(String(w.md));
          out.push(w);
        }
        return out;
      },
    };
    return G;
  }
  LW.genKit = genKit;

  /** Makes a concrete step from a "gen" step; null if the generator is missing. */
  function realize(step, seedStr) {
    const def = LW.generators[step.gen];
    if (!def) return null;
    const asked = clampLevel(step.level || (step.params && step.params.level) || 1);
    const G = genKit(rng(hash(seedStr)));
    const params = step.params || {};
    // The generator's own make() weighs like three entries (per kind it draws from), a template too, a fixed task like one.
    const ext = LW.extensions[step.gen] || {};
    const level = asked === 5 && !def.meister && !(ext[5] || []).length ? 4 : asked;
    const extra = ext[level] || [];
    let made = null;
    if (extra.length && !params.noExtend) {
      const own = (ext.replace && ext.replace[level]) || (level === 5 && !def.meister) ? 0 : 3 * (ext.own || 1);
      let total = own;
      for (const x of extra) total += typeof x === "function" ? 3 : 1;
      let t = G.r() * total;
      if (t >= own) {
        t -= own;
        for (const x of extra) {
          const w = typeof x === "function" ? 3 : 1;
          if (t < w) { made = typeof x === "function" ? x(level, G, params) : JSON.parse(JSON.stringify(x)); break; }
          t -= w;
        }
      }
    }
    if (!made) made = def.make(level, G, params) || {};
    return Object.assign({}, made, {
      id: step.id, lessonId: step.lessonId, lessonTitle: step.lessonTitle, from: step.from,
      topicId: step.topicId, courseId: step.courseId,
      level, gen: step.gen, genSource: step, review: step.review,
      label: step.label || made.label || def.title || LABELS[made.type],
    });
  }
  LW.realize = realize;

  function shell(step, ctx) {
    const label = step.label || LABELS[step.type] || "Schritt";
    const card = el("section", { class: "lw-step", "data-type": step.type, "data-id": step.id });
    card.style.scrollMarginTop = "calc(var(--inset-top) + 8px)";
    const head = el("div", { class: "lw-step-label" }, [el("span", { class: "dot" }), el("span", { text: label })]);
    if (step.level) head.append(levelChip(step.level));
    card.append(head);
    if (step.from && (ctx.mode === "review" || ctx.mode === "mix")) card.append(el("div", { class: "lw-subtitle", style: "margin:-4px 0 8px;font-size:0.82em", text: step.from }));
    if (step.md) card.append(mdEl(step.md));
    // after the renderer has added options and inputs; a timer also runs when the page is in the background
    if (step.lang === "en") { card.classList.add("lang-en"); setTimeout(() => glossify(card), 0); }
    if (step.image) {
      const img = el("img", { src: ctx.asset(step.image), alt: step.alt || "", class: "lw-step-img" });
      // a graphic from the vault shows once the vault is connected; until then a short note stands in its place
      if (/^vault:/i.test(step.image)) img.addEventListener("error", () => img.replaceWith(el("div", { class: "lw-vault-missing", text: "Hier steht eine Grafik aus deinem Vault. Sie erscheint, sobald der Vault in den Einstellungen verbunden ist." })));
      // diagrams follow light and dark mode (graphics.js); "imageFit": false keeps a graphic as it is
      if (window.GraphicFit && step.imageFit !== false) window.GraphicFit.fit(img);
      card.append(img);
      if (step.caption) card.append(el("div", { class: "lw-step-caption lw-md", html: md(step.caption) }));
    }
    // a bar or line chart as data of a task: { type: "bar" | "line", labels, series: [{ title, data }] }
    if (step.chart) card.append(chartEl(step.chart));
    // a drawing made by a generator (trusted code, never lesson text): step.svg, and option.svg with option.md as its description
    if (step.svg) card.append(el("figure", { class: "lw-task-fig", style: "margin:12px 0", html: step.svg }));
    return card;
  }

  // ------------------------------------------------------------------ glossary for tasks in English
  // LW.glossary maps English terms (lower case) to German; generators and lessons with lang "en" get them marked.
  LW.glossary = LW.glossary || {};
  function glossify(root) {
    const terms = Object.keys(LW.glossary).sort((a, b) => b.length - a.length);
    if (!terms.length) return;
    const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const re = new RegExp("\\b(" + terms.map(esc).join("|") + ")\\b", "gi");
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode: (n) => (n.parentElement && n.parentElement.closest(".katex, .lw-gloss, .lw-option, .lw-feedback, .why, .lw-step-label") ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT),
    });
    const nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    nodes.forEach((n) => {
      const s = n.nodeValue;
      re.lastIndex = 0;
      if (!re.test(s)) return;
      re.lastIndex = 0;
      const frag = document.createDocumentFragment();
      let last = 0, m;
      while ((m = re.exec(s))) {
        frag.append(document.createTextNode(s.slice(last, m.index)));
        const de = LW.glossary[m[1].toLowerCase()];
        const span = el("span", { class: "lw-gloss", role: "button", tabindex: "0", "aria-label": m[1] + ", deutsch: " + de, text: m[1] });
        span.addEventListener("click", (e) => {
          e.stopPropagation();
          e.preventDefault();
          const open = span.querySelector(".lw-gloss-tip");
          document.querySelectorAll(".lw-gloss-tip").forEach((x) => x.remove());
          if (!open) span.append(el("span", { class: "lw-gloss-tip", text: de }));
        });
        frag.append(span);
        last = m.index + m[0].length;
      }
      frag.append(document.createTextNode(s.slice(last)));
      n.parentNode.replaceChild(frag, n);
    });
  }
  LW.glossify = glossify;

  function feedbackBox() {
    const box = el("div", { class: "lw-feedback", role: "status", "aria-live": "polite" });
    return {
      el: box,
      show(ok, title, body) {
        box.className = "lw-feedback show " + (ok ? "ok" : "no");
        box.innerHTML = "";
        box.append(el("div", { class: "fb-title", text: title }));
        if (body) box.append(mdEl(body));
      },
      hide() { box.className = "lw-feedback"; },
    };
  }

  // ------------------------------------------------------------------ help in stages
  // »Tipp«: first the hints (step.hints, or step.hint), then the solution path one step at a time (step.way, or the
  // sentences of step.explain). Using the solution path counts the task as solved with help, not at the first try.

  const ABBR = /(?:^|\s)(?:z\. ?B|d\. ?h|u\. ?a|bzw|ca|vgl|Nr|Abb|Bsp|usw|etc|evtl|ggf|inkl|Mio|Mrd|Std|Prof|Dr|Jh|St)\.$/;
  /** Sentences of a Markdown text; formulas stay whole, abbreviations and numbering do not end a sentence. */
  function splitSentences(text) {
    const out = [];
    for (const para of String(text || "").trim().split(/\n{2,}/)) {
      const keep = [];
      const prot = para.replace(/\$\$[\s\S]+?\$\$|\$[^$\n]+\$/g, (m) => "\u0002" + (keep.push(m) - 1) + "\u0003");
      const restore = (p) => p.replace(/\u0002(\d+)\u0003/g, (x, k) => keep[+k]);
      const re = /[.!?](?=\s+[A-ZÄÖÜ\u0002(„»])/g;
      let start = 0, m;
      while ((m = re.exec(prot))) {
        const piece = prot.slice(start, m.index + 1).trim();
        // "z. B.", "d. h.": a single letter with a dot never ends a sentence; neither does "3." as in "am 3. Mai"
        if (ABBR.test(piece) || /(?:^|\s)[a-zäöüA-ZÄÖÜ]\.$/.test(piece) || /(?:^|\s)\d+\.$/.test(piece)) continue;
        out.push(restore(piece));
        start = m.index + 1;
      }
      const rest = prot.slice(start).trim();
      if (rest) out.push(restore(rest));
    }
    return out;
  }
  LW.splitSentences = splitSentences;

  function hintButton(step, card) {
    if (S.mode === "exam") return;
    const hints = [].concat(step.hints || (step.hint ? [step.hint] : [])).filter(Boolean);
    let way = Array.isArray(step.way) && step.way.length ? step.way : null;
    if (!way && step.explain && step.type !== "reveal") {
      const parts = splitSentences(step.explain);
      if (parts.length >= 2) way = parts;
    }
    const items = hints.map((h, k) => ({ kind: "hint", md: h, label: hints.length > 1 ? "Tipp " + (k + 1) : "Tipp" }))
      .concat((way || []).map((w, k) => ({ kind: "way", md: w, label: "Lösungsweg, Schritt " + (k + 1) + " von " + way.length })));
    if (!items.length) return;
    const box = el("div", { class: "lw-help" });
    const b = el("button", { class: "lw-hint-btn", type: "button" });
    let shown = 0;
    const label = () => {
      const next = items[shown];
      if (!next) return "";
      if (next.kind === "hint") return shown === 0 ? "Tipp anzeigen" : "Noch ein Tipp";
      return items[shown - 1] && items[shown - 1].kind === "way" ? "Nächster Schritt" : "Lösungsweg Schritt für Schritt";
    };
    b.textContent = label();
    const open = (quiet) => {
      const it = items[shown];
      if (!it) return;
      box.append(el("div", { class: "lw-help-item " + it.kind }, [el("div", { class: "lw-help-label", text: it.label }), mdEl(it.md)]));
      shown += 1;
      if (it.kind === "way") S.helped = true;
      if (it.kind === "hint") S.hints = (S.hints || 0) + 1;
      if (shown >= items.length) b.remove(); else b.textContent = label();
      // a puzzle remembers its hints at once (they halve the points), and the solution button may appear now
      if (S.mode === "puzzle" && !quiet) { puzzlePost(false); announce(); }
    };
    b.addEventListener("click", () => open(false));
    card.append(b, box);
    // a puzzle opened again shows the hints that were already read
    for (let k = 0; k < Math.min(step.hintsOpen || 0, hints.length); k++) open(true);
  }

  // ------------------------------------------------------------------ math keys
  // iOS offers only digits and a comma for inputmode="decimal". The app (from version 1.1) puts minus, plus, slash and
  // friends right on the keyboard and calls LW.insertText. Every numeric field still gets the same keys as a row; it
  // is hidden while the keyboard bar works (theme.nativeKeys) and comes back when the app reports that it does not.

  const MATH_KEYS = [["−", "-", "minus"], ["+", "+", "plus"], ["/", "/", "geteilt durch"], ["^", "^", "hoch"], ["√", "√", "Wurzel"],
    ["(", "(", "Klammer auf"], [")", ")", "Klammer zu"], ["π", "π", "pi"]];
  function insertAtCaret(input, text) {
    if (!input || input.readOnly || input.disabled) return;
    const s = input.selectionStart != null ? input.selectionStart : input.value.length;
    const e = input.selectionEnd != null ? input.selectionEnd : s;
    input.value = input.value.slice(0, s) + text + input.value.slice(e);
    const pos = s + text.length;
    try { input.setSelectionRange(pos, pos); } catch (err) { /* number inputs have no selection */ }
    input.dispatchEvent(new Event("input", { bubbles: true }));
  }
  /** Called by the native keyboard bar: inserts into the focused field. */
  LW.insertText = function (text) {
    const a = document.activeElement;
    if (a && a.tagName === "INPUT") insertAtCaret(a, String(text));
    return 0;
  };
  // the field the learner typed in last, for the calculator of the app
  let lastField = null;
  document.addEventListener("focusin", (e) => { if (e.target && e.target.tagName === "INPUT") lastField = e.target; });
  /** The calculator of the app puts its result into an answer field of the current step: the field used last,
   *  otherwise the first empty one. The keyboard stays closed. Returns 1 if a field took the value. */
  LW.fillAnswer = function (text) {
    const root = S.inst && S.inst.el;
    if (!root || S.phase !== "answering") return 0;
    const fields = [...root.querySelectorAll("input")].filter((f) => /^(text|search|number|)$/i.test(f.getAttribute("type") || "") && !f.readOnly && !f.disabled);
    if (!fields.length) return 0;
    const target = fields.includes(lastField) ? lastField : fields.find((f) => !f.value) || fields[0];
    target.value = String(text);
    target.dispatchEvent(new Event("input", { bubbles: true }));
    target.classList.add("lw-filled");
    setTimeout(() => target.classList.remove("lw-filled"), 900);
    target.scrollIntoView({ behavior: reduceMotion() ? "auto" : "smooth", block: "center" });
    return 1;
  };
  /** A row of math keys for one or more fields; it acts on the field that had the focus last. */
  function mathKeyRow(inputs) {
    let target = inputs[0];
    inputs.forEach((inp) => inp.addEventListener("focus", () => { target = inp; }));
    const row = el("div", { class: "lw-keyrow", role: "toolbar", "aria-label": "Rechenzeichen" });
    MATH_KEYS.forEach(([label, ins, name]) => {
      const b = el("button", { type: "button", class: "lw-key", text: label, "aria-label": name });
      // pointerdown with preventDefault keeps the focus, so the keyboard stays open
      b.addEventListener("pointerdown", (e) => { e.preventDefault(); insertAtCaret(target, ins); target.focus(); });
      b.addEventListener("click", (e) => e.preventDefault());
      row.append(b);
    });
    return row;
  }

  const R = {};

  R.text = function (step, ctx) {
    const card = shell(step, ctx);
    return { el: card, question: false };
  };

  R.summary = function (step, ctx) {
    const card = shell(step, ctx);
    card.classList.add("lw-summary");
    if (step.points) card.append(el("ol", null, step.points.map((p) => el("li", { class: "lw-md", html: md(p) }))));
    return { el: card, question: false };
  };

  function choiceLike(step, ctx, multi) {
    const card = shell(step, ctx);
    const fb = feedbackBox();
    let opts = (step.options || []).map((o, idx) => (typeof o === "string" ? { md: o, idx } : Object.assign({ idx }, o)));
    if (step.shuffle !== false) {
      const fixed = opts.filter((o) => o.fixed);
      opts = shuffled(opts.filter((o) => !o.fixed), ctx.seed + step.id).concat(fixed);
    }
    const wrap = el("div", { class: "lw-options" + (step.columns === 2 ? " cols-2" : ""), role: multi ? "group" : "radiogroup" });
    const selected = new Set();
    const buttons = opts.map((o, i) => {
      const b = el("button", { class: "lw-option" + (multi ? " multi" : ""), type: "button", role: multi ? "checkbox" : "radio", "aria-checked": "false" });
      const mark = el("span", { class: "mark", text: multi ? "" : String.fromCharCode(65 + i) });
      const body = el("span", { class: "body" }, [o.svg ? el("span", { role: "img", "aria-label": o.md, style: "display:block", html: o.svg }) : mdEl(o.md)]);
      if (o.why) body.append(el("div", { class: "why lw-md", html: md(o.why) }));
      b.append(mark, body);
      b.addEventListener("click", () => {
        if (state.locked) return;
        if (multi) {
          if (selected.has(o.idx)) selected.delete(o.idx); else selected.add(o.idx);
        } else {
          selected.clear(); selected.add(o.idx);
        }
        buttons.forEach((bb, k) => {
          const on = selected.has(opts[k].idx);
          bb.classList.toggle("selected", on);
          bb.setAttribute("aria-checked", on ? "true" : "false");
          bb.classList.remove("wrong", "correct", "show-why");
        });
        fb.hide();
        ctx.changed();
      });
      wrap.append(b);
      return b;
    });
    card.append(wrap);
    hintButton(step, card);
    card.append(fb.el);
    const state = { locked: false };
    const isCorrect = (o) => !!o.correct;

    return {
      el: card,
      question: true,
      canCheck: () => selected.size > 0,
      check() {
        const right = opts.filter(isCorrect).map((o) => o.idx);
        const ok = right.length === selected.size && right.every((x) => selected.has(x));
        buttons.forEach((b, k) => {
          const o = opts[k];
          b.classList.remove("selected");
          if (selected.has(o.idx)) {
            b.classList.add(isCorrect(o) ? "correct" : "wrong");
            b.querySelector(".mark").innerHTML = isCorrect(o) ? ICON_CHECK : ICON_CROSS;
            if (o.why) b.classList.add("show-why");
          }
        });
        if (ok) fb.show(true, step.correctTitle || "Richtig", step.explain);
        else {
          const chosenWhy = opts.filter((o) => selected.has(o.idx) && !isCorrect(o) && o.why).length > 0;
          fb.show(false, "Nicht ganz", step.wrong || (chosenWhy ? "" : multi ? "Prüfe jede Aussage einzeln." : "Überlege noch einmal."));
        }
        return { correct: ok };
      },
      reveal() {
        buttons.forEach((b, k) => {
          const o = opts[k];
          b.classList.remove("selected");
          if (isCorrect(o)) {
            b.classList.add(selected.has(o.idx) ? "correct" : "missed");
            b.querySelector(".mark").innerHTML = ICON_CHECK;
          }
          if (o.why) b.classList.add("show-why");
        });
        fb.show(true, "Lösung", step.explain);
      },
      lock() { state.locked = true; buttons.forEach((b) => b.setAttribute("disabled", "")); },
    };
  }

  R.choice = (step, ctx) => choiceLike(step, ctx, false);
  R.multi = (step, ctx) => choiceLike(step, ctx, true);
  R.truefalse = function (step, ctx) {
    const s = Object.assign({}, step, {
      shuffle: false, columns: 2,
      options: [
        { md: step.trueLabel || "Wahr", correct: step.answer === true, why: step.answer === true ? null : step.whyNot },
        { md: step.falseLabel || "Falsch", correct: step.answer === false, why: step.answer === false ? null : step.whyNot },
      ],
    });
    return choiceLike(s, ctx, false);
  };

  R.numeric = function (step, ctx) {
    const card = shell(step, ctx);
    const fb = feedbackBox();
    const input = el("input", { class: "lw-input", type: "text", inputmode: "decimal", autocomplete: "off", autocorrect: "off", spellcheck: "false", placeholder: step.placeholder || "Zahl eingeben" });
    const row = el("div", { class: "lw-input-row" }, [step.prefix ? el("span", { class: "lw-md", html: md(step.prefix) }) : null, input, step.unit ? el("span", { class: "lw-unit", html: md(step.unit) }) : null]);
    // the keys sit above the field, so they stay visible when the keyboard pushes the field up
    const keys = mathKeyRow([input]);
    if (keys) card.append(keys);
    card.append(row);
    hintButton(step, card);
    card.append(fb.el);
    let locked = false;
    input.addEventListener("input", () => { input.classList.remove("wrong", "correct"); fb.hide(); ctx.changed(); });
    input.addEventListener("keydown", (e) => { if (e.key === "Enter") { input.blur(); ctx.primaryFromPage(); } });
    const answers = [].concat(step.answer);
    return {
      el: card,
      question: true,
      canCheck: () => !locked && input.value.trim() !== "",
      check() {
        const v = parseNumber(input.value);
        if (isNaN(v)) { fb.show(false, "Keine Zahl erkannt", "Schreibe zum Beispiel `0,5`, `1/2` oder `sqrt(2)`."); input.classList.add("wrong"); return { correct: false, invalid: true }; }
        const ok = answers.some((a) => {
          const target = typeof a === "number" ? a : parseNumber(a);
          const tol = step.tolerance != null ? step.tolerance : 1e-6 * Math.max(1, Math.abs(target));
          return Math.abs(v - target) <= tol;
        });
        input.classList.add(ok ? "correct" : "wrong");
        if (ok) fb.show(true, "Richtig", step.explain);
        else fb.show(false, "Nicht ganz", step.wrong || "Rechne noch einmal nach.");
        // entered: the number entered, kept with a wrong task in the mistake log (video proof)
        return { correct: ok, entered: v };
      },
      reveal() {
        const a = answers[0];
        input.value = step.answerText || (typeof a === "number" ? String(a).replace(".", ",") : a);
        input.classList.remove("wrong"); input.classList.add("correct");
        fb.show(true, "Lösung", step.explain);
      },
      lock() { locked = true; input.setAttribute("readonly", ""); },
    };
  }

  R.cloze = function (step, ctx) {
    const card = shell(Object.assign({}, step, { md: null }), ctx);
    const fb = feedbackBox();
    const blanks = step.blanks || [];
    const inputs = [];
    // "Text {{0}} mehr Text {{1}}": the markers become inputs, the rest is Markdown.
    const holder = el("div", { class: "lw-md" });
    const parts = String(step.md || "").split(/\{\{(\d+)\}\}/);
    let html = "";
    for (let i = 0; i < parts.length; i++) html += i % 2 === 0 ? parts[i] : "\u0001" + parts[i] + "\u0001";
    holder.innerHTML = md(html).replace(/\u0001(\d+)\u0001/g, (m, k) => '<span data-blank="' + k + '"></span>');
    holder.querySelectorAll("[data-blank]").forEach((span) => {
      const k = +span.getAttribute("data-blank");
      const b = blanks[k] || {};
      const inp = el("input", { class: "lw-input blank", type: "text", autocomplete: "off", autocorrect: "off", autocapitalize: "off", spellcheck: "false", placeholder: b.placeholder || "", inputmode: b.numeric ? "decimal" : "text", "aria-label": "Lücke " + (k + 1) });
      inp.addEventListener("input", () => { inp.classList.remove("wrong", "correct"); fb.hide(); ctx.changed(); });
      inputs[k] = inp;
      span.replaceWith(inp);
    });
    const numericInputs = inputs.filter((inp, k) => inp && (blanks[k] || {}).numeric);
    const keys = numericInputs.length ? mathKeyRow(numericInputs) : null;
    if (keys) card.append(keys);
    card.append(holder);
    hintButton(step, card);
    card.append(fb.el);
    let locked = false;
    const okFor = (k, value) => {
      const b = blanks[k] || {};
      if (b.numeric) {
        const v = parseNumber(value);
        return [].concat(b.accept).some((a) => Math.abs(v - (typeof a === "number" ? a : parseNumber(a))) <= (b.tolerance || 1e-6));
      }
      if (b.regex) return new RegExp(b.regex, "i").test(value.trim());
      return [].concat(b.accept || []).some((a) => normText(a) === normText(value));
    };
    return {
      el: card,
      question: true,
      canCheck: () => !locked && inputs.every((i) => i && i.value.trim() !== ""),
      check() {
        let all = true;
        inputs.forEach((inp, k) => { const ok = okFor(k, inp.value); all = all && ok; inp.classList.add(ok ? "correct" : "wrong"); });
        if (all) fb.show(true, "Richtig", step.explain);
        else fb.show(false, "Nicht ganz", step.wrong || "Die rot markierten Lücken stimmen noch nicht.");
        return { correct: all };
      },
      reveal() {
        inputs.forEach((inp, k) => { const a = [].concat((blanks[k] || {}).accept)[0]; inp.value = a == null ? "" : String(a); inp.classList.remove("wrong"); inp.classList.add("correct"); });
        fb.show(true, "Lösung", step.explain);
      },
      lock() { locked = true; inputs.forEach((i) => i.setAttribute("readonly", "")); },
    };
  };

  R.order = function (step, ctx) {
    const card = shell(step, ctx);
    const fb = feedbackBox();
    const items = (step.items || []).map((t, idx) => ({ md: typeof t === "string" ? t : t.md, idx }));
    const pool = el("div", { class: "lw-order-pool" });
    const target = el("div", { class: "lw-order-target", "data-placeholder": step.placeholder || "Tippe die Schritte in der richtigen Reihenfolge an" });
    let seq = [];
    let locked = false;
    const chips = new Map();
    const render = () => {
      target.innerHTML = "";
      seq.forEach((idx, pos) => {
        const it = items[idx];
        const c = el("button", { class: "lw-chip", type: "button" }, [el("span", { class: "n", text: String(pos + 1) }), el("span", { class: "body lw-md", html: md(it.md) })]);
        c.addEventListener("click", () => { if (locked) return; seq.splice(pos, 1); render(); fb.hide(); ctx.changed(); });
        target.append(c);
      });
      chips.forEach((c, idx) => c.classList.toggle("used", seq.includes(idx)));
    };
    shuffled(items, ctx.seed + step.id).forEach((it) => {
      const c = el("button", { class: "lw-chip", type: "button" }, [el("span", { class: "body lw-md", html: md(it.md) })]);
      c.addEventListener("click", () => { if (locked || seq.includes(it.idx)) return; seq.push(it.idx); render(); fb.hide(); ctx.changed(); });
      chips.set(it.idx, c);
      pool.append(c);
    });
    card.append(target, el("div", { style: "height:10px" }), pool);
    hintButton(step, card);
    card.append(fb.el);
    render();
    return {
      el: card,
      question: true,
      canCheck: () => !locked && seq.length === items.length,
      check() {
        const ok = seq.every((idx, pos) => idx === pos);
        Array.from(target.children).forEach((c, pos) => c.classList.add(seq[pos] === pos ? "correct" : "wrong"));
        if (ok) fb.show(true, "Richtig", step.explain);
        else fb.show(false, "Nicht ganz", step.wrong || "Die rot markierten Schritte stehen noch an der falschen Stelle. Tippe sie an, um sie zurückzulegen.");
        return { correct: ok };
      },
      reveal() {
        seq = items.map((it) => it.idx); render();
        Array.from(target.children).forEach((c) => c.classList.add("correct"));
        fb.show(true, "Lösung", step.explain);
      },
      lock() { locked = true; },
    };
  };

  R.match = function (step, ctx) {
    const card = shell(step, ctx);
    const fb = feedbackBox();
    const pairs = step.pairs || [];
    const colors = ["#5e5ce6", "#ff9500", "#30b0c7", "#ff2d55", "#34c759", "#af52de", "#a2845e", "#007aff"];
    const leftCol = el("div", { class: "col" });
    const rightCol = el("div", { class: "col" });
    const link = new Map(); // left index -> right index
    let pickedLeft = null;
    let pickedRight = null;
    let locked = false;
    const leftChips = pairs.map((p, i) => {
      const c = el("button", { class: "lw-chip", type: "button" }, [el("span", { class: "tag" }), el("span", { class: "body lw-md", html: md(p[0]) })]);
      c.addEventListener("click", () => pick("L", i));
      leftCol.append(c);
      return c;
    });
    const rightOrder = shuffled(pairs.map((p, i) => i), ctx.seed + step.id);
    const rightChips = [];
    rightOrder.forEach((ri) => {
      const c = el("button", { class: "lw-chip", type: "button" }, [el("span", { class: "tag" }), el("span", { class: "body lw-md", html: md(pairs[ri][1]) })]);
      c.addEventListener("click", () => pick("R", ri));
      rightChips[ri] = c;
      rightCol.append(c);
    });
    function paint() {
      let n = 0;
      const colorOf = new Map();
      link.forEach((r, l) => colorOf.set(l, colors[n++ % colors.length]));
      leftChips.forEach((c, i) => {
        const tag = c.querySelector(".tag");
        const col = colorOf.get(i);
        c.classList.toggle("paired", col != null);
        c.classList.toggle("picked", pickedLeft === i);
        tag.style.background = col || "transparent";
        tag.style.border = col ? "0" : "1.5px solid var(--label-3)";
      });
      rightChips.forEach((c, ri) => {
        const tag = c.querySelector(".tag");
        let col = null;
        link.forEach((r, l) => { if (r === ri) col = colorOf.get(l); });
        c.classList.toggle("paired", col != null);
        c.classList.toggle("picked", pickedRight === ri);
        tag.style.background = col || "transparent";
        tag.style.border = col ? "0" : "1.5px solid var(--label-3)";
      });
    }
    function pick(side, i) {
      if (locked) return;
      fb.hide();
      leftChips.concat(rightChips).forEach((c) => c && c.classList.remove("correct", "wrong"));
      if (side === "L") {
        if (link.has(i)) { link.delete(i); pickedLeft = null; }
        else pickedLeft = pickedLeft === i ? null : i;
      } else {
        let owner = null;
        link.forEach((r, l) => { if (r === i) owner = l; });
        if (owner != null) { link.delete(owner); pickedRight = null; }
        else pickedRight = pickedRight === i ? null : i;
      }
      if (pickedLeft != null && pickedRight != null) { link.set(pickedLeft, pickedRight); pickedLeft = pickedRight = null; }
      paint();
      ctx.changed();
    }
    card.append(el("div", { class: "lw-match" }, [leftCol, rightCol]));
    hintButton(step, card);
    card.append(fb.el);
    paint();
    return {
      el: card,
      question: true,
      canCheck: () => !locked && link.size === pairs.length,
      check() {
        let ok = true;
        link.forEach((r, l) => {
          const good = r === l;
          ok = ok && good;
          leftChips[l].classList.add(good ? "correct" : "wrong");
          rightChips[r].classList.add(good ? "correct" : "wrong");
        });
        if (ok) fb.show(true, "Richtig", step.explain);
        else fb.show(false, "Nicht ganz", step.wrong || "Die rot markierten Paare passen nicht. Tippe ein Paar an, um es zu lösen.");
        return { correct: ok };
      },
      reveal() {
        link.clear(); pairs.forEach((p, i) => link.set(i, i)); paint();
        leftChips.concat(rightChips).forEach((c) => c.classList.add("correct"));
        fb.show(true, "Lösung", step.explain);
      },
      lock() { locked = true; },
    };
  };

  R.sort = function (step, ctx) {
    const card = shell(step, ctx);
    const fb = feedbackBox();
    const cats = step.categories || [];
    const items = shuffled((step.items || []).map((it, idx) => ({ md: it.md, cat: it.cat, idx })), ctx.seed + step.id);
    const chosen = new Map();
    let locked = false;
    const rows = items.map((it) => {
      const row = el("div", { class: "lw-sort-row" }, [mdEl(it.md)]);
      const btns = el("div", { class: "lw-sort-btns", role: "radiogroup" });
      const bs = cats.map((c, ci) => {
        const b = el("button", { class: "w-btn", type: "button", text: c, role: "radio", "aria-checked": "false" });
        b.addEventListener("click", () => {
          if (locked) return;
          chosen.set(it.idx, ci);
          bs.forEach((x, k) => { x.classList.toggle("on", k === ci); x.setAttribute("aria-checked", k === ci ? "true" : "false"); x.classList.remove("ok", "no"); });
          row.classList.remove("correct", "wrong");
          fb.hide();
          ctx.changed();
        });
        btns.append(b);
        return b;
      });
      row.append(btns);
      return { row, bs, it };
    });
    const wrap = el("div", { class: "lw-sort lw-widget" });
    rows.forEach((r) => wrap.append(r.row));
    card.append(wrap);
    hintButton(step, card);
    card.append(fb.el);
    const catIndex = (it) => (typeof it.cat === "number" ? it.cat : cats.indexOf(it.cat));
    return {
      el: card,
      question: true,
      canCheck: () => !locked && chosen.size === items.length,
      check() {
        let ok = true;
        rows.forEach((r) => {
          const good = chosen.get(r.it.idx) === catIndex(r.it);
          ok = ok && good;
          r.row.classList.toggle("correct", good);
          r.row.classList.toggle("wrong", !good);
        });
        if (ok) fb.show(true, "Richtig", step.explain);
        else fb.show(false, "Nicht ganz", step.wrong || "Die rot markierten Zeilen sind falsch eingeordnet.");
        return { correct: ok };
      },
      reveal() {
        rows.forEach((r) => {
          const ci = catIndex(r.it);
          chosen.set(r.it.idx, ci);
          r.bs.forEach((x, k) => x.classList.toggle("on", k === ci));
          r.row.classList.remove("wrong"); r.row.classList.add("correct");
        });
        fb.show(true, "Lösung", step.explain);
      },
      lock() { locked = true; },
    };
  };

  // ------------------------------------------------------------------ spot the error
  //
  // { "type": "spot", "md": "…", "lines": ["…", {"md": "…", "why": "…"}], "answer": 2 | [1, 3], "explain": "…" }
  // The learner taps the faulty line (or lines). "why" explains a line: for the faulty one what goes wrong,
  // for a correct one why it holds; it appears when that line is picked or revealed.
  R.spot = function (step, ctx) {
    const card = shell(step, ctx);
    const fb = feedbackBox();
    const lines = (step.lines || []).map((l, i) => (typeof l === "string" ? { md: l, i } : Object.assign({ i }, l)));
    const answers = new Set([].concat(step.answer).map(Number));
    const multi = answers.size > 1;
    const chosen = new Set();
    let locked = false;
    const list = el("div", { class: "lw-spot", role: multi ? "group" : "radiogroup" });
    const rows = lines.map((l) => {
      const body = el("span", { class: "body" }, [mdEl(l.md)]);
      if (l.why) body.append(el("div", { class: "why lw-md", html: md(l.why) }));
      const b = el("button", { class: "lw-spot-line", type: "button", role: multi ? "checkbox" : "radio", "aria-checked": "false" }, [el("span", { class: "n", text: String(l.i + 1) }), body]);
      b.addEventListener("click", () => {
        if (locked) return;
        if (multi) { if (chosen.has(l.i)) chosen.delete(l.i); else chosen.add(l.i); } else { chosen.clear(); chosen.add(l.i); }
        paint();
        fb.hide();
        ctx.changed();
      });
      list.append(b);
      return b;
    });
    function paint() {
      rows.forEach((b, k) => {
        const on = chosen.has(k);
        b.classList.toggle("selected", on);
        b.setAttribute("aria-checked", on ? "true" : "false");
        b.classList.remove("correct", "wrong", "show-why");
      });
    }
    card.append(list);
    hintButton(step, card);
    card.append(fb.el);
    return {
      el: card,
      question: true,
      canCheck: () => !locked && chosen.size > 0,
      check() {
        const ok = chosen.size === answers.size && [...chosen].every((k) => answers.has(k));
        rows.forEach((b, k) => {
          if (!chosen.has(k)) return;
          b.classList.remove("selected");
          b.classList.add(answers.has(k) ? "correct" : "wrong");
          if (lines[k].why) b.classList.add("show-why");
        });
        if (ok) fb.show(true, multi ? "Alle Fehler gefunden" : "Fehler gefunden", step.explain);
        else fb.show(false, "Nicht ganz", step.wrong || (multi ? "Mindestens eine Markierung stimmt nicht, oder es fehlt eine." : "Diese Zeile ist in Ordnung. Prüfe Schritt für Schritt: Folgt jede Zeile wirklich aus der vorigen?"));
        return { correct: ok };
      },
      reveal() {
        rows.forEach((b, k) => {
          b.classList.remove("selected", "wrong");
          if (answers.has(k)) { b.classList.add("correct"); if (lines[k].why) b.classList.add("show-why"); }
        });
        fb.show(true, "Lösung", step.explain);
      },
      lock() { locked = true; },
    };
  };

  // ------------------------------------------------------------------ build a proof from blocks
  //
  // { "type": "proof", "md": "…", "given": "…", "claim": "…", "steps": ["…", {"md": "…", "why": "…", "by": "…"}],
  //   "distractors": [{"md": "…", "why": "…"}], "explain": "…", "mode": "order" | "gaps" | "justify",
  //   "gaps": [1, 3], "reasons": ["…"] }
  // order (default): the proof is assembled line by line from a shuffled pool that also holds plausible wrong blocks.
  // gaps:    the proof stands there with gaps at the line numbers in gaps (from 0); each is filled from the blocks.
  // justify: every line is there; for each line with a reason (by) the learner picks it from all reasons, plus the
  //          extra ones in reasons. Reasons are plain text, they appear in a menu.
  const proofBlocks = (list, prefix) => (list || []).map((s, i) => ({ md: typeof s === "string" ? s : s.md, why: s && s.why, by: s && s.by, key: prefix + i }));
  function proofHead(step, card) {
    if (!step.given && !step.claim) return;
    const head = el("div", { class: "lw-proof-head" });
    if (step.given) head.append(mdEl("**Voraussetzung:** " + step.given));
    if (step.claim) head.append(mdEl("**Behauptung:** " + step.claim));
    card.append(head);
  }

  function proofGaps(step, ctx) {
    const card = shell(step, ctx);
    const fb = feedbackBox();
    proofHead(step, card);
    const good = proofBlocks(step.steps, "s"), bad = proofBlocks(step.distractors, "d");
    const byKey = new Map(good.concat(bad).map((x) => [x.key, x]));
    let gaps = [...new Set((step.gaps || []).filter((i) => Number.isInteger(i) && i >= 0 && i < good.length))].sort((a, b) => a - b);
    if (!gaps.length) gaps = good.map((g, i) => i).filter((i) => i % 2 === 1);
    const fill = new Map();
    let active = gaps[0], locked = false, done = false;
    const used = () => new Set(fill.values());
    const nextOpen = (from) => { const later = gaps.find((i) => i >= from && !fill.has(i)); return later != null ? later : gaps.find((i) => !fill.has(i)); };
    const list = el("ol", { class: "lw-proof" });
    const pool = el("div", { class: "lw-order-pool lw-proof-pool" });
    const chips = new Map();
    function render() {
      list.innerHTML = "";
      good.forEach((g, i) => {
        const isGap = gaps.includes(i), key = fill.get(i);
        const cls = "lw-proof-line " + (isGap ? "gap" + (key ? "" : " empty") + (i === active && !locked && !done ? " active" : "") : "given");
        const body = isGap && !key
          ? el("span", { class: "body", text: i === active && !done ? "Lücke: unten einen Baustein antippen" : "Lücke" })
          : el("span", { class: "body lw-md", html: md(isGap ? byKey.get(key).md : g.md) });
        const li = el("li", { class: cls }, [el("span", { class: "n", text: String(i + 1) }), body]);
        if (isGap) li.addEventListener("click", () => {
          if (locked) return;
          fill.delete(i);
          active = i;
          render(); fb.hide(); ctx.changed();
        });
        list.append(li);
      });
      if (done) list.append(el("li", { class: "lw-proof-qed", text: "∎" }));
      const u = used();
      chips.forEach((c, key) => c.classList.toggle("used", u.has(key)));
    }
    shuffled(gaps.map((i) => good[i]).concat(bad), ctx.seed + step.id).forEach((it) => {
      const c = el("button", { class: "lw-chip", type: "button" }, [el("span", { class: "body lw-md", html: md(it.md) })]);
      c.addEventListener("click", () => {
        if (locked || used().has(it.key)) return;
        const at = active != null && !fill.has(active) ? active : nextOpen(0);
        if (at == null) return;
        fill.set(at, it.key);
        active = nextOpen(at + 1);
        render(); fb.hide(); ctx.changed();
      });
      chips.set(it.key, c);
      pool.append(c);
    });
    card.append(list, el("div", { class: "lw-pool-label", text: bad.length ? "Bausteine für die Lücken, nicht alle passen" : "Bausteine für die Lücken" }), pool);
    hintButton(step, card);
    card.append(fb.el);
    render();
    const markAll = () => list.querySelectorAll(".lw-proof-line").forEach((l) => l.classList.add("correct"));
    return {
      el: card,
      question: true,
      canCheck: () => !locked && gaps.every((i) => fill.has(i)),
      check() {
        const wrong = gaps.filter((i) => fill.get(i) !== "s" + i);
        if (!wrong.length) {
          done = true; active = null;
          render(); markAll();
          fb.show(true, "Beweis vollständig", step.explain);
          return { correct: true };
        }
        const lis = list.querySelectorAll(".lw-proof-line");
        gaps.forEach((i) => lis[i].classList.add(wrong.includes(i) ? "wrong" : "correct"));
        const it = byKey.get(fill.get(wrong[0]));
        const why = it.key[0] === "d" ? it.why || "Dieser Baustein gehört nicht in den Beweis." : "Der Baustein gehört in den Beweis, aber in eine andere Lücke.";
        fb.show(false, "Noch nicht schlüssig", "**Zeile " + (wrong[0] + 1) + ":** " + why);
        return { correct: false };
      },
      reveal() {
        gaps.forEach((i) => fill.set(i, "s" + i));
        done = true; active = null;
        render(); markAll();
        fb.show(true, "Lösung", step.explain);
      },
      lock() { locked = true; list.querySelectorAll(".active").forEach((l) => l.classList.remove("active")); },
    };
  }

  function proofJustify(step, ctx) {
    const card = shell(step, ctx);
    const fb = feedbackBox();
    proofHead(step, card);
    const lines = proofBlocks(step.steps, "s");
    const reasons = shuffled([...new Set(lines.map((l) => l.by).filter(Boolean).concat(step.reasons || []))], ctx.seed + step.id + "|r");
    const list = el("ol", { class: "lw-proof lw-justify" });
    const rows = lines.map((l, i) => {
      const li = el("li", { class: "lw-proof-line given" }, [el("span", { class: "n", text: String(i + 1) })]);
      const right = el("div", { class: "body" }, [el("div", { class: "lw-md", html: md(l.md) })]);
      let sel = null;
      if (l.by) {
        sel = el("select", { class: "lw-select", "aria-label": "Begründung für Zeile " + (i + 1) });
        sel.append(el("option", { value: "", text: "Begründung wählen" }));
        reasons.forEach((r) => sel.append(el("option", { value: r, text: r })));
        sel.addEventListener("change", () => { li.classList.remove("correct", "wrong"); fb.hide(); ctx.changed(); });
        right.append(sel);
      }
      li.append(right);
      list.append(li);
      return { l, li, sel };
    });
    card.append(list);
    hintButton(step, card);
    card.append(fb.el);
    const asked = rows.filter((r) => r.sel);
    return {
      el: card,
      question: true,
      canCheck: () => asked.every((r) => r.sel.value && !r.sel.disabled),
      check() {
        const wrong = asked.filter((r) => r.sel.value !== r.l.by);
        asked.forEach((r) => r.li.classList.add(wrong.includes(r) ? "wrong" : "correct"));
        if (!wrong.length) {
          fb.show(true, "Alle Schritte begründet", step.explain);
          return { correct: true };
        }
        const r = wrong[0], n = rows.indexOf(r) + 1;
        fb.show(false, wrong.length === 1 ? "Eine Begründung passt nicht" : wrong.length + " Begründungen passen nicht",
          "**Zeile " + n + ":** " + (r.l.why || "»" + r.sel.value + "« trägt diesen Schritt nicht. Was genau wird hier benutzt?"));
        return { correct: false };
      },
      reveal() {
        asked.forEach((r) => { r.sel.value = r.l.by; r.li.classList.remove("wrong"); r.li.classList.add("correct"); });
        fb.show(true, "Lösung", step.explain);
      },
      lock() { asked.forEach((r) => { r.sel.disabled = true; }); },
    };
  }

  R.proof = function (step, ctx) {
    if (selfDeriving(step)) return selfDerive(step, ctx);
    if (step.mode === "gaps") return proofGaps(step, ctx);
    if (step.mode === "justify") return proofJustify(step, ctx);
    const card = shell(step, ctx);
    const fb = feedbackBox();
    const good = proofBlocks(step.steps, "s");
    const bad = proofBlocks(step.distractors, "d");
    const all = good.concat(bad);
    const byKey = new Map(all.map((x) => [x.key, x]));
    proofHead(step, card);
    const target = el("ol", { class: "lw-proof" });
    const pool = el("div", { class: "lw-order-pool lw-proof-pool" });
    let seq = [];
    let locked = false, done = false;
    const chips = new Map();
    function render() {
      target.innerHTML = "";
      seq.forEach((key, pos) => {
        const li = el("li", { class: "lw-proof-line" }, [el("span", { class: "n", text: String(pos + 1) }), el("span", { class: "body lw-md", html: md(byKey.get(key).md) })]);
        li.addEventListener("click", () => { if (locked) return; seq.splice(pos, 1); render(); fb.hide(); ctx.changed(); });
        target.append(li);
      });
      for (let k = seq.length; k < good.length; k++) {
        target.append(el("li", { class: "lw-proof-line empty" }, [el("span", { class: "n", text: String(k + 1) }), el("span", { class: "body", text: k === seq.length ? "Nächster Schritt: unten einen Baustein antippen" : "" })]));
      }
      if (done) target.append(el("li", { class: "lw-proof-qed", text: "∎" }));
      chips.forEach((c, key) => c.classList.toggle("used", seq.includes(key)));
    }
    shuffled(all, ctx.seed + step.id).forEach((it) => {
      const c = el("button", { class: "lw-chip", type: "button" }, [el("span", { class: "body lw-md", html: md(it.md) })]);
      c.addEventListener("click", () => {
        if (locked || seq.includes(it.key) || seq.length >= good.length) return;
        seq.push(it.key);
        render();
        fb.hide();
        ctx.changed();
      });
      chips.set(it.key, c);
      pool.append(c);
    });
    card.append(target, el("div", { class: "lw-pool-label", text: bad.length ? "Bausteine, nicht alle gehören dazu" : "Bausteine" }), pool);
    hintButton(step, card);
    card.append(fb.el);
    render();
    return {
      el: card,
      question: true,
      canCheck: () => !locked && seq.length === good.length,
      check() {
        const ok = seq.every((key, pos) => key === "s" + pos);
        const lis = target.querySelectorAll(".lw-proof-line");
        let first = -1;
        seq.forEach((key, pos) => {
          const right = key === "s" + pos;
          lis[pos].classList.add(right ? "correct" : "wrong");
          if (!right && first < 0) first = pos;
        });
        if (ok) {
          done = true;
          render();
          target.querySelectorAll(".lw-proof-line").forEach((l) => l.classList.add("correct"));
          fb.show(true, "Beweis vollständig", step.explain);
        } else {
          const it = byKey.get(seq[first]);
          const why = it.why || (it.key[0] === "d" ? "Dieser Baustein gehört nicht in den Beweis." : "Der Baustein gehört in den Beweis, aber an eine andere Stelle.");
          fb.show(false, "Noch nicht schlüssig", "**Schritt " + (first + 1) + ":** " + why);
        }
        return { correct: ok };
      },
      reveal() {
        seq = good.map((g) => g.key);
        done = true;
        render();
        target.querySelectorAll(".lw-proof-line").forEach((l) => l.classList.add("correct"));
        fb.show(true, "Lösung", step.explain);
      },
      lock() { locked = true; },
    };
  };

  // ------------------------------------------------------------------ prove it yourself (Selbst herleiten)
  //
  // In the university courses (Analysis I, Lineare Algebra I, Stochastik I) a "proof" step is not put together from
  // blocks. The learner first writes the approach in words, then the derivation line by line, every line with its
  // reason (»Warum darf ich das?«). Lines are typed with a symbol bar over the system keyboard or with the own math
  // keyboard; the switch is remembered. Checking: equations and chains the runtime can evaluate are tested at random
  // values (a wrong transformation is named with a counterexample). What the runtime cannot evaluate (quantifiers,
  // sets, limits) is checked through the structure: the learner puts the steps of the model proof in order, false
  // blocks left out, and the app grades that; then the model proof shows, each step with its reason to unfold. The
  // blocks stay as help before that: »Ich komme nicht weiter« gives the hints, then the blocks to order (counts as help).
  // Optional fields of the proof step: task (task text instead of md), hints, vars ({"n": [1, 9, "int"], "x": [-2, 2]}),
  // approach (core idea of the model proof, else explain), selbst (false keeps the blocks, true forces this form).
  const SELF_LESSON = /^(ana1|la1|st1)-/;
  const SELF_COURSES = ["analysis-1", "lineare-algebra-1", "stochastik-1"];
  function selfCourse(step) {
    const lid = (step && step.lessonId) || (S.lesson && S.lesson.id) || "";
    if (SELF_LESSON.test(lid)) return true;
    const cid = (step && step.courseId) || (S.practice && S.practice.courseId) || "";
    return SELF_COURSES.includes(cid);
  }
  function selfDeriving(step) {
    if (S.mode === "exam" || step.selbst === false) return false;
    return step.selbst === true || selfCourse(step);
  }
  /** Derivations of the university courses show their reasons folded (»Warum?« to tap), elsewhere open. */
  LW.compactWhy = function () {
    const st = S.steps && S.steps[S.cur];
    return !!st && S.mode !== "exam" && selfCourse(st);
  };

  // typed mathematics: what the learner types, as TeX for the preview and as expressions for the check
  const MT_OPS = [["<=>", "⇔"], ["|->", "↦"], ["<=", "≤"], [">=", "≥"], ["!=", "≠"], ["=>", "⇒"], ["->", "→"], [":=", "≔"], ["...", "…"]];
  const MT_SYM = {
    "∀": "\\forall ", "∃": "\\exists ", "∄": "\\nexists ", "¬": "\\neg ", "∧": "\\land ", "∨": "\\lor ",
    "⇒": "\\Rightarrow ", "⇐": "\\Leftarrow ", "⇔": "\\Leftrightarrow ", "→": "\\to ", "↦": "\\mapsto ",
    "∈": "\\in ", "∉": "\\notin ", "⊆": "\\subseteq ", "⊂": "\\subset ", "⊇": "\\supseteq ", "∪": "\\cup ", "∩": "\\cap ", "∖": "\\setminus ", "∅": "\\emptyset ",
    "×": "\\times ", "·": "\\cdot ", "*": "\\cdot ", "∘": "\\circ ", "±": "\\pm ", "≤": "\\le ", "≥": "\\ge ", "≠": "\\ne ", "≈": "\\approx ", "≡": "\\equiv ", "≅": "\\cong ", "≔": "\\coloneqq ",
    "∞": "\\infty ", "∂": "\\partial ", "∑": "\\sum ", "∏": "\\prod ", "∫": "\\int ", "⊥": "\\perp ", "⊕": "\\oplus ", "…": "\\dots ", "⟨": "\\langle ", "⟩": "\\rangle ", "‖": "\\| ",
    "ℕ": "\\mathbb{N}", "ℤ": "\\mathbb{Z}", "ℚ": "\\mathbb{Q}", "ℝ": "\\mathbb{R}", "ℂ": "\\mathbb{C}", "²": "^{2}", "³": "^{3}",
    "α": "\\alpha ", "β": "\\beta ", "γ": "\\gamma ", "δ": "\\delta ", "ε": "\\varepsilon ", "ζ": "\\zeta ", "η": "\\eta ", "θ": "\\theta ", "κ": "\\kappa ",
    "λ": "\\lambda ", "μ": "\\mu ", "ν": "\\nu ", "ξ": "\\xi ", "π": "\\pi ", "ρ": "\\rho ", "σ": "\\sigma ", "τ": "\\tau ", "φ": "\\varphi ", "χ": "\\chi ", "ψ": "\\psi ", "ω": "\\omega ",
    "Γ": "\\Gamma ", "Δ": "\\Delta ", "Θ": "\\Theta ", "Λ": "\\Lambda ", "Σ": "\\Sigma ", "Φ": "\\Phi ", "Ψ": "\\Psi ", "Ω": "\\Omega ",
    "{": "\\{", "}": "\\}", "%": "\\%", "&": "\\&", "#": "\\#", "~": "\\sim ", "$": "", "‸": "",
  };
  const MT_FN = {
    sin: "\\sin", cos: "\\cos", tan: "\\tan", cot: "\\cot", arcsin: "\\arcsin", arccos: "\\arccos", arctan: "\\arctan", sinh: "\\sinh", cosh: "\\cosh", tanh: "\\tanh",
    ln: "\\ln", log: "\\log", exp: "\\exp", lim: "\\lim", limsup: "\\limsup", liminf: "\\liminf", sup: "\\sup", inf: "\\inf", max: "\\max", min: "\\min",
    det: "\\det", dim: "\\dim", deg: "\\deg", ker: "\\ker", arg: "\\arg", gcd: "\\gcd", sum: "\\sum", prod: "\\prod", int: "\\int", mod: "\\bmod",
    sgn: "\\operatorname{sgn}", ggT: "\\operatorname{ggT}", kgV: "\\operatorname{kgV}", Rang: "\\operatorname{Rang}", rang: "\\operatorname{rang}", rank: "\\operatorname{rank}",
    Kern: "\\operatorname{Kern}", Bild: "\\operatorname{Bild}", Spur: "\\operatorname{Spur}", span: "\\operatorname{span}", Var: "\\operatorname{Var}", Cov: "\\operatorname{Cov}",
    Re: "\\operatorname{Re}", Im: "\\operatorname{Im}", id: "\\operatorname{id}",
  };
  const MT_STRUCT = new Set(["sqrt", "abs", "norm", "frac", "mat", "vec"]);
  // two-letter words that are words, not products of two letters
  const MT_WORD2 = new Set(["ab", "an", "am", "da", "so", "es", "zu", "in", "im", "ob", "um", "je", "er", "du", "ja", "wo", "is", "if", "of", "or", "on", "to", "be"]);
  // A word is text, not a product of letters: three letters or more, or a two-letter word standing alone
  // (»ab« in »gilt ab n = 3« is a word, in »2ab« a product). Letters right after a digit are always a product.
  // before / after: the neighbouring characters, then (beforeSig / afterSig) the nearest ones that are not spaces;
  // a two-letter word next to an operator (»+ ab«, »ab =«) is a product as well.
  const MT_OPCHARS = "+-*/·×=<>≤≥≠^_()|²³";
  const mtIsWord = (w, before, after, beforeSig, afterSig) => {
    if (MT_FN[w] || MT_STRUCT.has(w) || /\d/.test(before || "")) return false;
    if (w.length >= 3) return true;
    if (!MT_WORD2.has(w) || /[^\s,;:.]/.test(before || " ") || /[^\s,;:.]/.test(after || " ")) return false;
    return !MT_OPCHARS.includes(beforeSig || " ") && !MT_OPCHARS.includes(afterSig || " ");
  };
  const mtSig = (s, i, d) => { while (i >= 0 && i < s.length && /\s/.test(s[i])) i += d; return s[i] || ""; };

  function mtPrep(src) {
    let s = String(src || "");
    for (const [a, b] of MT_OPS) s = s.split(a).join(b);
    return s.replace(/[−–]/g, "-");
  }

  /** Splits at the given characters where no bracket is open. */
  function mtSplitTop(s, chars) {
    const out = [];
    let depth = 0, cur = "";
    for (const c of s) {
      if ("([{".includes(c)) depth++;
      else if (")]}".includes(c)) depth = Math.max(0, depth - 1);
      if (depth === 0 && chars.includes(c)) { out.push(cur); cur = ""; continue; }
      cur += c;
    }
    out.push(cur);
    return out;
  }

  /** The typed line as TeX: x^2, a_(n+1), (a+b)/(c), √(x), |x|, sum_(k=1)^n, lim_(n→∞), mat(1, 2; 3, 4), vec(1, 2),
   *  words as text, Unicode signs (∀, ∈, ℝ, ε, ≤ …) as TeX. A line with a backslash is taken as TeX. */
  function mtTex(src) {
    const s0 = mtPrep(src);
    if (s0.includes("\\")) return s0.replace(/[^\x00-\x7f]/g, (c) => (MT_SYM[c] != null ? MT_SYM[c] : c));
    const t = [];
    for (let i = 0; i < s0.length;) {
      const c = s0[i], rest = s0.slice(i);
      let m;
      if (c === " " || c === "\t") { t.push({ k: "sp", r: c }); i++; }
      else if (c === '"' || c === "„" || c === "“") {
        const end = s0.slice(i + 1).search(/["“”]/);
        const txt = end < 0 ? s0.slice(i + 1) : s0.slice(i + 1, i + 1 + end);
        t.push({ k: "txt", v: txt, r: c + txt + (end < 0 ? "" : s0[i + 1 + end]) });
        i += txt.length + (end < 0 ? 1 : 2);
      } else if ((m = /^\d+(?:[.,]\d+)?/.exec(rest))) { t.push({ k: "num", v: m[0], r: m[0] }); i += m[0].length; }
      else if ((m = /^[A-Za-zÄÖÜäöüß]+/.exec(rest))) { t.push({ k: "word", v: m[0], r: m[0] }); i += m[0].length; }
      else if (c === "(") { t.push({ k: "open", r: c }); i++; }
      else if (c === ")") { t.push({ k: "close", r: c }); i++; }
      else { t.push({ k: "sym", v: c, r: c }); i++; }
    }
    let p = 0;
    const num = (v) => v.replace(",", "{,}");
    const textTex = (w) => "\\;\\text{" + w.replace(/[\\{}$&#%_^~]/g, "") + "}\\;";
    const word = (w, before, after, bs, as) => (MT_FN[w] ? { tex: MT_FN[w] + " " } : mtIsWord(w, before, after, bs, as) ? { tex: textTex(w) } : { tex: w, atom: true });
    const skipSp = () => { while (t[p] && t[p].k === "sp") p++; };
    function rawGroup() {
      // the source between "(" (already taken) and its ")"
      let depth = 0, raw = "";
      while (p < t.length) {
        const tk = t[p++];
        if (tk.k === "open") depth++;
        if (tk.k === "close") { if (depth === 0) break; depth--; }
        raw += tk.r;
      }
      return raw;
    }
    function group() { const inner = seq(true); if (t[p] && t[p].k === "close") p++; return inner; }
    function operand() {
      skipSp();
      const tk = t[p];
      if (!tk) return "\\square";
      p++;
      if (tk.k === "open") { const g = group(); return g.trim() ? g : "\\square"; }
      if (tk.k === "num") return num(tk.v);
      if (tk.k === "word") {
        if (tk.v.length > 1 && !MT_FN[tk.v] && !mtIsWord(tk.v, "x", "x")) { t.splice(p, 0, { k: "word", v: tk.v.slice(1), r: tk.v.slice(1) }); return tk.v[0]; }
        return word(tk.v).tex;
      }
      if (tk.k === "sym" && (tk.v === "-" || tk.v === "+")) return tk.v + operand();
      if (tk.k === "sym") return MT_SYM[tk.v] != null ? MT_SYM[tk.v] : tk.v;
      return "\\square";
    }
    function struct(w) {
      p++;
      if (w === "mat" || w === "vec" || w === "frac") {
        const raw = rawGroup();
        if (w === "frac") { const [a, b] = mtSplitTop(raw, ","); return "\\frac{" + (mtTex(a || "") || "\\square") + "}{" + (mtTex(b || "") || "\\square") + "}"; }
        const rows = w === "vec" ? mtSplitTop(raw, ",;").map((x) => [x]) : mtSplitTop(raw, ";").map((r) => mtSplitTop(r, ","));
        return "\\begin{pmatrix}" + rows.map((r) => r.map((x) => mtTex(x) || "\\square").join(" & ")).join(" \\\\ ") + "\\end{pmatrix}";
      }
      const inner = group() || "\\square";
      if (w === "sqrt") return "\\sqrt{" + inner + "}";
      if (w === "abs") return "\\left|" + inner + "\\right|";
      return "\\left\\|" + inner + "\\right\\|";
    }
    function seq(inGroup) {
      const items = [];
      while (p < t.length) {
        const tk = t[p];
        if (tk.k === "close") { if (inGroup) break; p++; items.push({ tex: ")" }); continue; }
        p++;
        if (tk.k === "sp") continue;
        if (tk.k === "open") { const g = group(); items.push({ tex: "\\left(" + (g || "\\,") + "\\right)", inner: g || "\\square", atom: true }); continue; }
        if (tk.k === "num") { items.push({ tex: num(tk.v), atom: true }); continue; }
        if (tk.k === "txt") { items.push({ tex: textTex(tk.v) }); continue; }
        if (tk.k === "word") {
          if (MT_STRUCT.has(tk.v) && t[p] && t[p].k === "open") { items.push({ tex: struct(tk.v), atom: true }); continue; }
          const prev = t[p - 2], next = t[p];
          let pb = p - 2, pa = p;
          while (t[pb] && t[pb].k === "sp") pb--;
          while (t[pa] && t[pa].k === "sp") pa++;
          items.push(word(tk.v, prev ? prev.r.slice(-1) : "", next ? next.r[0] : "", t[pb] ? t[pb].r.slice(-1) : "", t[pa] ? t[pa].r[0] : ""));
          continue;
        }
        const v = tk.v;
        if (v === "^" || v === "_") {
          const o = operand();
          const last = items[items.length - 1];
          if (last) { last.tex = last.tex.replace(/\s+$/, "") + v + "{" + o + "}"; last.inner = null; }
          else items.push({ tex: "{}" + v + "{" + o + "}" });
          continue;
        }
        if (v === "/") {
          const last = items.pop();
          const o = operand();
          items.push(last ? { tex: "\\frac{" + (last.inner || last.tex) + "}{" + o + "}", atom: true } : { tex: "/" + o });
          continue;
        }
        if (v === "√") { items.push({ tex: "\\sqrt{" + operand() + "}", atom: true }); continue; }
        items.push({ tex: MT_SYM[v] != null ? MT_SYM[v] : v });
      }
      return items.map((x) => x.tex).join(" ").trim();
    }
    try { return seq(false); } catch (e) { return textTex(s0); }
  }
  LW.typedTex = mtTex;

  // the check: equations and chains with evaluable sides, tested at random values
  const MT_REL = "=≔≤<≥>≠";
  const MT_INT = new Set(["n", "k", "m", "i", "j", "l", "N", "M", "K"]);
  /** The clauses of a line (pieces between words, commas and logical arrows), each split into sides and relations. */
  function mtClauses(src) {
    const s = mtPrep(src).replace(/(\d),(\d)/g, "$1.$2");
    const pieces = [];
    let cur = "", depth = 0;
    const flush = () => { if (cur.trim()) pieces.push(cur.trim()); cur = ""; };
    const re = /[A-Za-zÄÖÜäöüß]+|\s+|[\s\S]/g;
    let m;
    while ((m = re.exec(s))) {
      const x = m[0];
      if ("([".includes(x)) depth++;
      if (")]".includes(x)) depth = Math.max(0, depth - 1);
      if (depth === 0 && ("⇒⇔⇐,;:∧∨".includes(x) || (/^[A-Za-zÄÖÜäöüß]+$/.test(x) && mtIsWord(x, s[m.index - 1], s[m.index + x.length], mtSig(s, m.index - 1, -1), mtSig(s, m.index + x.length, 1))))) { flush(); continue; }
      cur += x;
    }
    flush();
    return pieces.map((c) => {
      const segs = [], rels = [];
      let d = 0, part = "";
      for (const ch of c) {
        if ("([{".includes(ch)) d++;
        if (")]}".includes(ch)) d = Math.max(0, d - 1);
        if (d === 0 && MT_REL.includes(ch)) { segs.push(part); rels.push(ch); part = ""; continue; }
        part += ch;
      }
      segs.push(part);
      return { src: c, segs, rels };
    });
  }
  /** A side as an expression of the runtime, or null when it holds something the check cannot evaluate. */
  function mtEvalPrep(seg, G) {
    let s = String(seg || "").trim();
    if (!s) return null;
    if (/[_∑∏∫∞∈∉⊆⊂⊇∪∩∅∀∃∄{}\[\]'‖⟨⟩→↦…ℕℤℚℝℂ"“„]/.test(s)) return null;
    if (/(^|[^A-Za-z])(lim|limsup|liminf|sup|inf|max|min|sum|prod|int|det|dim|mat|vec|norm|frac|Var|Cov)([^A-Za-z]|$)/.test(s)) return null;
    // f(x), P(A), E(X): functions the check does not know
    if (/(^|[^A-Za-z])[fghFGHPEQXY]\s*\(/.test(s)) return null;
    // capital letters are matrices, sets, events or random variables: a test with numbers would prove nothing
    if (/[A-Z]/.test(s)) return null;
    s = s.replace(/²/g, "^2").replace(/³/g, "^3").replace(/[·×*]/g, "*").replace(/π/g, "pi")
      .replace(/√\s*\(/g, "sqrt(").replace(/√\s*([A-Za-z0-9.]+)/g, "sqrt($1)");
    const bars = (s.match(/\|/g) || []).length;
    if (bars % 2) return null;
    let open = true;
    s = s.replace(/\|/g, () => { const r = open ? "abs(" : ")"; open = !open; return r; });
    // Greek letters stand in as latin letters the derivation does not use
    s = s.replace(/[α-ωΑ-Ω]/g, (g) => {
      if (!G.map[g]) {
        const free = "QWUVRSTZBCDLOHGAJ".split("").find((x) => !G.used.has(x));
        if (!free) return "§";
        G.used.add(free);
        G.map[g] = free;
        G.back[free] = g;
      }
      return G.map[g];
    });
    if (/[^A-Za-z0-9.+\-*/^()!\s]/.test(s)) return null;
    const n = LW.labMath && LW.labMath.normalize ? LW.labMath.normalize(s, []) : s;
    let f;
    try { f = expr(n); } catch (e) { return null; }
    const vars = [...new Set((n.match(/[A-Za-z]+/g) || []).filter((w) => w.length === 1 && w !== "e"))];
    return { src: n, f, vars, raw: String(seg).trim() };
  }
  const mtVal = (v) => {
    const r = Math.round(v * 1e6) / 1e6;
    return (Number.isInteger(r) ? String(r) : String(Math.round(v * 1e4) / 1e4)).replace("-", "−").replace(".", ",");
  };
  /** Tests one pair of sides with relation rel at random values; definitions (x = …) of earlier lines are used. */
  function mtPair(A, B, rel, defs, rnd, ranges, G) {
    const defined = new Set(defs.map((d) => d.v));
    const free = new Set();
    [A, B].concat(defs).forEach((x) => x.vars.forEach((v) => { if (!defined.has(v)) free.add(v); }));
    const usesDef = A.vars.concat(B.vars).some((v) => defined.has(v));
    const constant = !A.vars.concat(B.vars).some((v) => !defined.has(v)) && !usesDef;
    // real variables take both signs; a pair that fails only with a negative value may rest on an assumption
    // such as x > 0 and stays open, one that fails with positive values is wrong
    let valid = 0, fail = null, failPos = false, failNeg = false;
    for (let k = 0; k < 12 && valid < 8; k++) {
      const scope = {};
      let neg = false;
      free.forEach((v) => {
        const g = G.back[v];
        const rg = ranges[v] || (g && ranges[g]);
        if (rg) scope[v] = rg[2] === "int" ? Math.round(rg[0] + rnd() * (rg[1] - rg[0])) : rg[0] + rnd() * (rg[1] - rg[0]);
        else if (MT_INT.has(v)) scope[v] = 1 + Math.floor(rnd() * 8);
        else {
          const sign = k % 2 === 1 && rnd() < 0.7 ? -1 : 1;
          if (sign < 0) neg = true;
          scope[v] = sign * Math.round((0.35 + rnd() * 2.9) * 1000) / 1000;
        }
      });
      let a, b;
      try {
        defs.forEach((d) => { scope[d.v] = d.f(scope); });
        a = A.f(scope); b = B.f(scope);
      } catch (e) { continue; }
      if (typeof a !== "number" || typeof b !== "number" || !isFinite(a) || !isFinite(b)) continue;
      valid++;
      const tol = 1e-7 * Math.max(1, Math.abs(a), Math.abs(b));
      const ok = rel === "=" || rel === "≔" ? Math.abs(a - b) <= tol : rel === "≤" ? a <= b + tol : rel === "<" ? a < b + tol : rel === "≥" ? a >= b - tol : rel === ">" ? a > b - tol : true;
      if (!ok) {
        if (neg) failNeg = true;
        else {
          failPos = true;
          if (!fail) fail = { scope: Object.assign({}, scope), a, b, show: [...free].filter((v) => A.vars.includes(v) || B.vars.includes(v)) };
        }
      }
    }
    if (valid < 3 || rel === "≠") return { status: "open" };
    return { status: failPos ? "fail" : failNeg ? "open" : "ok", fail, usesDef, constant };
  }
  /** Checks all lines; per line ok (a computation was confirmed), fail (with counterexample) or open (not checkable). */
  function mtCheckLines(lines, seedStr, ranges) {
    const rnd = rng(hash(seedStr));
    const G = { map: {}, back: {}, used: new Set((lines.join(" ").match(/[A-Za-z]/g) || [])) };
    const defs = [];
    let prev = null;
    return lines.map((raw) => {
      const res = { ok: 0, open: 0, fail: null };
      if (!String(raw || "").trim()) return res;
      mtClauses(raw).forEach((c) => {
        const segs = c.segs.slice(), rels = c.rels.slice();
        let cont = false;
        if (rels.length && !segs[0].trim()) {
          if (prev) { segs[0] = prev; cont = true; } else { segs.shift(); rels.shift(); }
        }
        prev = segs[segs.length - 1].trim() || prev;
        if (!rels.length) return;
        const E = segs.map((x) => mtEvalPrep(x, G));
        // a definition: a single letter = an expression without it (Sei n = 2k + 1, Wähle δ := ε/2)
        if (!cont && rels.length === 1 && (rels[0] === "=" || rels[0] === "≔") && E[0] && E[1] && /^[A-Za-z]$/.test(E[0].src) && !E[1].vars.includes(E[0].src)) {
          defs.push({ v: E[0].src, f: E[1].f, vars: E[1].vars });
          return;
        }
        for (let j = 1; j < segs.length; j++) {
          if (!E[j - 1] || !E[j]) { res.open++; continue; }
          const rel = rels[j - 1];
          const r = mtPair(E[j - 1], E[j], rel, defs, rnd, ranges || {}, G);
          if (r.status === "ok") { res.ok++; continue; }
          // a failed equation is a mistake when it is a transformation: inside a chain, continuing the line
          // before, built on a definition, or between numbers; a first equation alone may be a condition (x² = 4)
          const transform = j > 1 || cont || r.usesDef || r.constant;
          if (r.status === "fail" && (rel === "=" || r.constant) && transform) {
            if (!res.fail) res.fail = { a: E[j - 1].raw, b: E[j].raw, rel, sample: r.fail, back: G.back };
          } else res.open++;
        }
      });
      return res;
    });
  }
  LW.checkTypedLines = mtCheckLines;

  // the keys: symbol bar over the system keyboard, or the own math keyboard
  const MT_PREF = "lw-matheingabe";
  const mtMode = () => { try { return localStorage.getItem(MT_PREF) === "tastatur" ? "pad" : "bar"; } catch (e) { return "bar"; } };
  const K_ = (t, i, n) => ({ t, i: i == null ? t : i, n: n || t });
  const MT_BAR = [K_("\\forall", "∀", "für alle"), K_("\\exists", "∃", "es gibt"), K_("\\varepsilon", "ε", "Epsilon"), K_("\\delta", "δ", "Delta"),
    K_("\\le", "≤", "kleiner gleich"), K_("\\ge", "≥", "größer gleich"), K_("\\ne", "≠", "ungleich"), K_("\\Rightarrow", "⇒", "folgt"), K_("\\Leftrightarrow", "⇔", "genau dann"),
    K_("\\in", "∈", "Element von"), K_("\\mathbb{N}", "ℕ", "natürliche Zahlen"), K_("\\mathbb{R}", "ℝ", "reelle Zahlen"), K_("\\infty", "∞", "unendlich"),
    K_("\\frac{\\square}{\\square}", "(‸)/()", "Bruch"), K_("\\square^{\\square}", "^(‸)", "hoch"), K_("\\square_{\\square}", "_(‸)", "Index"),
    K_("\\sqrt{\\square}", "√(‸)", "Wurzel"), K_("\\left|\\square\\right|", "|‸|", "Betrag"), K_("\\sum", "∑_(‸)^() ", "Summe"),
    K_("\\lim", "lim_(‸→∞) ", "Limes"), K_("\\cdot", "·", "mal"), K_("\\to", "→", "gegen"), K_("\\subseteq", "⊆", "Teilmenge"), K_("\\cup", "∪", "vereinigt"), K_("\\cap", "∩", "geschnitten")];
  const MT_PAD = {
    "123": ["7", "8", "9", "(", ")", "+", "4", "5", "6", "·", K_("\\frac{\\square}{\\square}", "(‸)/()", "Bruch"), "-", "1", "2", "3", K_("\\square^{\\square}", "^(‸)", "hoch"), K_("\\square_{\\square}", "_(‸)", "Index"), "=",
      "0", K_("{,}", ",", "Komma"), K_(".", ".", "Punkt"), K_("<", "<", "kleiner"), K_(">", ">", "größer"), K_("\\le", "≤", "kleiner gleich")].map((x) => (typeof x === "string" ? K_(x === "·" ? "\\cdot" : x, x) : x)),
    "f(x)": [K_("\\frac{\\square}{\\square}", "(‸)/()", "Bruch"), K_("\\square^{2}", "²", "Quadrat"), K_("\\square^{\\square}", "^(‸)", "hoch"), K_("\\square_{\\square}", "_(‸)", "Index"),
      K_("\\sqrt{\\square}", "√(‸)", "Wurzel"), K_("\\left|\\square\\right|", "|‸|", "Betrag"), K_("\\sum", "∑_(‸)^() ", "Summe"), K_("\\prod", "∏_(‸)^() ", "Produkt"),
      K_("\\int", "∫_(‸)^() ", "Integral"), K_("\\lim", "lim_(‸→∞) ", "Limes"), K_("\\sin", "sin(‸)", "Sinus"), K_("\\cos", "cos(‸)", "Kosinus"),
      K_("\\ln", "ln(‸)", "Logarithmus"), K_("e^{\\square}", "e^(‸)", "e hoch"), K_("n!", "!", "Fakultät"), K_("\\infty", "∞", "unendlich"),
      K_("\\left\\|\\square\\right\\|", "‖‸‖", "Norm"), K_("\\begin{pmatrix}\\square\\end{pmatrix}", "mat(‸)", "Matrix, Zeilen mit Semikolon"), K_("\\vec{v}", "vec(‸)", "Vektor"),
      K_("f'", "'", "Strich"), K_("\\{\\square\\}", "{‸}", "Menge"), K_("\\dots", "…", "Punkte"), K_("\\sup", "sup ", "Supremum"), K_("\\inf", "inf ", "Infimum")],
    "∀∃": ["∀", "∃", "∄", "¬", "∧", "∨", "⇒", "⇔", "∈", "∉", "⊆", "⊂", "∪", "∩", "∖", "∅", "ℕ", "ℤ", "ℚ", "ℝ", "ℂ", "↦", "→", "≤", "≥", "≠", "≈", "≔", "×", "∘"].map((c) => K_(MT_SYM[c].trim(), c)),
    "αβ": ["α", "β", "γ", "δ", "ε", "η", "θ", "λ", "μ", "ν", "ξ", "π", "ρ", "σ", "τ", "φ", "χ", "ψ", "ω", "Γ", "Δ", "Λ", "Σ", "Φ", "Ω"].map((c) => K_(MT_SYM[c].trim(), c)),
    "ab": "x y z n k m i j a b c d f g h p q r s t u v w A B C M N P X Y".split(" ").map((c) => K_(c, c)),
  };
  const MT_PAGES = [["123", "123"], ["f(x)", "f(x)"], ["∀∃", "∀ ∃"], ["αβ", "α β"], ["ab", "a b"]];

  /** Keys for the fields of one card. bind(input, kind, after): kind "math" follows the chosen input, "text" always
   *  gets the system keyboard with the symbol bar. The keys sit below the field that has the focus. */
  function mathTools(card) {
    let mode = mtMode(), target = null, kind = "math", page = "123", hideTimer = null;
    const box = el("div", { class: "lw-mt", role: "toolbar", "aria-label": "Mathematische Zeichen" });
    const anchors = new Map();
    const keyBtn = (k, cls) => {
      const b = el("button", { class: "lw-mt-key" + (cls ? " " + cls : ""), type: "button", "aria-label": k.n, html: k.html || math(k.t) });
      // pointerdown with preventDefault keeps the focus in the field, so the caret stays where it is
      b.addEventListener("pointerdown", (e) => { e.preventDefault(); k.act ? k.act() : insert(k.i); });
      b.addEventListener("click", (e) => { e.preventDefault(); if (e.detail === 0) (k.act ? k.act() : insert(k.i)); });
      return b;
    };
    function insert(tpl) {
      const inp = target;
      if (!inp || inp.readOnly) return;
      const v = inp.value;
      const s0 = inp.selectionStart == null ? v.length : inp.selectionStart, s1 = inp.selectionEnd == null ? s0 : inp.selectionEnd;
      const sel = v.slice(s0, s1);
      const at = tpl.indexOf("‸");
      const text = at >= 0 ? tpl.replace("‸", sel) : tpl;
      const caret = at >= 0 ? s0 + at + sel.length : s0 + text.length;
      inp.value = v.slice(0, s0) + text + v.slice(s1);
      try { inp.setSelectionRange(caret, caret); } catch (e) { /* older WebKit */ }
      inp.dispatchEvent(new Event("input", { bubbles: true }));
    }
    function move(d) {
      const inp = target;
      if (!inp) return;
      const c = Math.max(0, Math.min(inp.value.length, (inp.selectionStart || 0) + d));
      try { inp.setSelectionRange(c, c); } catch (e) { /* older WebKit */ }
    }
    function erase() {
      const inp = target;
      if (!inp || inp.readOnly) return;
      const v = inp.value;
      const s0 = inp.selectionStart == null ? v.length : inp.selectionStart, s1 = inp.selectionEnd == null ? s0 : inp.selectionEnd;
      if (s0 === s1 && s0 === 0) return;
      const a0 = s0 === s1 ? s0 - 1 : s0;
      inp.value = v.slice(0, a0) + v.slice(s1);
      try { inp.setSelectionRange(a0, a0); } catch (e) { /* older WebKit */ }
      inp.dispatchEvent(new Event("input", { bubbles: true }));
    }
    const apply = (inp) => inp.setAttribute("inputmode", mode === "pad" ? "none" : "text");
    function setMode(m) {
      mode = m;
      try { localStorage.setItem(MT_PREF, m === "pad" ? "tastatur" : "leiste"); } catch (e) { /* private mode */ }
      anchors.forEach((a, inp) => { if (a.kind === "math") apply(inp); });
      paint();
      // the new input mode takes effect when the field gets the focus again, still inside the tap
      if (target) { const t0 = target; t0.blur(); t0.focus(); }
    }
    function paint() {
      box.innerHTML = "";
      const pad = mode === "pad" && kind === "math";
      box.classList.toggle("pad", pad);
      if (!pad) {
        const row = el("div", { class: "lw-mt-bar" });
        MT_BAR.forEach((k) => row.append(keyBtn(k)));
        box.append(row);
        if (kind === "math") box.append(el("div", { class: "lw-mt-foot" }, [keyBtn({ n: "Mathe-Tastatur", html: "Mathe-Tastatur", act: () => setMode("pad") }, "wide")]));
        return;
      }
      const grid = el("div", { class: "lw-mt-grid" });
      MT_PAD[page].forEach((k) => grid.append(keyBtn(k)));
      const tabs = el("div", { class: "lw-mt-tabs" });
      MT_PAGES.forEach(([id, label]) => {
        const b = keyBtn({ n: "Seite " + label, html: esc(label), act: () => { page = id; paint(); } }, "tab" + (id === page ? " on" : ""));
        tabs.append(b);
      });
      const ctl = el("div", { class: "lw-mt-ctl" }, [
        keyBtn({ n: "Leerzeichen", html: "Leer", act: () => insert(" ") }, "wide"),
        keyBtn({ n: "Zeichen nach links", html: "←", act: () => move(-1) }),
        keyBtn({ n: "Zeichen nach rechts", html: "→", act: () => move(1) }),
        keyBtn({ n: "Zeichen löschen", html: "⌫", act: erase }),
        keyBtn({ n: "Systemtastatur", html: "Tastatur", act: () => setMode("bar") }, "wide"),
      ]);
      box.append(tabs, grid, ctl);
    }
    function show(inp) {
      clearTimeout(hideTimer);
      target = inp;
      const a = anchors.get(inp);
      kind = a.kind;
      a.after.after(box);
      box.classList.remove("hidden");
      paint();
    }
    function bind(inp, k, after) {
      anchors.set(inp, { kind: k, after: after || inp });
      if (k === "math") apply(inp);
      inp.addEventListener("focus", () => show(inp));
      inp.addEventListener("blur", () => {
        clearTimeout(hideTimer);
        hideTimer = setTimeout(() => { if (!anchors.has(document.activeElement)) box.classList.add("hidden"); }, 200);
      });
    }
    return {
      bind,
      unbind(inp) { anchors.delete(inp); if (target === inp) { target = null; box.remove(); } },
      hide() { box.remove(); target = null; },
      insert,
    };
  }

  function selfTask(step) {
    if (step.task) return step.task;
    const keep = splitSentences(step.md || "").filter((x) => !/Baustein|Wähle für|Ordne|Lücke|Fülle|Begründung wählen|Begründung aus/i.test(x));
    const t = keep.join(" ").replace(/\bBaue\b/g, "Führe").trim();
    return t || "Beweise die Behauptung selbst.";
  }

  function selfDerive(step, ctx) {
    const card = shell(Object.assign({}, step, { md: null, label: step.selfLabel || "Selbst herleiten" }), ctx);
    card.classList.add("lw-hl");
    card.append(mdEl(selfTask(step)));
    // selfGiven / selfClaim: what the task states when it is not built from blocks (null hides the line), so the
    // head does not give away the approach (the assumption of a proof by contradiction, say)
    proofHead(Object.assign({}, step, "selfGiven" in step ? { given: step.selfGiven } : {}, "selfClaim" in step ? { claim: step.selfClaim } : {}), card);
    const fb = feedbackBox();
    const tools = mathTools(card);
    const model = proofBlocks(step.steps, "s");
    const canSort = model.length >= 2;
    let locked = false, phase = "write", slips = 0, sortHelp = false, helpSolved = false, orderInst = null;
    const changed = () => { fb.hide(); ctx.changed(); };

    // 1. the approach in words
    const approach = el("textarea", { class: "lw-input lw-hl-approach", rows: "3", autocapitalize: "sentences", "aria-label": "Dein Ansatz",
      placeholder: "Welche Idee trägt den Beweis? Womit fängst du an, worauf willst du hinaus?" });
    approach.addEventListener("input", changed);
    const secA = el("div", { class: "lw-hl-sec" }, [el("div", { class: "lw-hl-title", text: "1 · Dein Ansatz" }), approach]);
    tools.bind(approach, "text");

    // 2. the derivation, one line after the other
    const list = el("ol", { class: "lw-hl-lines" });
    const rows = [];
    const renumber = () => rows.forEach((r, i) => { r.n.textContent = String(i + 1); });
    // display mode, so a line too wide for the phone breaks at its relations like every other formula
    const paintTex = (r) => { const v = r.input.value.trim(); r.tex.innerHTML = v ? math(mtTex(v), true) : ""; };
    const clearMarks = () => rows.forEach((r) => { r.li.classList.remove("correct", "wrong"); r.state.innerHTML = ""; });
    function addLine(text, why, focus) {
      const n = el("span", { class: "n" });
      const input = el("input", { class: "lw-input lw-hl-math", type: "text", autocomplete: "off", autocorrect: "off", autocapitalize: "off", spellcheck: "false",
        "aria-label": "Zeile", placeholder: rows.length ? "Nächste Zeile, z. B. = …" : "Erste Zeile, z. B. Sei n = 2k + 1" });
      input.value = text || "";
      const tex = el("div", { class: "lw-hl-tex", "aria-hidden": "true" });
      const state = el("div", { class: "lw-hl-state" });
      const whyIn = el("input", { class: "lw-input lw-hl-why", type: "text", autocomplete: "off", autocapitalize: "sentences", "aria-label": "Begründung", placeholder: "Warum darf ich das?" });
      whyIn.value = why || "";
      const del = el("button", { class: "lw-hl-del", type: "button", "aria-label": "Zeile löschen", html: ICON_CROSS });
      const li = el("li", { class: "lw-hl-line" }, [n, el("div", { class: "body" }, [el("div", { class: "lw-hl-row" }, [input, del]), tex, whyIn, state])]);
      const row = { li, n, input, why: whyIn, tex, state };
      input.addEventListener("input", () => { paintTex(row); clearMarks(); changed(); });
      whyIn.addEventListener("input", () => { clearMarks(); changed(); });
      const next = (e) => {
        if (e.key !== "Enter") return;
        e.preventDefault();
        if (e.target === input) { whyIn.focus(); return; }
        const k = rows.indexOf(row);
        if (k === rows.length - 1) addLine("", "", true); else rows[k + 1].input.focus();
      };
      input.addEventListener("keydown", next);
      whyIn.addEventListener("keydown", next);
      del.addEventListener("click", () => {
        if (locked) return;
        if (rows.length === 1) { input.value = ""; whyIn.value = ""; paintTex(row); }
        else { rows.splice(rows.indexOf(row), 1); tools.unbind(input); tools.unbind(whyIn); li.remove(); renumber(); }
        clearMarks(); changed();
      });
      rows.push(row);
      list.append(li);
      tools.bind(input, "math", tex);
      tools.bind(whyIn, "text");
      renumber();
      paintTex(row);
      if (focus) input.focus();
      return row;
    }
    const add = el("button", { class: "lw-hl-add", type: "button", text: "Zeile hinzufügen" });
    add.addEventListener("click", () => { if (!locked) addLine("", "", true); });
    const secB = el("div", { class: "lw-hl-sec" }, [
      el("div", { class: "lw-hl-title", text: "2 · Deine Herleitung" }),
      el("div", { class: "lw-hl-note", text: "Eine Aussage oder Umformung pro Zeile, darunter, warum sie gilt. Eine Zeile mit = am Anfang setzt die vorige fort. Rechnungen prüft die App selbst." }),
      list, add]);
    addLine("", "");

    // help: hints first, then the blocks of the proof to order
    const hints = [].concat(step.hints || (step.hint ? [step.hint] : [])).filter(Boolean);
    let shownHints = 0;
    const help = el("div", { class: "lw-help lw-hl-help" });
    const helpBtn = el("button", { class: "lw-hint-btn", type: "button" });
    const helpLabel = () => (shownHints < hints.length ? (shownHints ? "Noch ein Tipp" : "Ich komme nicht weiter") : canSort ? (hints.length ? "Bausteine zeigen" : "Ich komme nicht weiter: Bausteine zeigen") : "");
    helpBtn.textContent = helpLabel();
    function showBlocks() {
      sortHelp = true;
      S.helped = true;
      const sub = Object.assign({}, step, { selbst: false, md: "Ordne die Bausteine zu einem Beweis. Danach schreibst du ihn oben in eigenen Worten.", label: "Hilfe: Bausteine",
        hint: null, hints: null, way: [], explain: "", given: null, claim: null, image: null, chart: null, level: null });
      const inst = R.proof(sub, Object.assign({}, ctx, { changed() {} }));
      inst.el.classList.add("lw-hl-blocks");
      const go = el("button", { class: "lw-hl-add", type: "button", text: "Reihenfolge prüfen" });
      go.addEventListener("click", () => {
        if (!inst.canCheck()) return;
        const r = inst.check();
        if (r && r.correct) { helpSolved = true; if (inst.lock) inst.lock(); go.remove(); }
      });
      help.append(inst.el, go);
    }
    helpBtn.addEventListener("click", () => {
      if (locked) return;
      if (shownHints < hints.length) {
        help.append(el("div", { class: "lw-help-item hint" }, [el("div", { class: "lw-help-label", text: hints.length > 1 ? "Tipp " + (shownHints + 1) : "Tipp" }), mdEl(hints[shownHints])]));
        shownHints++;
      } else if (canSort) showBlocks();
      const l = helpLabel();
      if (l && !sortHelp) helpBtn.textContent = l; else helpBtn.remove();
    });

    // 3. the check the app evaluates: the steps of the model proof in order, the false blocks left out
    const secO = el("div", { class: "lw-hl-sec lw-hl-order", style: "display:none" });
    function openOrder(note) {
      secO.innerHTML = "";
      secO.append(el("div", { class: "lw-hl-title", text: "3 · Prüfung: Schritte ordnen" }));
      if (note) secO.append(el("div", { class: "lw-hl-note", text: note }));
      const sub = Object.assign({}, step, { selbst: false, mode: null, md: "Bring die Schritte des Beweises in die richtige Reihenfolge. Nicht jeder Baustein gehört dazu.", label: "Prüfung",
        hint: null, hints: null, way: [], explain: "", given: null, claim: null, image: null, chart: null, level: null });
      orderInst = R.proof(sub, Object.assign({}, ctx, { changed: () => { fb.hide(); ctx.changed(); } }));
      orderInst.el.classList.add("lw-hl-blocks");
      secO.append(orderInst.el);
      secO.style.display = "";
    }
    // 4. the model proof to read, after the check
    const secC = el("div", { class: "lw-hl-sec lw-hl-compare", style: "display:none" });
    function openCompare() {
      secC.innerHTML = "";
      secC.append(el("div", { class: "lw-hl-title", text: (orderInst ? "4" : "3") + " · Musterlösung" }));
      if (approach.value.trim()) secC.append(el("div", { class: "lw-hl-mine" }, [el("div", { class: "lw-help-label", text: "Dein Ansatz" }), el("div", { class: "lw-hl-mine-text", text: approach.value.trim() })]));
      const idea = step.approach || step.explain;
      if (idea) secC.append(el("div", { class: "lw-hl-idea" }, [el("div", { class: "lw-help-label", text: "Kernidee" }), mdEl(idea)]));
      const ol = el("ol", { class: "lw-hl-model" });
      model.forEach((m, i) => {
        const body = el("div", { class: "body" }, [mdEl(m.md)]);
        const why = m.why || m.by;
        if (why) body.append(el("details", { class: "lw-hl-fold" }, [el("summary", { text: "Warum?" }), mdEl(why)]));
        ol.append(el("li", { class: "lw-hl-mstep" }, [el("span", { class: "n", text: String(i + 1) }), body]));
      });
      secC.append(ol);
      secC.style.display = "";
    }
    const freeze = () => {
      // empty lines go; the rest shows as typeset formulas with their reasons
      rows.slice().forEach((r) => { if (!r.input.value.trim() && rows.length > 1) { rows.splice(rows.indexOf(r), 1); r.li.remove(); } });
      renumber();
      approach.readOnly = true;
      rows.forEach((r) => { r.input.readOnly = true; r.why.readOnly = true; });
      card.classList.add("lw-hl-frozen");
      tools.hide();
      helpBtn.remove();
      add.remove();
    };

    card.append(secA, secB, helpBtn, help, secO, secC, fb.el);
    const filled = () => rows.filter((r) => r.input.value.trim());
    const done = (head) => {
      openCompare();
      fb.show(true, head, (sortHelp ? "Schreibe den Beweis beim nächsten Mal ohne Bausteine. " : "") + (step.explain || ""));
    };
    return {
      el: card,
      question: true,
      primaryLabel: () => (phase === "order" ? "Reihenfolge prüfen" : "Herleitung prüfen"),
      canCheck() {
        if (locked) return false;
        if (phase === "order") return !!orderInst && orderInst.canCheck();
        return approach.value.trim().length >= 8 && filled().length > 0 && filled().every((r) => r.why.value.trim());
      },
      check() {
        if (phase === "write") {
          const res = mtCheckLines(rows.map((r) => r.input.value), ctx.seed + step.id + "|" + slips, step.vars);
          let first = -1, confirmed = 0;
          res.forEach((x, i) => {
            const r = rows[i];
            if (x.fail) {
              r.li.classList.add("wrong");
              r.state.innerHTML = ICON_CROSS + " <span>Diese Umformung stimmt nicht</span>";
              if (first < 0) first = i;
            } else if (x.ok) {
              confirmed++;
              r.li.classList.add("correct");
              r.state.innerHTML = ICON_CHECK + " <span>Rechnung stimmt</span>";
            }
          });
          if (first >= 0) {
            slips++;
            const f = res[first].fail;
            const name = (v) => (f.back[v] || v);
            const where = f.sample.show.length ? "Für " + f.sample.show.map((v) => "$" + mtTex(name(v)) + " = " + mtVal(f.sample.scope[v]).replace(",", "{,}") + "$").join(", ") + " ist" : "Hier ist";
            fb.show(false, "Zeile " + (first + 1) + " stimmt so nicht",
              where + " $" + mtTex(f.a) + "$ gleich " + mtVal(f.sample.a) + ", $" + mtTex(f.b) + "$ aber " + mtVal(f.sample.b) + ". Prüfe die Umformung und ändere die Zeile.");
            return { invalid: true };
          }
          freeze();
          // the blocks were already put in order as help: that was the check, it counts as helped
          if (helpSolved) { phase = "done"; done("Mit Hilfe der Bausteine"); return { correct: true, attempts: 1 + slips }; }
          phase = "order";
          openOrder((confirmed ? "Die Rechnungen, die die App prüfen kann, stimmen (" + confirmed + (confirmed === 1 ? " Zeile" : " Zeilen") + "). " : "")
            + "Zum Schluss prüft die App, ob du den Aufbau des Beweises kennst.");
          secO.scrollIntoView({ behavior: reduceMotion() ? "auto" : "smooth", block: "start" });
          return { pending: true };
        }
        const r = orderInst.check();
        if (r && r.correct) {
          phase = "done";
          done(sortHelp ? "Mit Hilfe der Bausteine" : "Herleitung geprüft");
          return { correct: true, attempts: S.attempts + slips };
        }
        return { correct: false };
      },
      reveal() {
        if (phase === "write") freeze();
        if (orderInst) orderInst.reveal();
        phase = "done";
        openCompare();
        fb.show(true, "Lösung", step.explain || "");
      },
      lock() {
        locked = true;
        freeze();
        if (orderInst && orderInst.lock) orderInst.lock();
      },
    };
  }

  // ------------------------------------------------------------------ estimate on a slider
  //
  // { "type": "estimate", "md": "…", "min": 0, "max": 100, "answer": 37, "tolerance": 5 | "relTolerance": 0.1,
  //   "step": 1, "digits": 0, "unit": "%", "log": false, "start": 50, "explain": "…" }
  const nfCache = {};
  const fmtNum = (v, d) => (nfCache[d] || (nfCache[d] = new Intl.NumberFormat("de-DE", { maximumFractionDigits: d, minimumFractionDigits: d }))).format(v).replace("-", "−");
  R.estimate = function (step, ctx) {
    const card = shell(step, ctx);
    const fb = feedbackBox();
    const min = +step.min, max = +step.max;
    const log = !!step.log && min > 0;
    const toPos = (v) => (log ? (Math.log(v) - Math.log(min)) / (Math.log(max) - Math.log(min)) : (v - min) / (max - min));
    const fromPos = (t) => (log ? Math.exp(Math.log(min) + t * (Math.log(max) - Math.log(min))) : min + t * (max - min));
    const digits = step.digits != null ? step.digits : 0;
    const unit = step.unit ? (/^°/.test(step.unit) ? "" : "\u202f") + step.unit : "";
    const fmt = (v, d) => fmtNum(v, d != null ? d : digits) + unit;
    const ansDigits = Math.min(3, Math.max(digits, (String(step.answer).split(".")[1] || "").length));
    const snap = (v) => (step.step ? Math.round(v / step.step) * step.step : v);
    const startV = step.start != null ? step.start : log ? Math.sqrt(min * max) : (min + max) / 2;
    const value = el("div", { class: "lw-estimate-value", "aria-live": "polite" });
    const input = el("input", { type: "range", min: 0, max: 1000, step: 1, value: Math.round(toPos(startV) * 1000), "aria-label": "Schätzwert" });
    const truth = el("div", { class: "lw-estimate-truth" });
    const track = el("div", { class: "lw-estimate-track lw-slider" }, [input, truth]);
    const ends = el("div", { class: "lw-estimate-ends" }, [el("span", { text: fmt(min) }), el("span", { text: fmt(max) })]);
    card.append(el("div", { class: "lw-estimate" }, [value, track, ends]));
    hintButton(step, card);
    card.append(fb.el);
    let touched = false, locked = false;
    const current = () => snap(fromPos(+input.value / 1000));
    function paint() { value.textContent = fmt(current()); input.style.setProperty("--p", +input.value / 10 + "%"); }
    input.addEventListener("input", () => { touched = true; paint(); fb.hide(); truth.classList.remove("show"); ctx.changed(); });
    paint();
    const tol = () => (step.tolerance != null ? +step.tolerance : step.relTolerance != null ? Math.abs(step.answer) * step.relTolerance : (max - min) * 0.05);
    function showTruth() {
      truth.style.left = "calc(14px + (100% - 28px) * " + toPos(step.answer) + ")";
      truth.setAttribute("data-label", fmt(step.answer, ansDigits));
      truth.classList.add("show");
    }
    const body = () => "Richtiger Wert: **" + fmt(step.answer, ansDigits) + "**." + (step.explain ? "\n\n" + step.explain : "");
    return {
      el: card,
      question: true,
      canCheck: () => !locked && touched,
      check() {
        const diff = current() - step.answer;
        const ok = Math.abs(diff) <= tol() + 1e-9;
        if (ok) { showTruth(); fb.show(true, Math.abs(diff) <= tol() / 3 ? "Sehr gut geschätzt" : "Gut geschätzt", body()); }
        else fb.show(false, diff > 0 ? "Zu hoch" : "Zu niedrig", step.wrong || "Dein Wert liegt noch außerhalb des Spielraums.");
        return { correct: ok };
      },
      reveal() { input.value = Math.round(toPos(step.answer) * 1000); paint(); showTruth(); fb.show(true, "Lösung", body()); },
      lock() { locked = true; input.disabled = true; },
    };
  };

  // ------------------------------------------------------------------ place events on a timeline
  //
  // { "type": "timeline", "md": "…", "items": [{"md": "…", "year": 1776}], "start": 1700, "end": 2000,
  //   "tolerance": 10, "explain": "…" }
  // Tap an event, then the spot on the axis. Each event counts within ± tolerance years.
  // Years before Christ are negative (−3300 is 3300 v. Chr.); an axis that ends before year 0 counts backwards.
  const SVGNS = "http://www.w3.org/2000/svg";
  const sv = (tag, attrs, parent) => { const n = document.createElementNS(SVGNS, tag); for (const k in attrs || {}) n.setAttribute(k, attrs[k]); if (parent) parent.append(n); return n; };
  R.timeline = function (step, ctx) {
    const card = shell(step, ctx);
    const fb = feedbackBox();
    const items = (step.items || []).map((it, i) => Object.assign({ i }, it));
    const from = +step.start, to = +step.end;
    const tol = step.tolerance != null ? +step.tolerance : Math.max(1, Math.round((to - from) / 25));
    const W = 360, H = 92, X0 = 16, X1 = W - 16, AY = 54;
    const xOf = (y) => X0 + ((y - from) / (to - from)) * (X1 - X0);
    const yearOf = (x) => Math.round(from + ((x - X0) / (X1 - X0)) * (to - from));
    const svg = sv("svg", { viewBox: "0 0 " + W + " " + H, class: "lw-tl-svg", role: "img", "aria-label": "Zeitstrahl von " + from + " bis " + to });
    const span = to - from;
    const major = span > 8000 ? 2000 : span > 4000 ? 1000 : span > 1200 ? 500 : span > 600 ? 100 : span > 250 ? 50 : span > 120 ? 20 : span > 50 ? 10 : 5;
    const bce = to <= 0;
    const yr = (y) => (y < 0 ? -y + " v. Chr." : String(y));
    sv("line", { x1: X0, y1: AY, x2: X1, y2: AY, class: "lw-tl-axis" }, svg);
    for (let y = Math.ceil(from / major) * major; y <= to; y += major) {
      sv("line", { x1: xOf(y), y1: AY - 4, x2: xOf(y), y2: AY + 4, class: "lw-tl-tick" }, svg);
      const t = sv("text", { x: xOf(y), y: AY + 18, class: "lw-tl-year" }, svg);
      t.textContent = bce ? String(-y) : y < 0 ? -y + " v." : String(y);
    }
    if (bce) { const t = sv("text", { x: X1, y: AY - 10, class: "lw-tl-year lw-tl-era" }, svg); t.textContent = "v. Chr."; }
    const marks = sv("g", null, svg);
    const placed = new Map();
    let picked = items.length ? 0 : null;
    let locked = false, judged = false, solved = false;
    const chipsBox = el("div", { class: "lw-tl-chips" });
    const chips = items.map((it) => {
      const c = el("button", { class: "lw-chip", type: "button" }, [el("span", { class: "n", text: String(it.i + 1) }), el("span", { class: "body lw-md", html: md(it.md) }), el("span", { class: "lw-tl-when" })]);
      c.addEventListener("click", () => { if (locked) return; picked = picked === it.i ? null : it.i; judged = false; paint(); });
      chipsBox.append(c);
      return c;
    });
    svg.addEventListener("click", (e) => {
      if (locked || picked == null) return;
      const pt = svg.createSVGPoint();
      pt.x = e.clientX; pt.y = e.clientY;
      const m = svg.getScreenCTM();
      if (!m) return;
      const p = pt.matrixTransform(m.inverse());
      placed.set(picked, Math.max(from, Math.min(to, yearOf(p.x))));
      const next = items.find((it) => !placed.has(it.i));
      picked = next ? next.i : null;
      judged = false;
      fb.hide();
      ctx.changed();
      paint();
    });
    const good = (it) => placed.has(it.i) && Math.abs(placed.get(it.i) - it.year) <= tol;
    function paint() {
      while (marks.firstChild) marks.removeChild(marks.firstChild);
      // alternate above and below when markers come close, so numbers stay readable
      const order = items.filter((it) => placed.has(it.i)).sort((a, b) => placed.get(a.i) - placed.get(b.i));
      let lastX = -99, up = true;
      order.forEach((it) => {
        const x = xOf(placed.get(it.i));
        up = x - lastX < 22 ? !up : true;
        lastX = x;
        const y = up ? AY - 22 : AY + 32;
        const cls = "lw-tl-mark" + (judged || solved ? (good(it) ? " ok" : " no") : "") + (picked === it.i ? " picked" : "");
        const g = sv("g", { class: cls }, marks);
        sv("line", { x1: x, y1: AY, x2: x, y2: up ? y + 8 : y - 8, class: "lw-tl-stem" }, g);
        sv("circle", { cx: x, cy: y, r: 9 }, g);
        const t = sv("text", { x, y: y + 0.5 }, g);
        t.textContent = String(it.i + 1);
      });
      chips.forEach((c, k) => {
        const it = items[k];
        c.classList.toggle("picked", picked === k);
        c.classList.toggle("paired", placed.has(k));
        c.classList.remove("correct", "wrong");
        const when = c.querySelector(".lw-tl-when");
        when.textContent = placed.has(k) ? yr(placed.get(k)) : "";
        if (judged || solved) {
          c.classList.add(good(it) ? "correct" : "wrong");
          if (!good(it) && placed.has(k)) when.textContent = yr(placed.get(k)) + (placed.get(k) > it.year ? ", früher" : ", später");
        }
      });
    }
    card.append(el("div", { class: "lw-tl" }, [svg]), el("div", { class: "lw-pool-label", text: "Ereignis antippen, dann die Stelle auf dem Zeitstrahl" }), chipsBox);
    hintButton(step, card);
    card.append(fb.el);
    paint();
    return {
      el: card,
      question: true,
      canCheck: () => !locked && placed.size === items.length,
      check() {
        judged = true;
        const ok = items.every(good);
        paint();
        if (ok) fb.show(true, "Richtig eingeordnet", step.explain);
        else fb.show(false, "Noch nicht", step.wrong || "Die rot markierten Ereignisse liegen mehr als " + tol + " Jahre daneben. Die Angabe neben dem Ereignis sagt, in welche Richtung.");
        return { correct: ok };
      },
      reveal() {
        items.forEach((it) => placed.set(it.i, it.year));
        solved = true;
        picked = null;
        paint();
        fb.show(true, "Lösung", step.explain);
      },
      lock() { locked = true; picked = null; paint(); },
    };
  };

  // ------------------------------------------------------------------ four-field table
  //
  // { "type": "quadrant", "md": "…", "x": ["links", "rechts"], "y": ["oben", "unten"], "xLabel": "…", "yLabel": "…",
  //   "cells": ["Name oben links", "oben rechts", "unten links", "unten rechts"], "items": [{"md": "…", "cell": 0}], "explain": "…" }
  R.quadrant = function (step, ctx) {
    const card = shell(step, ctx);
    const fb = feedbackBox();
    const items = shuffled((step.items || []).map((it, i) => Object.assign({ i }, it)), ctx.seed + step.id);
    const where = new Map();
    let picked = null, locked = false, judged = false;
    const grid = el("div", { class: "lw-quad" });
    const xs = step.x || ["", ""], ys = step.y || ["", ""];
    grid.append(el("div", { class: "lw-quad-corner", text: step.yLabel && step.xLabel ? step.yLabel + " / " + step.xLabel : "" }));
    xs.forEach((t) => grid.append(el("div", { class: "lw-quad-xh lw-md", html: md(t) })));
    const cells = [];
    for (let r = 0; r < 2; r++) {
      grid.append(el("div", { class: "lw-quad-yh lw-md", html: md(ys[r]) }));
      for (let c = 0; c < 2; c++) {
        const k = r * 2 + c;
        const cell = el("button", { class: "lw-quad-cell", type: "button", "aria-label": "Feld " + (step.cells ? step.cells[k] : k + 1) });
        if (step.cells && step.cells[k]) cell.append(el("div", { class: "lw-quad-name", text: step.cells[k] }));
        const holder = el("div", { class: "lw-quad-items" });
        cell.append(holder);
        cell.addEventListener("click", () => {
          if (locked || picked == null) return;
          where.set(picked, k);
          picked = null;
          judged = false;
          fb.hide();
          ctx.changed();
          paint();
        });
        grid.append(cell);
        cells.push(holder);
      }
    }
    const pool = el("div", { class: "lw-quad-pool" });
    const chipOf = new Map();
    items.forEach((it) => {
      const c = el("button", { class: "lw-chip small", type: "button" }, [el("span", { class: "body lw-md", html: md(it.md) })]);
      c.addEventListener("click", (e) => {
        e.stopPropagation();
        if (locked) return;
        if (where.has(it.i)) { where.delete(it.i); picked = it.i; } else picked = picked === it.i ? null : it.i;
        judged = false;
        fb.hide();
        ctx.changed();
        paint();
      });
      chipOf.set(it.i, c);
    });
    function paint() {
      cells.forEach((h) => (h.innerHTML = ""));
      pool.innerHTML = "";
      items.forEach((it) => {
        const c = chipOf.get(it.i);
        c.classList.toggle("picked", picked === it.i);
        c.classList.remove("correct", "wrong");
        if (where.has(it.i)) {
          if (judged) c.classList.add(where.get(it.i) === it.cell ? "correct" : "wrong");
          cells[where.get(it.i)].append(c);
        } else pool.append(c);
      });
      pool.style.display = pool.children.length ? "" : "none";
    }
    card.append(grid, el("div", { class: "lw-pool-label", text: "Begriff antippen, dann das passende Feld" }), pool);
    hintButton(step, card);
    card.append(fb.el);
    paint();
    return {
      el: card,
      question: true,
      canCheck: () => !locked && where.size === items.length,
      check() {
        judged = true;
        const ok = items.every((it) => where.get(it.i) === it.cell);
        paint();
        if (ok) fb.show(true, "Richtig", step.explain);
        else fb.show(false, "Nicht ganz", step.wrong || "Die rot markierten Begriffe stehen im falschen Feld. Tippe sie an, um sie neu zu setzen.");
        return { correct: ok };
      },
      reveal() {
        items.forEach((it) => where.set(it.i, it.cell));
        picked = null;
        judged = true;
        paint();
        fb.show(true, "Lösung", step.explain);
      },
      lock() { locked = true; },
    };
  };

  // ------------------------------------------------------------------ a vault note as a learning task
  //
  // { "type": "note", "title": "…", "path": "02 Wiki/…/Name.md", "review": false,
  //   "sections": [{ "title": "…", "blocks": [{ "md": "…" } | { "image": "vault:Datei.svg", "caption": "…" }] }] }
  // The note opens section by section ("Weiterlesen"). Display formulas start covered: recall them first, then tap.
  // Graphics come from the vault and follow light and dark mode. At the end the learner says how well it sits.
  /** Step size 1, 2 or 5 times a power of ten for about four axis intervals. */
  function niceStep(raw) {
    const p = Math.pow(10, Math.floor(Math.log10(raw || 1)));
    const f = raw / p;
    return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10) * p;
  }
  /** A chart block of a note (Obsidian Charts): { type: "line" | "bar", labels, series: [{ title, data }] }.
   *  Drawn as SVG in the colours of the page, so it follows light and dark mode. */
  function chartEl(ch) {
    const W = 320, H = 190, L = 42, Rm = 10, T = 12, B = 34;
    const series = (ch.series || []).filter((s) => (s.data || []).length);
    const labels = ch.labels || [];
    const all = [].concat(...series.map((s) => s.data.filter((v) => typeof v === "number" && isFinite(v))));
    if (!all.length || !labels.length) return el("div");
    let lo = Math.min(0, ...all), hi = Math.max(...all);
    if (hi === lo) hi = lo + 1;
    const step = niceStep((hi - lo) / 4);
    lo = Math.floor(lo / step) * step;
    hi = Math.ceil(hi / step) * step;
    const y = (v) => T + (H - T - B) * (1 - (v - lo) / (hi - lo));
    const slot = (W - L - Rm) / labels.length;
    const x = (i) => (ch.type === "bar" || labels.length === 1 ? L + slot * (i + 0.5) : L + (i * (W - L - Rm)) / (labels.length - 1));
    const colors = ["var(--accent)", "var(--orange)", "var(--green)", "var(--blue)", "var(--red)"];
    const tick = (v) => String(+v.toFixed(6)).replace(".", ",");
    let svg = '<svg viewBox="0 0 ' + W + " " + H + '" class="lw-chart" role="img" aria-label="' + esc(series.map((s) => s.title).join(", ")) + '">';
    for (let v = lo; v <= hi + step / 2; v += step) {
      svg += '<line x1="' + L + '" x2="' + (W - Rm) + '" y1="' + y(v).toFixed(1) + '" y2="' + y(v).toFixed(1) + '" class="grid"/>';
      svg += '<text x="' + (L - 5) + '" y="' + (y(v) + 3.5).toFixed(1) + '" text-anchor="end" class="tick">' + esc(tick(v)) + "</text>";
    }
    svg += '<line x1="' + L + '" x2="' + L + '" y1="' + T + '" y2="' + (H - B) + '" class="axis"/>';
    const every = ch.type === "bar" ? 1 : Math.ceil(labels.length / 8);
    labels.forEach((lab, i) => {
      if (i % every === 0 || i === labels.length - 1) svg += '<text x="' + x(i).toFixed(1) + '" y="' + (H - B + 14) + '" text-anchor="middle" class="tick">' + esc(String(lab)) + "</text>";
    });
    if (ch.type === "bar") {
      const n = series.length, bw = Math.min(26, (slot * 0.72) / n);
      labels.forEach((lab, i) => series.forEach((s, k) => {
        const v = s.data[i];
        if (typeof v !== "number") return;
        const bx = x(i) - (n * bw) / 2 + k * bw;
        svg += '<rect x="' + bx.toFixed(1) + '" y="' + Math.min(y(v), y(Math.max(lo, 0))).toFixed(1) + '" width="' + (bw - 2).toFixed(1) + '" height="' + Math.abs(y(Math.max(lo, 0)) - y(v)).toFixed(1) + '" rx="2" style="fill:' + colors[k % colors.length] + '"/>';
      }));
    } else {
      series.forEach((s, k) => {
        const pts = s.data.map((v, i) => (typeof v === "number" ? x(i).toFixed(1) + "," + y(v).toFixed(1) : null)).filter(Boolean);
        svg += '<polyline points="' + pts.join(" ") + '" style="fill:none;stroke:' + colors[k % colors.length] + ';stroke-width:2.2;stroke-linejoin:round"/>';
        pts.forEach((p) => { const [cx, cy] = p.split(","); svg += '<circle cx="' + cx + '" cy="' + cy + '" r="2.6" style="fill:' + colors[k % colors.length] + '"/>'; });
      });
    }
    svg += "</svg>";
    const legend = el("div", { class: "lw-chart-legend" }, series.map((s, k) => el("span", {}, [el("i", { style: "background:" + colors[k % colors.length] }), el("span", { text: s.title || "" })])));
    return el("figure", { class: "lw-chart-box", html: svg }, [legend]);
  }

  R.note = function (step, ctx) {
    const card = shell(Object.assign({}, step, { md: null, image: null }), ctx);
    card.classList.add("lw-note-step");
    card.append(el("div", { class: "lw-note-head" }, [
      el("div", { class: "lw-note-kicker", text: "Aus deiner Notiz im Vault" }),
      el("div", { class: "lw-note-title", text: step.title || "" }),
    ]));
    if (step.md) card.append(mdEl(step.md));
    const secs = (step.sections || []).map((sec, k) => {
      const box = el("section", { class: "lw-note-sec" + (k === 0 ? " open" : "") });
      if (sec.title) box.append(el("div", { class: "lw-note-sec-title lw-md", html: md(sec.title).replace(/^<p>|<\/p>$/g, "") }));
      for (const b of sec.blocks || []) {
        if (b.image) {
          const img = el("img", { src: ctx.asset(b.image), alt: b.caption || "", class: "lw-step-img", loading: "lazy" });
          img.addEventListener("error", () => img.replaceWith(el("div", { class: "lw-vault-missing", text: "Hier steht eine Grafik aus deinem Vault. Sie erscheint, sobald der Vault in den Einstellungen verbunden ist." })));
          if (window.GraphicFit) window.GraphicFit.fit(img);
          box.append(img);
          if (b.caption) box.append(el("div", { class: "lw-step-caption lw-md", html: md(b.caption) }));
        } else if (b.chart) {
          box.append(chartEl(b.chart));
        } else if (b.md) {
          box.append(mdEl(b.md));
        }
      }
      // display formulas: first recall, then uncover
      box.querySelectorAll(".katex-display").forEach((f) => {
        const wrap = el("div", { class: "lw-recall" });
        f.replaceWith(wrap);
        wrap.append(f);
        const cover = el("button", { type: "button", class: "lw-recall-cover", text: "Formel erst selbst aufschreiben, dann antippen" });
        cover.addEventListener("click", () => { wrap.classList.add("open"); cover.remove(); });
        wrap.append(cover);
      });
      return box;
    });
    const count = el("div", { class: "lw-note-count" });
    card.append(...secs, count);
    // the question about the note: any question type ("check": { "type": "choice", … }), evaluated like a task of
    // its own. It appears once every section has been read; without one the note is reading only.
    const spec = step.check && R[step.check.type] && step.check.type !== "note" ? step.check : null;
    let sub = null;
    if (spec) {
      try {
        sub = R[spec.type](Object.assign({ label: "Frage zur Notiz" }, spec, { id: (step.id || "notiz") + "-frage" }), ctx);
      } catch (e) {
        sub = null;
        post({ type: "error", message: "Frage zur Notiz " + (step.id || "") + ": " + e.message });
      }
    }
    if (sub) {
      sub.el.classList.add("lw-note-check");
      sub.el.style.display = "none";
      card.append(sub.el);
    }
    let shown = Math.min(1, secs.length);
    const paint = () => {
      count.textContent = secs.length > 1 ? "Abschnitt " + shown + " von " + secs.length : "";
      if (sub && shown >= secs.length) sub.el.style.display = "";
    };
    paint();
    const openNext = () => {
      const next = secs[shown++];
      next.classList.add("open");
      paint();
      requestAnimationFrame(() => next.scrollIntoView({ behavior: reduceMotion() ? "auto" : "smooth", block: "start" }));
    };
    if (!sub) {
      // reading only (a note whose question is not written yet): every section open, nothing to rate
      secs.forEach((x) => x.classList.add("open"));
      count.textContent = "";
      return { el: card, question: false };
    }
    return {
      el: card,
      question: true,
      primaryLabel: () => (shown < secs.length ? "Weiterlesen" : sub.primaryLabel ? sub.primaryLabel() : S.attempts > 0 ? "Erneut prüfen" : "Prüfen"),
      canCheck: () => shown < secs.length || sub.canCheck(),
      check() {
        if (shown < secs.length) {
          openNext();
          if (shown >= secs.length) requestAnimationFrame(() => sub.el.scrollIntoView({ behavior: reduceMotion() ? "auto" : "smooth", block: "nearest" }));
          return { pending: true };
        }
        return sub.check();
      },
      reveal() { secs.forEach((x) => x.classList.add("open")); shown = secs.length; paint(); if (sub.reveal) sub.reveal(); },
      lock() { if (sub.lock) sub.lock(); },
    };
  };

  R.reveal = function (step, ctx) {
    const card = shell(step, ctx);
    const sol = el("div", { class: "lw-reveal" }, [mdEl(step.solution)]);
    const self = el("div", { class: "lw-self", style: "display:none" });
    const good = el("button", { class: "good", type: "button", text: step.goodLabel || "Hatte ich" });
    const bad = el("button", { class: "bad", type: "button", text: step.badLabel || "Noch unsicher" });
    self.append(bad, good);
    card.append(sol, self);
    let rating = null;
    let opened = false;
    const rate = (r) => { rating = r; good.classList.toggle("on", r === true); bad.classList.toggle("on", r === false); ctx.changed(); };
    good.addEventListener("click", () => rate(true));
    bad.addEventListener("click", () => rate(false));
    return {
      el: card,
      question: true,
      selfCheck: true,
      primaryLabel: () => (opened ? (rating == null ? "Einschätzen" : "Weiter") : "Aufdecken"),
      canCheck: () => !opened || rating != null,
      check() {
        if (!opened) {
          opened = true; sol.classList.add("open"); self.style.display = "flex";
          return { pending: true };
        }
        return { correct: rating === true, self: true };
      },
      reveal() { opened = true; sol.classList.add("open"); },
      lock() { good.setAttribute("disabled", ""); bad.setAttribute("disabled", ""); },
    };
  };

  // ------------------------------------------------------------------ check questions of a written task
  // A written task (rubric, essay) is not marked by the learner: "check" holds one question or a list of questions
  // (any evaluated type) about the core of the task, and the app grades those. Points follow the share answered right.
  function checkPart(specs, ctx, baseId, title, note) {
    const list = [].concat(specs || []).filter((q) => q && R[q.type] && !["note", "rubric", "essay", "reveal"].includes(q.type));
    const box = el("div", { class: "lw-check-part" });
    if (title) box.append(el("div", { class: "lw-subtitle", text: title }));
    if (note) box.append(el("div", { class: "lw-hl-note", text: note }));
    const subs = [];
    list.forEach((q, k) => {
      try {
        const inst = R[q.type](Object.assign({ label: list.length > 1 ? "Frage " + (k + 1) : "Frage" }, q, { id: baseId + "-frage" + (k + 1) }), ctx);
        inst.el.classList.add("lw-note-check");
        box.append(inst.el);
        subs.push({ inst, ok: false });
      } catch (e) {
        post({ type: "error", message: "Prüffrage " + baseId + ": " + e.message });
      }
    });
    return {
      el: box,
      count: subs.length,
      canCheck: () => subs.length > 0 && subs.every((x) => x.ok || x.inst.canCheck()),
      check() {
        subs.forEach((x) => {
          if (x.ok) return;
          let r = null;
          try { r = x.inst.check(); } catch (e) { r = null; }
          x.ok = !!(r && r.correct);
          if (x.ok && x.inst.lock) x.inst.lock();
        });
        const k = subs.filter((x) => x.ok).length;
        return { k, n: subs.length };
      },
      reveal() { subs.forEach((x) => { if (!x.ok && x.inst.reveal) x.inst.reveal(); }); },
      lock() { subs.forEach((x) => { if (x.inst.lock) x.inst.lock(); }); },
    };
  }

  // ------------------------------------------------------------------ exam task with a marking scheme (Abitur)
  // { "type": "rubric", "part": "1.2", "md": "task", "points": 6, "solution": "Erwartungshorizont",
  //   "criteria": [{ "md": "…", "points": 2 }, …] }
  // Worked on paper or the notepad; afterwards the learner marks the own answer against the expected one.
  R.rubric = function (step, ctx) {
    const card = shell(step, ctx);
    const crits = step.criteria || [];
    const max = step.points || crits.reduce((s, c) => s + (c.points || 1), 0) || 1;
    const label = card.querySelector(".lw-step-label");
    // Bewertungseinheiten in Abitur exams, Punkte in university exams
    const unit = (S.exam && S.exam.unit) || (S.lesson && S.lesson.unit) || "BE";
    // plain: questions of the library (own notes): points to tick off, without exam units
    const plain = !!step.plain;
    if (step.part) label.append(el("span", { class: "lw-be", text: "Aufgabe " + step.part }));
    if (!plain) label.append(el("span", { class: "lw-be", text: max + " " + unit }));
    if (step.operator) card.append(el("div", { class: "lw-operator lw-md", html: md("**" + step.operator.word + "**: " + step.operator.means) }));
    if (step.check && !plain) {
      // the app grades the questions about the core; the expected solution follows as reading
      const part = checkPart(step.check, ctx, step.id || step.part || "aufgabe", "Prüfung",
        "Löse die Aufgabe auf Papier oder im Notizblatt. Dann beantworte die Frage dazu, die App wertet sie aus.");
      const sol = el("div", { class: "lw-reveal lw-rubric-sol" }, [el("div", { class: "lw-rubric-head", text: "Erwartungshorizont" }), mdEl(step.solution || "")]);
      if (crits.length) sol.append(el("ul", { class: "lw-rubric-list" }, crits.map((c) => el("li", { class: "lw-md", html: md(c.md) + (c.points ? " (" + c.points + " " + unit + ")" : "") }))));
      card.append(part.el, sol);
      let last = null;
      return {
        el: card,
        question: true,
        canCheck: () => part.canCheck(),
        check() {
          const r = part.check();
          const ok = r.n > 0 && r.k === r.n;
          if (ok) sol.classList.add("open");
          last = { correct: ok, points: r.n ? (max * r.k) / r.n : 0, max };
          return last;
        },
        reveal() { part.reveal(); sol.classList.add("open"); },
        lock() { part.lock(); },
      };
    }
    const sol = el("div", { class: "lw-reveal lw-rubric-sol" }, [el("div", { class: "lw-rubric-head", text: plain ? "Das gehört zur Antwort" : "Erwartungshorizont" }), mdEl(step.solution || "")]);
    const box = el("div", { class: "lw-rubric", style: "display:none" });
    let awarded = 0, opened = false, locked = false;
    const total = el("div", { class: "lw-rubric-total" });
    const rows = crits.map((c) => {
      const pts = c.points || 1;
      const b = el("button", { class: "lw-crit", type: "button", role: "checkbox", "aria-checked": "false" }, [el("span", { class: "box" }), el("span", { class: "body lw-md", html: md(c.md) }), plain ? null : el("span", { class: "pts", text: pts + " " + unit })]);
      b.addEventListener("click", () => {
        if (locked) return;
        const on = !b.classList.contains("on");
        b.classList.toggle("on", on);
        b.setAttribute("aria-checked", on ? "true" : "false");
        tally();
        ctx.changed();
      });
      box.append(b);
      return { b, pts };
    });
    if (!rows.length) {
      const pick = el("div", { class: "w-btns lw-rubric-pts" });
      for (let k = 0; k <= max; k++) {
        const b = el("button", { class: "w-btn", type: "button", text: String(k) });
        b.addEventListener("click", () => { if (locked) return; awarded = k; [...pick.children].forEach((x, i) => x.classList.toggle("on", i === k)); tally(); ctx.changed(); });
        pick.append(b);
      }
      box.append(el("div", { class: "lw-subtitle", text: unit === "BE" ? "Wie viele Bewertungseinheiten gibst du dir?" : "Wie viele Punkte gibst du dir?" }), pick);
    } else {
      box.prepend(el("div", { class: "lw-subtitle", text: "Hake ab, was deine Lösung enthält:" }));
    }
    box.append(total);
    function tally() {
      if (rows.length) awarded = rows.reduce((s, x) => s + (x.b.classList.contains("on") ? x.pts : 0), 0);
      total.textContent = plain ? awarded + " von " + max + " Punkten" : awarded + " von " + max + " " + unit;
    }
    tally();
    card.append(sol, box);
    const open = () => { opened = true; sol.classList.add("open"); box.style.display = ""; };
    return {
      el: card,
      question: true,
      selfCheck: true,
      primaryLabel: () => (opened ? "Bewertung übernehmen" : plain ? "Antwort zeigen" : "Erwartungshorizont zeigen"),
      canCheck: () => true,
      check() {
        if (!opened) { open(); return { pending: true }; }
        tally();
        return { correct: awarded >= max / 2, self: true, points: awarded, max };
      },
      reveal: open,
      lock() { locked = true; rows.forEach((x) => x.b.setAttribute("disabled", "")); },
      // after an exam: the Erwartungshorizont opens and the criteria can be ticked again
      assess() { locked = false; rows.forEach((x) => x.b.removeAttribute("disabled")); open(); },
      result() { tally(); return { points: awarded, max }; },
    };
  };

  // ------------------------------------------------------------------ writing task (TARA): pick a statement, write, check
  // { "type": "essay", "lang": "en", "mode": "essay" | "plan", "md": "…", "words": 750,
  //   "prompts": [{ "md": "statement", "outline": "model outline (Markdown)" }, …],
  //   "criteria": [{ "md": "…", "points": 1 }, …], "points": 6, "solution": "notes for every statement" }
  // essay: the text is typed here (word counter, limit as in the test) or written on paper; plan: a short outline.
  // Afterwards the model outline of the chosen statement opens and the learner ticks what the own text does.
  R.essay = function (step, ctx) {
    const card = shell(step, ctx);
    card.classList.add("lw-essay-card");
    const prompts = (step.prompts || []).map((p) => (typeof p === "string" ? { md: p } : p));
    const plan = step.mode === "plan";
    const limit = step.words || (plan ? 0 : 750);
    const crits = step.criteria || [];
    const max = step.points || crits.reduce((s, c) => s + (c.points || 1), 0) || 1;
    let chosen = prompts.length <= 1 ? 0 : -1, opened = false, locked = false, awarded = 0;
    // check questions (per statement in "prompts[i].check", else "check"): the app grades them, no checklist
    const checked = prompts.some((p) => p.check) || !!step.check;
    let part = null, partFor = -1;
    const text = el("textarea", { class: "lw-essay-text", rows: plan ? "7" : "14", spellcheck: "false", autocapitalize: "sentences",
      placeholder: plan ? "1. What the statement means: …\n2. The strongest argument against it: …\n3. How far I agree, and why: …"
        : "Write your answer here, or on paper …",
      "aria-label": plan ? "Gliederung" : "Text der Writing Task" });
    const count = el("div", { class: "lw-essay-count", "aria-live": "off" });
    const area = el("div", { class: "lw-essay-area" }, [text, count]);
    area.hidden = chosen < 0;
    const list = el("div", { class: "lw-options lw-essay-prompts", role: "radiogroup" });
    const buttons = prompts.map((p, i) => {
      const b = el("button", { class: "lw-option" + (i === chosen ? " selected" : ""), type: "button", role: "radio", "aria-checked": i === chosen ? "true" : "false" },
        [el("span", { class: "mark", text: String(i + 1) }), el("span", { class: "body" }, [mdEl(p.md)])]);
      b.addEventListener("click", () => {
        if (locked || opened || (checked && text.readOnly)) return;
        chosen = i;
        buttons.forEach((x, k) => { x.classList.toggle("selected", k === i); x.setAttribute("aria-checked", k === i ? "true" : "false"); });
        area.hidden = false;
        if (checked && S.mode === "exam") buildPart();
        ctx.changed();
      });
      list.append(b);
      return b;
    });
    const words = () => (text.value.match(/[A-Za-zÀ-ÿ0-9][A-Za-zÀ-ÿ0-9'’-]*/g) || []).length;
    const paint = () => {
      const n = words();
      count.textContent = limit ? n + " / " + limit + " Wörter" : n + (n === 1 ? " Wort" : " Wörter");
      count.classList.toggle("over", !!limit && n > limit);
    };
    text.addEventListener("input", () => { paint(); ctx.changed(); });
    paint();
    if (prompts.length > 1) card.append(list);
    else if (prompts.length === 1) card.append(mdEl(prompts[0].md, "lw-essay-single"));
    card.append(area);
    // after handing in: the model outline of the chosen statement and the self-check
    const sol = el("div", { class: "lw-reveal lw-rubric-sol" });
    const box = el("div", { class: "lw-rubric", style: "display:none" });
    const total = el("div", { class: "lw-rubric-total" });
    box.append(el("div", { class: "lw-subtitle", text: plan ? "Hake ab, was deine Gliederung schon enthält:" : "Hake ab, was dein Text wirklich leistet:" }));
    const rows = crits.map((c) => {
      const pts = c.points || 1;
      const b = el("button", { class: "lw-crit", type: "button", role: "checkbox", "aria-checked": "false" }, [el("span", { class: "box" }), el("span", { class: "body lw-md", html: md(c.md) })]);
      b.addEventListener("click", () => {
        if (locked) return;
        const on = !b.classList.contains("on");
        b.classList.toggle("on", on);
        b.setAttribute("aria-checked", on ? "true" : "false");
        tally();
        ctx.changed();
      });
      box.append(b);
      return { b, pts };
    });
    box.append(total);
    function tally() {
      awarded = rows.reduce((s, x) => s + (x.b.classList.contains("on") ? x.pts : 0), 0);
      total.textContent = awarded + " von " + max + " Punkten der Checkliste";
    }
    tally();
    card.append(sol, box);
    const open = () => {
      if (opened) return;
      opened = true;
      const p = prompts[chosen >= 0 ? chosen : 0];
      sol.innerHTML = "";
      sol.append(el("div", { class: "lw-rubric-head", text: plan ? "Mustergliederung" : "So kann eine starke Antwort gebaut sein" }));
      if (p && p.outline) sol.append(mdEl(p.outline));
      if (step.solution) sol.append(mdEl(step.solution));
      sol.classList.add("open");
      box.style.display = "";
      text.readOnly = true;
    };
    const partHolder = el("div", { class: "lw-essay-check" });
    function buildPart() {
      const k = chosen >= 0 ? chosen : 0;
      if (part && partFor === k) return;
      partHolder.innerHTML = "";
      const p = prompts[k] || {};
      part = checkPart(p.check || step.check, ctx, (step.id || "writing") + "-" + k, "Prüfung",
        plan ? "Die App prüft, ob du den Kern der Aufgabe triffst." : "Dein Text bleibt bei dir. Die App prüft, ob du den Kern der Aufgabe triffst.");
      partFor = k;
      partHolder.append(part.el);
    }
    if (checked) {
      card.insertBefore(partHolder, sol);
      box.remove();
      if (S.mode === "exam" && chosen >= 0) buildPart();
      let asked = S.mode === "exam";
      const showSol = () => { open(); box.style.display = "none"; };
      return {
        el: card,
        question: true,
        primaryLabel: () => (asked ? (S.attempts > 0 ? "Erneut prüfen" : "Prüfen") : plan ? "Gliederung fertig" : "Text fertig"),
        canCheck: () => !locked && chosen >= 0 && (!asked || (!!part && part.canCheck())),
        check() {
          if (!asked) {
            asked = true;
            text.readOnly = true;
            buildPart();
            requestAnimationFrame(() => partHolder.scrollIntoView({ behavior: reduceMotion() ? "auto" : "smooth", block: "nearest" }));
            return { pending: true };
          }
          const r = part.check();
          const ok = r.n > 0 && r.k === r.n;
          if (ok) showSol();
          return { correct: ok, points: r.n ? (max * r.k) / r.n : 0, max };
        },
        reveal() { buildPart(); part.reveal(); showSol(); },
        lock() { locked = true; text.readOnly = true; if (part) part.lock(); },
      };
    }
    return {
      el: card,
      question: true,
      selfCheck: true,
      primaryLabel: () => (opened ? "Bewertung übernehmen" : plan ? "Mustergliederung zeigen" : "Fertig, Muster zeigen"),
      canCheck: () => chosen >= 0,
      check() {
        if (!opened) { open(); return { pending: true }; }
        tally();
        return { correct: awarded >= max / 2, self: true, points: awarded, max };
      },
      reveal: open,
      lock() { locked = true; text.readOnly = true; rows.forEach((x) => x.b.setAttribute("disabled", "")); },
      // after an exam: the model outline opens and the checklist can be ticked
      assess() { locked = false; rows.forEach((x) => x.b.removeAttribute("disabled")); open(); },
      result() { tally(); return { points: awarded, max }; },
    };
  };

  // { "type": "grade", "md": "…" }: adds up the marked tasks of the lesson into Bewertungseinheiten and Notenpunkte
  const NP_KEY = [[95, 15], [90, 14], [85, 13], [80, 12], [75, 11], [70, 10], [65, 9], [60, 8], [55, 7], [50, 6], [45, 5], [40, 4], [33, 3], [27, 2], [20, 1], [0, 0]];
  LW.notenpunkte = (pct) => (NP_KEY.find(([p]) => pct >= p) || [0, 0])[1];
  R.grade = function (step, ctx) {
    const card = shell(step, ctx);
    const rows = S.results.filter((r) => r.max);
    const got = rows.reduce((s, r) => s + r.points, 0), max = rows.reduce((s, r) => s + r.max, 0);
    const pct = max ? (100 * got) / max : 0, np = LW.notenpunkte(pct);
    // lesson.unit "P.": a university task, graded 1,0 to 5,0 instead of Notenpunkte
    const uni = !!(S.lesson && S.lesson.unit === "P.");
    card.append(el("div", { class: "lw-exam-score", text: uni ? "Note " + LW.uniNote(pct) : np + (np === 1 ? " Notenpunkt" : " Notenpunkte") }),
      el("div", { class: "lw-subtitle", text: got + " von " + max + (uni ? " Punkten, " : " BE, ") + Math.round(pct) + " Prozent" }));
    card.append(el("div", { class: "lw-exam-table" }, rows.map((r) => el("div", { class: "lw-exam-row" + (r.points / r.max < 0.5 ? " weak" : "") }, [
      el("span", { class: "name", text: r.part ? "Aufgabe " + r.part : "Teilaufgabe" }),
      el("span", { class: "bar" }, [el("span", { style: "width:" + Math.round((100 * r.points) / r.max) + "%" })]),
      el("span", { class: "count", text: r.points + " / " + r.max }),
    ]))));
    const key = NP_KEY.filter(([, n]) => n % 3 === 0 || n === 15).map(([p, n]) => n + " NP ab " + p + " %").join(" · ");
    card.append(el("div", { class: "lw-md lw-np-key", html: md(uni
      ? "Notenschlüssel: ab 50 Prozent 4,0 (bestanden), dann alle 5 Prozent eine Stufe besser bis 1,0 ab 95 Prozent; unter 50 Prozent 5,0."
      : "Notenschlüssel der Oberstufe: " + key + ". Unter 20 Prozent gibt es 0 Punkte; ab 5 Punkten gilt eine Leistung als ausreichend.") }));
    return { el: card, question: false };
  };

  R.widget = function (step, ctx) {
    const card = shell(step, ctx);
    const host = el("div", { class: "lw-widget" });
    card.append(host);
    const fb = feedbackBox();
    const def = LW.widgets[step.widget];
    if (!def) {
      host.append(el("div", { class: "lw-unsupported", text: "Diese Visualisierung braucht eine neuere Lernwerk-Version. Du kannst den Schritt überspringen." }));
      return { el: card, question: false };
    }
    let touched = false;
    let inst = null;
    // goal.list: a checklist under the widget, one line per condition of the goal, ticked off while the learner works
    let goalList = null;
    function paintGoalList() {
      if (!goalList || !inst || typeof inst.check !== "function") return;
      goalList.innerHTML = "";
      step.goal.list.forEach((it) => {
        let ok = false;
        try { ok = !!(inst.check({ when: it.when }) || {}).correct; } catch (e) { ok = false; }
        goalList.append(el("li", { class: ok ? "ok" : "" }, [el("span", { class: "mark", text: ok ? "✓" : "" }), el("span", { class: "lw-md", html: md(it.show || it.when) })]));
      });
    }
    const wctx = {
      theme: ctx.theme,
      seed: ctx.seed + step.id,
      // run: varies with every start (LW.start seed), for widgets that draw new numbers each time
      run: S.run,
      md: md, math: math, el: el, expr: expr,
      changed() { touched = true; fb.hide(); paintGoalList(); ctx.changed(); },
      color(name) { return getComputedStyle(document.documentElement).getPropertyValue("--" + name).trim(); },
    };
    try {
      inst = def.mount(host, step.params || {}, wctx) || {};
    } catch (e) {
      host.append(el("div", { class: "lw-unsupported", text: "Visualisierung konnte nicht starten: " + e.message }));
      return { el: card, question: false };
    }
    const isQuestion = !!(step.goal && typeof inst.check === "function");
    if (isQuestion && Array.isArray(step.goal.list) && step.goal.list.length) {
      goalList = el("ul", { class: "lw-lab-goals" });
      host.append(goalList);
      paintGoalList();
    }
    if (step.after) card.append(mdEl(step.after));
    if (isQuestion) { hintButton(step, card); card.append(fb.el); }
    let locked = false;
    return {
      el: card,
      question: isQuestion,
      canCheck: () => !locked && (touched || step.goal.allowUntouched === true),
      check() {
        const r = inst.check(step.goal) || { correct: false };
        // invalid: nothing chosen yet; the attempt does not count (as with a number that cannot be read)
        if (r.invalid) { fb.show(false, "Noch keine Antwort", r.detail || "Triff zuerst eine Auswahl."); return { correct: false, invalid: true }; }
        if (r.correct) fb.show(true, "Richtig", r.detail || step.explain);
        else fb.show(false, "Noch nicht", r.detail || step.wrong || "Verändere die Darstellung und prüfe erneut.");
        return { correct: !!r.correct };
      },
      reveal() {
        if (typeof inst.solve === "function") inst.solve(step.goal);
        paintGoalList();
        fb.show(true, "Lösung", step.explain);
      },
      lock() { locked = true; if (inst.lock) inst.lock(); },
      shown() { if (inst.shown) inst.shown(); },
    };
  };

  // ------------------------------------------------------------------ animated explanation
  //
  // { "type": "anim", "widget": "plot", "params": {…}, "timeline": [ { "caption": "…", "set": {a: 1}, "to": {a: 3},
  //   "dur": 1500, "do": {"drop": 20}, "hold": 2500, "int": ["n"] }, … ] }
  // Scenes run one after another: captions appear, variables jump (set) or glide (to), actions run (do).
  // Widgets take part through setVar(name, v), getVar(name) and act(name, arg); solve({solve}) is the fallback.
  // Afterwards the figure stays live, so the learner can take over.

  const ICON_PLAY = '<svg viewBox="0 0 20 20" width="16" height="16" aria-hidden="true"><path d="M6 4.2v11.6c0 .6.7 1 1.2.6l9-5.8c.5-.3.5-1 0-1.3l-9-5.8C6.7 3.2 6 3.6 6 4.2z" fill="currentColor"/></svg>';
  const ICON_PAUSE = '<svg viewBox="0 0 20 20" width="16" height="16" aria-hidden="true"><rect x="5" y="4" width="3.6" height="12" rx="1.2" fill="currentColor"/><rect x="11.4" y="4" width="3.6" height="12" rx="1.2" fill="currentColor"/></svg>';
  const ICON_REPLAY = '<svg viewBox="0 0 20 20" width="16" height="16" aria-hidden="true"><path d="M10 4a6 6 0 1 1-5.6 3.9" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="M3.2 3.6v4.6h4.6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const ICON_PREV = '<svg viewBox="0 0 20 20" width="15" height="15" aria-hidden="true"><path d="M12.5 4.5L7 10l5.5 5.5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const ICON_NEXT = '<svg viewBox="0 0 20 20" width="15" height="15" aria-hidden="true"><path d="M7.5 4.5L13 10l-5.5 5.5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

  R.anim = function (step, ctx) {
    const card = shell(step, ctx);
    card.classList.add("lw-anim");
    const host = el("div", { class: "lw-widget" });
    const cap = el("div", { class: "lw-caption", "aria-live": "polite" });
    const bar = el("div", { class: "lw-anim-bar" });
    card.append(host, cap, bar);
    let inst = {};
    let cur = -1, playing = false, timer = 0, raf = 0, driving = false, ended = false;
    const def = step.widget ? LW.widgets[step.widget] : null;
    if (step.widget && !def) {
      host.append(el("div", { class: "lw-unsupported", text: "Diese Animation braucht eine neuere Lernwerk-Version." }));
    } else if (def) {
      try {
        inst = def.mount(host, step.params || {}, {
          theme: ctx.theme, seed: ctx.seed + step.id, md, math, el, expr, anim: true,
          changed() { if (!driving) pause(); },
          color(name) { return getComputedStyle(document.documentElement).getPropertyValue("--" + name).trim(); },
        }) || {};
      } catch (e) {
        host.append(el("div", { class: "lw-unsupported", text: "Animation konnte nicht starten: " + e.message }));
      }
    }
    const scenes = step.timeline || [];
    const prevB = el("button", { class: "lw-anim-btn", type: "button", "aria-label": "Vorige Szene", html: ICON_PREV });
    const playB = el("button", { class: "lw-anim-btn play", type: "button", "aria-label": "Abspielen", html: ICON_PLAY });
    const nextB = el("button", { class: "lw-anim-btn", type: "button", "aria-label": "Nächste Szene", html: ICON_NEXT });
    const dots = scenes.map((s, k) => el("button", { class: "lw-anim-dot", type: "button", "aria-label": "Szene " + (k + 1), onclick: () => go(k, true, false) }));
    bar.append(prevB, playB, nextB, el("div", { class: "lw-anim-dots" }, dots));
    if (scenes.length < 2) { prevB.style.visibility = "hidden"; nextB.style.visibility = "hidden"; }

    const initial = {};
    const names = new Set();
    scenes.forEach((s) => { Object.keys(s.set || {}).forEach((n) => names.add(n)); Object.keys(s.to || {}).forEach((n) => names.add(n)); });
    names.forEach((n) => { if (inst.getVar) initial[n] = inst.getVar(n); });

    function setVar(name, v) {
      driving = true;
      try {
        if (inst.setVar) inst.setVar(name, v);
        else if (inst.solve) inst.solve({ solve: { [name]: v } });
      } finally { driving = false; }
    }
    function act(actions) {
      if (!actions || !inst.act) return;
      driving = true;
      try { Object.keys(actions).forEach((k) => inst.act(k, actions[k])); } finally { driving = false; }
    }
    function stop() { clearTimeout(timer); cancelAnimationFrame(raf); timer = 0; raf = 0; }
    function paintBar() {
      dots.forEach((d, k) => { d.classList.toggle("on", k === cur); d.classList.toggle("seen", k < cur); });
      playB.innerHTML = playing ? ICON_PAUSE : ended ? ICON_REPLAY : ICON_PLAY;
      playB.setAttribute("aria-label", playing ? "Pause" : ended ? "Nochmal abspielen" : "Abspielen");
      prevB.disabled = cur <= 0;
      nextB.disabled = cur >= scenes.length - 1;
    }
    function caption(s) {
      cap.innerHTML = "";
      if (s && s.caption) {
        const c = mdEl(s.caption);
        c.classList.add("lw-caption-in");
        cap.append(c);
      }
    }
    function finalState(s) {
      if (s.set) Object.keys(s.set).forEach((n) => setVar(n, s.set[n]));
      if (s.to) Object.keys(s.to).forEach((n) => setVar(n, s.to[n]));
    }
    /** Shows scene k; with animate the values glide, with autoNext the next scene follows after the hold. */
    function go(k, animate, autoNext) {
      stop();
      if (k < 0 || k >= scenes.length) return;
      if (k !== cur + 1) {
        // jump: rebuild from the start, then the earlier scenes without motion
        Object.keys(initial).forEach((n) => setVar(n, initial[n]));
        for (let i = 0; i < k; i++) finalState(scenes[i]);
      }
      cur = k;
      ended = false;
      const s = scenes[k];
      caption(s);
      if (s.set) Object.keys(s.set).forEach((n) => setVar(n, s.set[n]));
      act(s.do);
      const to = s.to || {};
      const keys = Object.keys(to);
      const ints = new Set(s.int || step.int || []);
      const from = {};
      keys.forEach((n) => { from[n] = inst.getVar ? inst.getVar(n) : to[n]; if (!isFinite(from[n])) from[n] = to[n]; });
      const dur = animate && !reduceMotion() ? (s.dur != null ? s.dur : 1400) : 0;
      const textLen = String(s.caption || "").replace(/\$[^$]*\$/g, "xxxx").length;
      const hold = s.hold != null ? s.hold : Math.max(1800, Math.min(7000, 1200 + textLen * 38));
      const done = () => {
        keys.forEach((n) => setVar(n, to[n]));
        if (autoNext && playing) {
          timer = setTimeout(() => {
            if (cur < scenes.length - 1) go(cur + 1, true, true);
            else { playing = false; ended = true; paintBar(); }
          }, hold);
        }
      };
      if (dur > 0 && keys.length) {
        const t0 = performance.now();
        const frame = (now) => {
          const t = Math.min(1, (now - t0) / dur), e = ease(t);
          keys.forEach((n) => {
            let v = from[n] + (to[n] - from[n]) * e;
            if (ints.has(n)) v = Math.round(v);
            setVar(n, v);
          });
          if (t < 1) raf = requestAnimationFrame(frame); else { raf = 0; done(); }
        };
        raf = requestAnimationFrame(frame);
      } else done();
      paintBar();
    }
    function play() {
      if (!scenes.length) return;
      playing = true;
      if (ended || cur < 0 || cur >= scenes.length - 1) go(ended || cur >= scenes.length - 1 ? 0 : cur + 1, true, true);
      else go(cur + 1, true, true);
      paintBar();
    }
    function pause() { if (!playing) return; playing = false; stop(); paintBar(); }
    playB.addEventListener("click", () => { if (playing) pause(); else play(); });
    prevB.addEventListener("click", () => { playing = false; go(cur - 1, true, false); paintBar(); });
    nextB.addEventListener("click", () => { playing = false; go(cur + 1, true, false); paintBar(); });
    paintBar();
    let started = false;
    return {
      el: card,
      question: false,
      shown() {
        if (started) return;
        started = true;
        if (!scenes.length) return;
        if (reduceMotion() || step.autoplay === false) go(0, false, false);
        else setTimeout(() => { if (!playing && cur < 0) play(); }, 450);
      },
      reveal() { if (scenes.length) { playing = false; go(scenes.length - 1, false, false); ended = true; paintBar(); } },
      lock() {},
      leave() { playing = false; stop(); paintBar(); },
    };
  };

  // ------------------------------------------------------------------ guided proof (Gedankengang)
  //
  // { "type": "gang", "titel": "…", "md": "the task", "knoten": "b7-1", "teil": "blatt",
  //   "haben": ["…"], "wollen": { "md": "…", "entpackt": "…" },
  //   "szene": { "widget": "metrik-folgen", "params": {…}, "caption": "…" },
  //   "zuege": [ { "frage": "…", "wahl": [{ "md": "…", "richtig": true, "warum": "…" }, …], "zeile": "…", "grund": "…",
  //                "szene": { "set": {…}, "to": {…}, "dur": 900, "do": {…}, "caption": "…" },
  //                "tippen": { "ziel": [6, 12], "reihen": [0, 2] }, "falsch": "…", "stuetzt": ["def-konvergenz"] }, … ],
  //   "reinschrift": { "reihenfolge": [1, 2, 4, 5, 3, 6], "hinweis": "…", "kriterien": ["…"] }, "durchgang": 1 }
  //
  // The proof grows between Haben and Ziel. Every move asks for the next line; the chosen move becomes that line with
  // its reason, and the figure follows. Help decreases over three passes: Wahl (pick the move), Frage (think first,
  // then see the moves), Papier (write the whole proof, then tick the criteria). The pass comes from the stored state
  // of the step (localStorage lw.gang.v1) and can be changed in the card. A move with "tippen" is answered in the
  // figure: the widget gets act("tippen", {reihen}) and check({tippen}). The native second button shows the move
  // ("Zug zeigen"); the controller asks for it through helpLabel() and help().

  const GANG_KEY = "lw.gang.v1";
  const GANG_PASSES = [
    { id: 1, label: "Wahl", text: "Du wählst jeden Zug aus Vorschlägen." },
    { id: 2, label: "Frage", text: "Du überlegst jeden Zug zuerst selbst und siehst dann die Vorschläge." },
    { id: 3, label: "Papier", text: "Du schreibst den ganzen Beweis ohne Vorlage und prüfst ihn an Kriterien." },
  ];
  const GANG_NEXT = { 1: "mit Vorschlägen", 2: "erst selbst überlegen", 3: "auf Papier" };
  const GANG_RANK = { offen: 0, wackelt: 1, sicher: 2 };
  const GANG_EASE = "cubic-bezier(0.2, 0.9, 0.25, 1)";
  const ICON_TARGET = '<svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><circle cx="8" cy="8" r="5.6" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="8" cy="8" r="2" fill="currentColor"/></svg>';
  const ICON_START = '<svg viewBox="0 0 16 16" width="10" height="10" aria-hidden="true"><circle cx="8" cy="8" r="5" fill="currentColor"/></svg>';
  const ICON_STACK = '<svg viewBox="0 0 16 16" width="13" height="13" aria-hidden="true"><path d="M3 4.5h10M3 8h10M3 11.5h6.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>';
  const ICON_PAPER = '<svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><path d="M4.5 2.2h5l2.6 2.6v9H4.5z" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/><path d="M6.4 8h3.6M6.4 10.6h3.6" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg>';
  const GANG_GLYPH = {
    offen: '<svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><circle cx="8" cy="8" r="6" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>',
    wackelt: '<svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><circle cx="8" cy="8" r="6" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M8 2a6 6 0 0 0 0 12z" fill="currentColor"/></svg>',
    sicher: '<svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><circle cx="8" cy="8" r="6.8" fill="currentColor"/><path d="M4.9 8.3l2.1 2.1 4.1-4.5" fill="none" stroke="var(--card-solid)" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  };
  const GANG_WORD = { offen: "Offen", wackelt: "Wackelt", sicher: "Sicher" };

  function gangStore() {
    try { return JSON.parse(localStorage.getItem(GANG_KEY) || "{}") || {}; } catch (e) { return {}; }
  }
  function gangSave(key, rec) {
    const all = gangStore();
    all[key] = rec;
    try { localStorage.setItem(GANG_KEY, JSON.stringify(all)); } catch (e) { /* private mode or full: the state is not kept */ }
  }
  /** Stored state of guided proofs per step id: { durchgang, fehler, hilfe, papier, kriterien, status, next, best, at }.
   *  The id of a gang is unique in the whole app (scripts/check_content.py), so a proof keeps its state whether it is
   *  opened in its lesson, in a review or from the course map. */
  LW.gangState = function (id) { const all = gangStore(); return id ? all[id] || null : all; };
  /** The shell's copy of the proofs ({stepId: {status, best, durchgang, next, at}}, also from other devices): a record
   *  newer than this device's is taken over, so the next pass and the best status follow the learner. */
  LW.adoptGangs = function (recs) {
    if (!recs || typeof recs !== "object") return;
    const all = gangStore();
    let changed = false;
    Object.keys(recs).forEach((id) => {
      const r = recs[id], mine = all[id];
      if (!r || !GANG_RANK.hasOwnProperty(r.status)) return;
      if (mine && (+mine.at || 0) >= (+r.at || 0)) return;
      const best = mine && GANG_RANK[mine.best] > GANG_RANK[r.best || r.status] ? mine.best : r.best || r.status;
      all[id] = Object.assign({}, mine || {}, { status: r.status, best, durchgang: clampPass(+r.durchgang) || 1, next: clampPass(+r.next) || 1, at: +r.at || 0 });
      changed = true;
    });
    if (changed) try { localStorage.setItem(GANG_KEY, JSON.stringify(all)); } catch (e) { /* not kept */ }
  };
  const gangKey = (step) => String(step.id);
  const clampPass = (p) => (p >= 1 && p <= 3 ? Math.round(p) : 0);
  const inlineMd = (src) => md(src).replace(/^<p>([\s\S]*)<\/p>$/, "$1");
  const plainSpeech = (src) => String(src || "").replace(/\$\$?([^$]+)\$\$?/g, (m, t) => " " + texToSpeech(t) + " ")
    .replace(/[*_`»«]/g, "").replace(/\s+/g, " ").trim();

  /** The figure of a guided proof: mounted once, every move's scene runs like an anim scene (set jumps, to glides, do acts).
   *  A figure nobody taps is one image for VoiceOver, named by its caption; one with moves in it keeps its parts. */
  function gangFigure(spec, scenes, ctx, onTouch, interactive) {
    const host = el("div", { class: "lw-widget lw-gang-figure", role: interactive ? null : "img" });
    const cap = el("div", { class: "lw-gang-caption", "aria-hidden": interactive ? null : "true" });
    const box = el("div", { class: "lw-gang-scene" }, [host, cap]);
    const def = spec.widget ? LW.widgets[spec.widget] : null;
    let inst = {}, raf = 0, driving = false;
    if (spec.widget && !def) {
      host.append(el("div", { class: "lw-unsupported", text: "Diese Abbildung braucht eine neuere Lernwerk-Version." }));
    } else if (def) {
      try {
        inst = def.mount(host, spec.params || {}, {
          theme: ctx.theme, seed: ctx.seed + "|szene", run: S.run, md, math, el, expr, anim: true,
          changed() { if (!driving && onTouch) onTouch(); },
          color(name) { return getComputedStyle(document.documentElement).getPropertyValue("--" + name).trim(); },
        }) || {};
      } catch (e) {
        inst = {};
        host.append(el("div", { class: "lw-unsupported", text: "Abbildung konnte nicht starten: " + e.message }));
      }
    }
    // a figure with its own controls (a slider, buttons) stays a group of parts for VoiceOver
    if (!interactive && host.querySelector("input, button, select, textarea, [role=slider], [tabindex]:not([tabindex='-1'])")) {
      interactive = true;
      host.removeAttribute("role");
      cap.removeAttribute("aria-hidden");
    }
    const names = new Set();
    scenes.forEach((s) => { if (!s) return; Object.keys(s.set || {}).forEach((n) => names.add(n)); Object.keys(s.to || {}).forEach((n) => names.add(n)); });
    const initial = {};
    names.forEach((n) => { if (inst.getVar) { const v = inst.getVar(n); initial[n] = Array.isArray(v) ? v.slice() : v; } });
    const drive = (fn) => { driving = true; try { fn(); } finally { driving = false; } };
    const setVar = (n, v) => drive(() => { if (inst.setVar) inst.setVar(n, v); else if (inst.solve) inst.solve({ solve: { [n]: v } }); });
    const act = (actions) => { if (actions && inst.act) drive(() => Object.keys(actions).forEach((a) => inst.act(a, actions[a]))); };
    function caption(src) {
      cap.innerHTML = "";
      if (src) { const c = mdEl(src); c.classList.add("lw-caption-in"); cap.append(c); }
      if (!interactive) host.setAttribute("aria-label", src ? plainSpeech(src) : "Abbildung zur Aufgabe");
    }
    // the end values of a running "to": a tween that is cut short (a tap on the card, the next move) jumps to its end,
    // so the figure always shows what the caption says
    let running = null;
    function stop() {
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
      if (running) { const to = running; running = null; Object.keys(to).forEach((n) => setVar(n, to[n])); }
    }
    function play(s, animate) {
      stop();
      if (!s) return;
      if (s.caption) caption(s.caption);
      if (s.set) Object.keys(s.set).forEach((n) => setVar(n, s.set[n]));
      act(s.do);
      const to = s.to || {}, keys = Object.keys(to);
      if (!keys.length) return;
      const dur = animate && !reduceMotion() ? (s.dur != null ? s.dur : 900) : 0;
      if (!dur) { keys.forEach((n) => setVar(n, to[n])); return; }
      const ints = new Set(s.int || []);
      const from = {};
      keys.forEach((n) => { from[n] = inst.getVar ? inst.getVar(n) : to[n]; if (!isFinite(from[n])) from[n] = to[n]; });
      const t0 = performance.now();
      const frame = (now) => {
        const t = Math.min(1, (now - t0) / dur), e = ease(t);
        keys.forEach((n) => { let v = from[n] + (to[n] - from[n]) * e; if (ints.has(n)) v = Math.round(v); setVar(n, v); });
        if (t < 1) raf = requestAnimationFrame(frame);
        else { raf = 0; running = null; keys.forEach((n) => setVar(n, to[n])); }
      };
      running = to;
      raf = requestAnimationFrame(frame);
    }
    caption(spec.caption);
    return {
      el: box,
      inst,
      play,
      stop,
      /** back to the start, then the end states of the first k scenes without motion */
      rebuild(k) {
        stop();
        Object.keys(initial).forEach((n) => setVar(n, Array.isArray(initial[n]) ? initial[n].slice() : initial[n]));
        caption(spec.caption);
        for (let i = 0; i < k; i++) play(scenes[i], false);
      },
      act(name, arg) { if (inst.act) drive(() => inst.act(name, arg)); },
    };
  }

  R.gang = function (step, ctx) {
    const card = shell(Object.assign({}, step, { md: null }), ctx);
    card.classList.add("lw-gang");
    const moves = (step.zuege || []).filter((z) => z && z.zeile);
    const n = moves.length;
    // a move answered in the figure ends with its marks set
    const scenes = moves.map((m) => (m.tippen ? Object.assign({}, m.szene || {}, { set: Object.assign({ mark: m.tippen.ziel }, (m.szene || {}).set || {}) }) : m.szene));
    const hasTap = moves.some((m) => m.tippen);
    const rein = step.reinschrift || {};
    const crits = (rein.kriterien || []).filter(Boolean).map((c) => (typeof c === "string" ? c : c.md || ""));
    const haben = [].concat(step.haben || []).filter(Boolean);
    const wollen = typeof step.wollen === "string" ? { md: step.wollen } : step.wollen || {};
    const exam = ctx.mode === "exam";
    const key = gangKey(step);
    const saved = exam ? null : gangStore()[key] || null;
    let pass = exam || !n ? 3 : clampPass(step.durchgang) || clampPass(saved && saved.next) || 1;

    let k = 0;               // moves solved
    let phase = pass === 3 ? "paper" : "move";   // move | end | paper | compare | done
    let fehler = 0, hilfe = 0, locked = false;
    let looked = false;      // pass 2: the proposals of the current move are shown
    let expanded = false;    // the whole chain while the moves run
    let unpacked = false;    // the goal written out
    let touched = false;     // a move in the figure: marks changed since the last check
    let paperUsed = false, finishing = "", outcome = null;
    let noteEl = null;
    const wrong = new Set();
    const ticks = crits.map(() => false);
    const anims = [];

    const count = el("span", { class: "lw-gang-count" });
    card.querySelector(".lw-step-label").append(count);
    if (step.titel) card.append(el("div", { class: "lw-gang-title", role: "heading", "aria-level": "3", html: inlineMd(step.titel) }));
    if (step.md) card.append(mdEl(step.md, "lw-gang-task"));
    const fig = step.szene ? gangFigure(step.szene, scenes, ctx, () => { touched = true; note(null); ctx.changed(); }, hasTap) : null;
    const lines = el("ol", { class: "lw-gang-lines", role: "list", "aria-label": "Dein Gedankengang" });
    lines.style.scrollMarginTop = "calc(var(--inset-top) + 8px)";
    const stage = el("div", { class: "lw-gang-stage" }, [fig ? fig.el : null, lines]);
    card.append(stage);
    const work = el("div", { class: "lw-gang-work" });
    const foot = el("div", { class: "lw-gang-foot" });
    const live = el("div", { class: "lw-gang-sr", "aria-live": "polite" });
    card.append(work, foot, live);

    function say(text) {
      live.textContent = "";
      setTimeout(() => { live.textContent = text; }, 40);
    }
    function note(text) {
      if (!noteEl) return;
      noteEl.className = "lw-gang-note" + (text ? " show" : "");
      noteEl.innerHTML = "";
      if (text) noteEl.append(mdEl(text));
    }
    function run(node, frames, opts) {
      if (!node || !node.animate) return null;
      const a = node.animate(frames, opts);
      anims.push(a);
      const drop = () => { const i = anims.indexOf(a); if (i >= 0) anims.splice(i, 1); };
      a.finished.then(drop, drop);
      return a;
    }
    /** Every running animation jumps to its end (a tap never waits for motion). */
    function finishAnims() {
      anims.slice().forEach((a) => { try { a.finish(); } catch (e) { a.cancel(); } });
      anims.length = 0;
      if (fig) fig.stop();
    }
    function enterMove() {
      if (!fig || !hasTap) return;
      const m = moves[k];
      fig.act("tippen", m && m.tippen ? m.tippen : null);
    }

    // ---- the chain: Haben, the lines so far, the Ziel
    const thread = () => el("span", { class: "lw-gang-thread", "aria-hidden": "true" });
    function habenItem() {
      const tag = el("div", { class: "lw-gang-tag" }, [el("span", { text: "Haben" })]);
      if (expanded && phase === "move") {
        tag.append(el("button", { class: "lw-gang-link", type: "button", text: "Einklappen", onclick: () => {
          expanded = false;
          paintChain();
          const more = lines.querySelector(".lw-gang-more");
          if (more) more.focus({ preventScroll: true });
        } }));
      }
      const body = el("div", { class: "body" }, [tag]);
      body.append(haben.length
        ? el("ul", { class: "lw-gang-have" }, haben.map((h) => el("li", { class: "lw-md", html: inlineMd(h) })))
        : el("div", { class: "lw-gang-muted", text: "Die Voraussetzungen der Aufgabe." }));
      return el("li", { class: "lw-gang-item lw-gang-haben" }, [thread(), el("span", { class: "lw-gang-disc start", "aria-hidden": "true", html: ICON_START }), body]);
    }
    function lineItem(i, fresh) {
      const m = moves[i];
      return el("li", { class: "lw-gang-item lw-gang-line" + (fresh ? " fresh" : ""), "data-line": String(i) }, [
        thread(),
        el("span", { class: "lw-gang-disc", "aria-hidden": "true", text: String(i + 1) }),
        el("div", { class: "body" }, [
          el("span", { class: "lw-gang-sr", text: "Zeile " + (i + 1) + ": " }),
          mdEl(m.zeile, "lw-gang-zeile"),
          m.grund ? mdEl(m.grund, "lw-gang-why") : null,
        ]),
      ]);
    }
    function moreItem() {
      const text = k > 1 ? "Haben und Zeile" + (k > 2 ? "n 1–" + (k - 1) : " 1") : "Haben";
      const b = el("button", { class: "lw-gang-more", type: "button", "aria-expanded": "false", "aria-label": text.replace("–", " bis ") + " zeigen" },
        [el("span", { text }), el("span", { class: "lw-gang-chev", "aria-hidden": "true" })]);
      b.addEventListener("click", () => {
        expanded = true;
        paintChain();
        const back = lines.querySelector(".lw-gang-haben .lw-gang-link");
        if (back) back.focus({ preventScroll: true });
      });
      return el("li", { class: "lw-gang-item lw-gang-stack" }, [thread(), el("span", { class: "lw-gang-disc", "aria-hidden": "true", html: ICON_STACK }), el("div", { class: "body" }, [b])]);
    }
    function paperItem() {
      const text = paperUsed ? "Die Kette ist ausgeblendet. Schreib den Beweis auf Papier." : "Dein Beweis entsteht auf Papier.";
      return el("li", { class: "lw-gang-item lw-gang-blank" }, [thread(), el("span", { class: "lw-gang-disc", "aria-hidden": "true", html: ICON_PAPER }), el("div", { class: "body lw-gang-muted", text })]);
    }
    function zielItem(complete, compact) {
      // while the moves run the goal is one quiet line; the tag and the written-out form come back with the whole chain
      if (compact) {
        return el("li", { class: "lw-gang-item lw-gang-ziel compact" }, [
          thread(), el("span", { class: "lw-gang-disc target", "aria-hidden": "true", html: ICON_TARGET }),
          el("div", { class: "body" }, [el("span", { class: "lw-gang-sr", text: "Ziel: " }), mdEl(wollen.md || "", "lw-gang-goal")]),
        ]);
      }
      const body = el("div", { class: "body" }, [el("div", { class: "lw-gang-tag" }, [el("span", { text: "Ziel" })]), mdEl(wollen.md || "", "lw-gang-goal")]);
      if (wollen.entpackt) {
        const box = el("div", { class: "lw-gang-unpacked" }, [mdEl(wollen.entpackt)]);
        const b = el("button", { class: "lw-gang-link", type: "button" }, [el("span", { text: "Ausgeschrieben" }), el("span", { class: "lw-gang-chev", "aria-hidden": "true" })]);
        const sync = () => { box.hidden = !unpacked; b.setAttribute("aria-expanded", unpacked ? "true" : "false"); };
        b.addEventListener("click", () => { unpacked = !unpacked; sync(); });
        sync();
        body.firstChild.append(b);
        body.append(box);
      }
      if (complete) body.append(el("div", { class: "lw-gang-qed" }, [el("span", { class: "sym", "aria-hidden": "true", text: "∎" }), el("span", { text: "Beweis vollständig" })]));
      return el("li", { class: "lw-gang-item lw-gang-ziel" + (complete ? " done" : "") }, [
        thread(), el("span", { class: "lw-gang-disc " + (complete ? "check" : "target"), "aria-hidden": "true", html: complete ? ICON_CHECK : ICON_TARGET }), body,
      ]);
    }
    function paintChain() {
      lines.innerHTML = "";
      const compact = phase === "move" && k >= 1 && !expanded;
      if (compact) {
        lines.append(moreItem(), lineItem(k - 1, true));
      } else {
        lines.append(habenItem());
        const shown = phase === "move" ? k : phase === "paper" ? 0 : n;
        for (let i = 0; i < shown; i++) lines.append(lineItem(i, phase === "move" && i === k - 1));
        if (phase === "paper") lines.append(paperItem());
      }
      const complete = phase === "end" || phase === "compare" || phase === "done";
      lines.append(zielItem(complete, compact));
      // while the proof is open, the last stretch of the thread to the Ziel is dashed; on paper nothing is proven yet
      const items = [...lines.children];
      items.forEach((li, i) => { if (!complete && i < items.length - 1 && (phase === "paper" || i === items.length - 2)) li.classList.add("gap"); });
    }

    // ---- the work: the question with its moves, or the paper
    function markWrong(b) {
      b.classList.add("wrong");
      b.setAttribute("aria-disabled", "true");
      b.querySelector(".lw-gang-mark").innerHTML = ICON_CROSS;
    }
    function paintMove() {
      const m = moves[k];
      work.append(el("div", { class: "lw-gang-q", tabindex: "-1", html: inlineMd(m.frage || "Wie geht es weiter?") }));
      if (m.tippen) {
        work.append(el("div", { class: "lw-gang-hint", text: "Tippe die Antwort in der Abbildung an und prüfe sie dann mit der Taste unten." }));
        noteEl = el("div", { class: "lw-gang-note", role: "status" });
        work.append(noteEl);
        return;
      }
      if (pass === 2 && !looked) {
        const b = el("button", { class: "lw-gang-reveal", type: "button", text: "Vorschläge zeigen" });
        b.addEventListener("click", () => {
          if (locked) return;
          looked = true;
          paintWork();
          const first = work.querySelector(".lw-gang-move");
          if (first) first.focus({ preventScroll: true });
        });
        work.append(el("div", { class: "lw-gang-hint", text: "Überleg dir den nächsten Zug, bevor du die Vorschläge ansiehst." }), b);
        return;
      }
      const opts = shuffled((m.wahl || []).map((w, i) => Object.assign({ i }, typeof w === "string" ? { md: w } : w)), ctx.seed + step.id + "|" + k + "|" + S.run);
      const wrap = el("div", { class: "lw-gang-moves", role: "group", "aria-label": "Mögliche Züge" });
      opts.forEach((o) => {
        const b = el("button", { class: "lw-gang-move", type: "button", "data-right": o.richtig ? "1" : null }, [
          el("span", { class: "lw-gang-mark", "aria-hidden": "true" }),
          el("span", { class: "body" }, [mdEl(o.md), o.warum ? el("div", { class: "why lw-md", html: md(o.warum) }) : null]),
        ]);
        if (wrong.has(o.i)) markWrong(b);
        b.addEventListener("click", () => pick(o, b));
        wrap.append(b);
      });
      work.append(wrap);
    }
    function paperBlock() {
      const box = el("div", { class: "lw-gang-paper" });
      if (phase === "end" || phase === "compare") {
        const order = (rein.reihenfolge || []).filter((x) => x >= 1 && x <= n);
        if (order.length === n && order.some((x, i) => x !== i + 1)) {
          box.append(el("div", { class: "lw-gang-tag", text: "Reihenfolge auf dem Papier" }),
            el("div", { class: "lw-gang-order", role: "img", "aria-label": "Auf dem Papier stehen die Zeilen in der Reihenfolge " + order.join(", ") },
              order.map((x, i) => el("span", { class: "lw-gang-chip" + (x !== i + 1 ? " moved" : ""), text: String(x) }))));
        }
        if (rein.hinweis) box.append(mdEl(rein.hinweis, "lw-gang-hinweis"));
      }
      if (phase === "end") {
        box.append(el("p", { class: "lw-gang-lead", text: "Schreib den Beweis jetzt ohne Vorlage auf Papier. Danach vergleichst du ihn mit dieser Kette." }));
      } else if (phase === "paper") {
        box.append(el("p", { class: "lw-gang-lead", text: paperUsed
          ? "Die Kette ist ausgeblendet. Haben und Ziel bleiben stehen. Wenn du fertig bist, vergleiche mit der Lösung."
          : "Schreib den ganzen Beweis ohne Vorlage auf Papier. Haben und Ziel stehen oben. Wenn du fertig bist, vergleiche mit der Lösung." }));
      } else if (phase === "compare") {
        if (crits.length) {
          const total = el("div", { class: "lw-gang-total", "aria-live": "polite" });
          const tally = () => { total.textContent = ticks.filter(Boolean).length + " von " + crits.length + " Kriterien"; };
          const list = el("div", { class: "lw-gang-crits", role: "group", "aria-label": "Kriterien" });
          crits.forEach((c, i) => {
            const b = el("button", { class: "lw-gang-crit" + (ticks[i] ? " on" : ""), type: "button", role: "checkbox", "aria-checked": ticks[i] ? "true" : "false" },
              [el("span", { class: "box", "aria-hidden": "true", html: ICON_CHECK }), el("span", { class: "body lw-md", html: inlineMd(c) })]);
            b.addEventListener("click", () => {
              if (locked) return;
              ticks[i] = !ticks[i];
              b.classList.toggle("on", ticks[i]);
              b.setAttribute("aria-checked", ticks[i] ? "true" : "false");
              tally();
              ctx.changed();
            });
            list.append(b);
          });
          tally();
          box.append(el("div", { class: "lw-gang-tag", text: "Was steht auf deinem Papier?" }), list, total);
        } else {
          box.append(el("p", { class: "lw-gang-lead", text: "Vergleiche deinen Beweis Zeile für Zeile mit der Kette oben." }));
        }
      }
      return box;
    }
    function statusLine() {
      const st = (outcome && outcome.status) || (saved && saved.status) || "offen";
      const next = (outcome && outcome.next) || (saved && saved.next) || pass;
      const detail = st === "sicher" ? "Der Beweis steht auch ohne Vorlage." : "Nächstes Mal: " + GANG_NEXT[next] + ".";
      return el("div", { class: "lw-gang-status " + st }, [
        el("span", { class: "glyph", html: GANG_GLYPH[st] }), el("span", { class: "word", text: GANG_WORD[st] }), el("span", { class: "detail", text: detail }),
      ]);
    }
    function paintWork() {
      work.innerHTML = "";
      noteEl = null;
      if (phase === "move") paintMove();
      else if (phase === "done") work.append(statusLine());
      else work.append(paperBlock());
    }
    function paintFoot() {
      foot.innerHTML = "";
      const open = phase === "move" || (phase === "paper" && !paperUsed);
      foot.hidden = exam || locked || !n || !open;
      if (foot.hidden) return;
      const seg = el("div", { class: "lw-gang-seg", role: "radiogroup", "aria-label": "Hilfe beim Beweis" });
      GANG_PASSES.forEach((p) => {
        const on = p.id === pass;
        const b = el("button", { class: "lw-gang-seg-btn", type: "button", role: "radio", "aria-checked": on ? "true" : "false", text: p.label });
        b.addEventListener("click", () => { if (!on && !locked) restart(p.id); });
        seg.append(b);
      });
      foot.append(el("div", { class: "lw-gang-foot-row" }, [el("span", { class: "lw-gang-tag", text: "Hilfe" }), seg]),
        el("div", { class: "lw-gang-foot-text", text: GANG_PASSES[pass - 1].text }));
    }
    function paintCount() {
      count.textContent = phase === "move" ? "Zug " + (k + 1) + " von " + n
        : phase === "end" ? n + " von " + n
        : phase === "paper" || phase === "compare" ? "Auf Papier"
        : "";
    }
    function paintAll() {
      card.setAttribute("data-pass", String(pass));
      card.setAttribute("data-phase", phase);
      if (fig) fig.el.hidden = phase === "paper" || phase === "compare";
      stage.classList.toggle("solo", !fig || fig.el.hidden);
      paintCount();
      paintChain();
      paintWork();
      paintFoot();
    }

    // ---- moves
    function pick(o, b) {
      if (locked || phase !== "move") return;
      finishAnims();
      if (b.classList.contains("wrong")) return;
      if (o.richtig) { solve(b, false); return; }
      fehler += 1;
      wrong.add(o.i);
      markWrong(b);
      post({ type: "feedback", correct: false });
      say("Nicht dieser Zug. " + plainSpeech(o.warum));
    }
    function ghostOf(src, r) {
      const g = src.cloneNode(true);
      g.classList.add("lw-gang-ghost");
      g.setAttribute("aria-hidden", "true");
      g.removeAttribute("data-right");
      Object.assign(g.style, { left: r.left + "px", top: r.top + "px", width: r.width + "px", height: r.height + "px" });
      document.body.append(g);
      return g;
    }
    /** The chosen move turns into the new line: it flies into its place in the chain, the thread reaches the new
     *  number, then the reason and the next question appear. Without motion everything fades in. */
    function land(ghost, from, line, ending) {
      const ziel = lines.querySelector(".lw-gang-ziel");
      if (!line) { if (ghost) ghost.remove(); return; }
      if (!ghost) {
        run(line, [{ opacity: 0 }, { opacity: 1 }], { duration: 200 });
        run(work, [{ opacity: 0 }, { opacity: 1 }], { duration: 200 });
        if (ending && ziel) run(ziel, [{ opacity: 0 }, { opacity: 1 }], { duration: 200 });
        return;
      }
      const target = line.querySelector(".lw-gang-zeile") || line;
      const to = target.getBoundingClientRect();
      const fly = run(ghost, [
        { transform: "translate(0px, 0px)", opacity: 1 },
        { opacity: 1, offset: 0.5 },
        { transform: "translate(" + (to.left - from.left) + "px, " + (to.top - from.top) + "px)", opacity: 0 },
      ], { duration: 380, delay: 120, easing: GANG_EASE, fill: "both" });
      const off = () => ghost.remove();
      if (fly) fly.finished.then(off, off); else off();
      const prev = line.previousElementSibling;
      run(prev && prev.querySelector(".lw-gang-thread"), [{ transform: "scaleY(0)" }, { transform: "scaleY(1)" }], { duration: 240, delay: 330, easing: GANG_EASE, fill: "backwards" });
      run(line.querySelector(".lw-gang-disc"), [{ opacity: 0, transform: "scale(0.6)" }, { opacity: 1, transform: "none" }], { duration: 200, delay: 450, easing: GANG_EASE, fill: "backwards" });
      run(target, [{ opacity: 0 }, { opacity: 1 }], { duration: 200, delay: 310, fill: "backwards" });
      run(line.querySelector(".lw-gang-why"), [{ opacity: 0 }, { opacity: 1 }], { duration: 200, delay: 540, fill: "backwards" });
      if (!ending) {
        run(line.querySelector(".lw-gang-thread"), [{ opacity: 0 }, { opacity: 1 }], { duration: 200, delay: 560, fill: "backwards" });
        run(work, [{ opacity: 0, transform: "translateY(6px)" }, { opacity: 1, transform: "none" }], { duration: 240, delay: 380, easing: GANG_EASE, fill: "backwards" });
        return;
      }
      // the last line: the thread reaches the Ziel, its mark turns into a tick, then the proof is complete
      run(line.querySelector(".lw-gang-thread"), [{ transform: "scaleY(0)" }, { transform: "scaleY(1)" }], { duration: 260, delay: 580, easing: GANG_EASE, fill: "backwards" });
      if (ziel) {
        run(ziel.querySelector(".lw-gang-disc"), [{ opacity: 0, transform: "scale(0.6)" }, { opacity: 1, transform: "none" }], { duration: 220, delay: 820, easing: GANG_EASE, fill: "backwards" });
        run(ziel.querySelector(".lw-gang-qed"), [{ opacity: 0 }, { opacity: 1 }], { duration: 240, delay: 920, fill: "backwards" });
      }
      run(work, [{ opacity: 0 }, { opacity: 1 }], { duration: 240, delay: 1000, fill: "backwards" });
    }
    function solve(src, shown) {
      const m = moves[k];
      if (src) {
        src.classList.add(shown ? "shown" : "right");
        src.querySelector(".lw-gang-mark").innerHTML = ICON_CHECK;
      }
      if (!shown) post({ type: "feedback", correct: true });
      const from = src ? src.getBoundingClientRect() : null;
      const ghost = src && !reduceMotion() ? ghostOf(src, from) : null;
      const anchor = work.getBoundingClientRect().top;
      if (fig) { fig.play(scenes[k], true); if (m.tippen) fig.act("tippen", null); }
      k += 1;
      wrong.clear();
      looked = false;
      touched = false;
      const ending = k >= n;
      if (ending) { phase = "end"; expanded = false; } else enterMove();
      paintAll();
      // the moves stay where the finger was; the chain above has changed
      const shift = work.getBoundingClientRect().top - anchor;
      if (Math.abs(shift) > 1) window.scrollBy({ top: shift, left: 0, behavior: "instant" });
      land(ghost, from, lines.querySelector('[data-line="' + (k - 1) + '"]'), ending);
      say((shown ? "" : "Richtig. ") + "Zeile " + k + ": " + plainSpeech(m.zeile).replace(/[\s.,;:]+$/, "") + "." + (ending ? " Beweis vollständig." : ""));
      if (!ending) {
        const q = work.querySelector(".lw-gang-q");
        if (q) setTimeout(() => q.focus({ preventScroll: true }), 60);
      }
      ctx.changed();
    }
    function checkTap(m) {
      const r = fig && fig.inst.check ? fig.inst.check({ tippen: m.tippen }) : null;
      if (!r || r.invalid) { note("Tippe zuerst in der Abbildung an."); touched = false; return { pending: true }; }
      if (r.correct) { solve(null, false); return { pending: true }; }
      fehler += 1;
      touched = false;
      post({ type: "feedback", correct: false });
      note(r.detail || m.falsch || "Noch nicht. Prüfe jede Markierung einzeln.");
      return { pending: true };
    }
    function restart(p) {
      finishAnims();
      pass = p;
      k = 0; fehler = 0; hilfe = 0;
      looked = false; expanded = false; touched = false; paperUsed = false; finishing = "";
      wrong.clear();
      ticks.fill(false);
      S.helped = false;
      phase = pass === 3 ? "paper" : "move";
      if (fig) { fig.rebuild(0); enterMove(); }
      paintAll();
      say("Hilfe: " + GANG_PASSES[p - 1].label + ". " + GANG_PASSES[p - 1].text);
      ctx.changed();
    }
    function scrollTo(node) {
      requestAnimationFrame(() => node.scrollIntoView({ behavior: reduceMotion() ? "auto" : "smooth", block: "start" }));
    }
    function finishRun(paper) {
      const got = ticks.filter(Boolean).length, max = crits.length;
      const clean = fehler === 0 && hilfe === 0;
      const status = paper && got === max ? "sicher" : "wackelt";
      const next = clean ? Math.min(3, pass + 1) : pass;
      const best = saved && saved.best && GANG_RANK[saved.best] > GANG_RANK[status] ? saved.best : status;
      outcome = { durchgang: pass, fehler, hilfe, papier: paper, kriterien: paper ? ticks.slice() : null, status, next, best, at: Date.now() };
      if (!exam) gangSave(key, outcome);
      // the shell keeps it with the progress (other devices, the course map); not from an exam
      if (!exam) post({
        type: "gang", lessonId: step.lessonId || (S.lesson && S.lesson.id) || null, stepId: step.id, knoten: step.knoten || null,
        durchgang: pass, fehler, hilfe, papier: paper, kriterien: outcome.kriterien, status, next, best, at: outcome.at,
      });
      phase = "done";
      if (fig) fig.rebuild(n);
      paintAll();
      const attempts = 1 + fehler;
      if (!paper) return { correct: true, attempts };
      return max ? { correct: got >= max / 2, self: true, points: got, max, attempts } : { correct: true, self: true, attempts };
    }

    paintAll();
    enterMove();
    // a tap anywhere on the card never waits for motion
    card.addEventListener("pointerdown", () => { if (anims.length) finishAnims(); }, true);

    return {
      el: card,
      question: true,
      canCheck() {
        if (locked) return false;
        if (phase === "move") { const m = moves[k]; return !!(m && m.tippen && touched); }
        return phase === "end" || phase === "paper" || phase === "compare";
      },
      primaryLabel() {
        if (phase === "move") return moves[k] && moves[k].tippen ? "Auswahl prüfen" : "Zug wählen";
        if (phase === "end") return "Auf Papier schreiben";
        if (phase === "paper") return "Mit Lösung vergleichen";
        if (phase === "compare") return "Bewertung übernehmen";
        return "Weiter";
      },
      check() {
        finishAnims();
        if (phase === "move") return moves[k] && moves[k].tippen ? checkTap(moves[k]) : { pending: true };
        if (phase === "end") {
          if (finishing === "skip") return finishRun(false);
          paperUsed = true;
          phase = "paper";
          paintAll();
          scrollTo(card);
          say("Die Kette ist ausgeblendet. Schreib den Beweis auf Papier.");
          return { pending: true };
        }
        if (phase === "paper") {
          phase = "compare";
          paperUsed = true;
          paintAll();
          scrollTo(lines);
          say("Die Lösung steht jetzt da. Hake ab, was auf deinem Papier steht.");
          return { pending: true };
        }
        if (phase === "compare") return finishRun(true);
        return { pending: true };
      },
      // the native second button: show the move, or at the end finish without paper
      helpLabel() {
        if (locked) return null;
        if (phase === "move") return "Zug zeigen";
        if (phase === "end") return "Ohne Papier weiter";
        return null;
      },
      help() {
        if (locked) return;
        if (phase === "move") {
          finishAnims();
          const m = moves[k];
          hilfe += 1;
          S.helped = true;
          if (m.tippen) { solve(null, true); return; }
          if (pass === 2 && !looked) { looked = true; paintWork(); }
          solve(work.querySelector('.lw-gang-move[data-right="1"]'), true);
        } else if (phase === "end") {
          finishing = "skip";
          ctx.primaryFromPage();
        }
      },
      reveal() {
        finishAnims();
        k = n;
        phase = "done";
        expanded = false;
        if (fig) fig.rebuild(n);
        paintAll();
      },
      lock() {
        locked = true;
        card.querySelectorAll(".lw-gang-move, .lw-gang-crit, .lw-gang-seg-btn, .lw-gang-reveal").forEach((b) => b.setAttribute("disabled", ""));
        if (fig && hasTap) fig.act("tippen", null);
        if (fig && fig.inst.lock) fig.inst.lock();
        paintFoot();
      },
      leave() { finishAnims(); },
    };
  };

  // ------------------------------------------------------------------ lesson controller

  const S = {
    lesson: null, mode: "lesson", steps: [], cur: -1, inst: null, phase: "idle", root: null,
    attempts: 0, results: [], seed: "", base: "", startedAt: 0, run: 0, practice: null, variants: 0,
    seen: new Set(), kinds: new Set(), insts: [], helped: false,
    // exam: { title, courseId, chapterId, deadline, answered: Set of step indices, flags: Set, front, timer }
    exam: null,
  };

  // ---- no repeats: generated tasks are compared by a fingerprint. Within one round a task never comes twice
  // while the generator has others; across rounds the last ones per generator and level are avoided where possible.
  // Tasks may also name their template ("vorlage"): the same template with other numbers is the same kind of task, so a
  // round takes each template once while there are others, and starts with those not met for the longest time.

  const RECENT_KEY = "lw.recent.v1", RECENT_MAX = 48, KINDS_KEY = "~vorlagen", KINDS_MAX = 120;
  let recentCache = null;
  function recentStore() {
    if (recentCache) return recentCache;
    try { recentCache = JSON.parse(localStorage.getItem(RECENT_KEY) || "{}") || {}; } catch (e) { recentCache = {}; }
    return recentCache;
  }
  function rememberTask(key, sig) {
    const store = recentStore();
    const list = (store[key] || []).filter((x) => x !== sig);
    list.push(sig);
    store[key] = list.slice(-RECENT_MAX);
    try { localStorage.setItem(RECENT_KEY, JSON.stringify(store)); } catch (e) { /* private mode or full: memory only */ }
  }
  function taskSig(m) {
    // lists the app shuffles anyway count as the same task in any order
    const canon = (list) => (Array.isArray(list) ? list.map((x) => JSON.stringify(x)).sort() : null);
    return hash(JSON.stringify([m.type, m.md, canon(m.options), canon(m.items), canon(m.pairs), canon(m.lines), canon(m.steps),
      m.claim, m.given, m.type === "spot" ? null : m.answer, m.blanks, m.categories, m.widget, m.params, m.goal && m.goal.when]));
  }

  /** realize() with fresh tasks: tries other seeds (and in training the topic's other generators) until a task
   *  turns up that this round has not shown and, if possible, that was not among the recent ones. */
  function realizeFresh(step, seedStr) {
    const sources = [step].concat((step.alt || []).filter((a) => a.gen !== step.gen).map((a) => Object.assign({}, step, { gen: a.gen, params: a.params })));
    const store = recentStore(), kinds = store[KINDS_KEY] || [];
    // 0: new in every respect; from 1: a kind met lately, the longer ago the lower; 2: this kind was in the round already;
    // 3: this very task came lately; 4: this very task was in the round already
    const rankOf = (m, sig, key) => {
      if (S.seen.has(sig)) return 4;
      if ((store[key] || []).includes(sig)) return 3;
      if (!m.vorlage) return 0;
      if (S.kinds.has(m.vorlage)) return 2;
      const at = kinds.lastIndexOf(m.vorlage);
      return at < 0 ? 0 : 1 + (0.9 * at) / kinds.length;
    };
    let best = null;
    for (let si = 0; si < sources.length && !(best && best.rank < 2); si++) {
      const src = sources[si];
      const tries = si === 0 ? 14 : 5;
      for (let k = 0; k < tries; k++) {
        const m = realize(src, k || si ? seedStr + "#" + si + "." + k : seedStr);
        if (!m) break;
        const sig = taskSig(m), key = m.gen + "|" + m.level, rank = rankOf(m, sig, key);
        if (!best || rank < best.rank) best = { m, sig, key, rank };
        if (rank === 0) break;
      }
    }
    if (!best) return null;
    S.seen.add(best.sig);
    if (best.m.vorlage) {
      S.kinds.add(best.m.vorlage);
      store[KINDS_KEY] = kinds.filter((x) => x !== best.m.vorlage).concat(best.m.vorlage).slice(-KINDS_MAX);
    }
    rememberTask(best.key, best.sig);
    return best.m;
  }
  LW.realizeFresh = realizeFresh;

  function primaryState() {
    const inst = S.inst;
    const last = S.cur >= S.steps.length - 1;
    if (!inst) return { label: "Weiter", enabled: false, style: "continue" };
    if (S.mode === "exam") {
      if (S.phase === "finished") return { label: "Fertig", enabled: false, style: "finish" };
      if (S.phase === "assessing") return { label: "Bewertung abschließen", enabled: true, style: "finish" };
      const E = S.exam;
      if (S.phase === "control") {
        const open = examOpen();
        return { label: examNextPart() ? "Teil abschließen" : "Abgeben und auswerten", enabled: true, style: "finish", canGiveUp: open.length > 0, giveUpLabel: "Offene" };
      }
      // a task gone back to: its answer counts as it stands, the button leads on to where the learner was
      if (examIsBack()) return { label: E.checked ? "Zur Übersicht" : "Weiter zu " + examNr(E.front), enabled: true, style: "continue" };
      if (S.phase === "answering" && inst.question) {
        // no feedback during the exam: move on with an answer, or skip; both can be changed until the end
        return { label: "Weiter", enabled: !!inst.canCheck(), style: "check", canGiveUp: !E.answered.has(S.cur), giveUpLabel: "Überspringen" };
      }
      return { label: "Weiter", enabled: true, style: "continue" };
    }
    if (S.phase === "answering" && inst.question) {
      const label = inst.primaryLabel ? inst.primaryLabel() : S.attempts > 0 ? "Erneut prüfen" : "Prüfen";
      // a puzzle has no limit of tries; the solution is there once the learner has tried or opened a hint
      if (S.mode === "puzzle") return { label, enabled: !!inst.canCheck() && !S.needsChange, style: "check", canGiveUp: S.attempts > 0 || (S.hints || 0) > 0, giveUpLabel: "Lösung zeigen" };
      // a step with its own help (gang: "Zug zeigen") names the second button itself and keeps it at hand
      if (inst.helpLabel) {
        const help = inst.helpLabel();
        return { label, enabled: !!inst.canCheck() && !S.needsChange, style: "check", canGiveUp: !!help, giveUpLabel: help || undefined };
      }
      // After a wrong answer the learner has to change something before checking again.
      return { label, enabled: !!inst.canCheck() && !S.needsChange, style: "check", canGiveUp: S.attempts > 0 };
    }
    if (last) {
      const label = { review: "Fertig", mix: "Fertig", practice: "Training abschließen", puzzle: "Fertig" }[S.mode] || "Lektion abschließen";
      return { label, enabled: true, style: "finish" };
    }
    return { label: "Weiter", enabled: true, style: "continue" };
  }

  // ------------------------------------------------------------------ exam
  // No feedback before the end, and nothing is final before it: every task stays open for changes until the exam (or its
  // part) is handed in. S.cur is the task in focus, E.front the furthest one reached. The overview at the clock leads to
  // any task of the part, also to those not reached yet; tasks can be marked to come back to. After the last task a
  // card shows what is answered, open or marked, and only from there the exam is handed in. At the end (or when the
  // time is up) every task is checked at once with the answer standing there, wrong ones show their solution, and a
  // table sums up the result per topic.

  function fmtClock(sec) {
    sec = Math.max(0, Math.round(sec));
    return Math.floor(sec / 60) + ":" + String(sec % 60).padStart(2, "0");
  }

  /** Level by place when an exam runs as in the test: easier questions first, the hardest at the end. */
  function rampLevel(i, n) {
    const x = (i + 0.5) / Math.max(1, n);
    return x < 0.25 ? 2 : x < 0.65 ? 3 : 4;
  }

  /** First and last step of the part that is open (the whole exam when it has no parts). */
  function examRange() {
    const E = S.exam;
    if (!E.spec) return [0, S.steps.length - 1];
    const k = Math.max(0, E.curPart), next = E.parts[k + 1];
    return [E.parts[k].first, (next ? next.first : S.steps.length) - 1];
  }
  const examNextPart = () => (S.exam.spec ? S.exam.parts[Math.max(0, S.exam.curPart) + 1] || null : null);
  const examIsQ = (i) => (S.exam.spec ? !!(S.exam.meta[i] && S.exam.meta[i].question) : true);
  function examQuestions() {
    const [a, b] = examRange(), list = [];
    for (let i = a; i <= b; i++) if (examIsQ(i)) list.push(i);
    return list;
  }
  /** The number of a question within its part. */
  const examNr = (i) => Math.max(1, examQuestions().filter((k) => k <= i).length);
  const examOpen = () => examQuestions().filter((i) => !S.exam.answered.has(i));
  const examIsBack = () => S.phase !== "control" && (S.cur < S.exam.front || !!S.exam.checked);

  /** The numbers of the part as buttons: answered, open, marked, not seen yet. */
  function examGrid() {
    const E = S.exam;
    return el("div", { class: "lw-exam-grid" }, examQuestions().map((i, k) => {
      const given = E.answered.has(i), flag = E.flags.has(i), seen = !!S.insts[i], now = S.phase !== "control" && S.cur === i;
      const b = el("button", { type: "button", text: String(k + 1),
        class: "lw-exam-no" + (given ? " given" : seen ? " open" : " new") + (flag ? " flag" : "") + (now ? " now" : ""),
        "aria-label": "Aufgabe " + (k + 1) + ", " + (given ? "beantwortet" : seen ? "offen" : "noch nicht gesehen") + (flag ? ", vorgemerkt" : "") });
      if (now) b.setAttribute("aria-current", "true");
      b.addEventListener("click", () => examGoto(i));
      return b;
    }));
  }
  const examLegend = () => el("div", { class: "lw-exam-legend", "aria-hidden": "true" }, [["given", "beantwortet"], ["open", "offen"], ["flag open", "vorgemerkt"]]
    .map(([cls, t]) => el("span", null, [el("i", { class: "lw-exam-no " + cls }), t])));

  /** Clock and overview button; they stay at the top while the exam runs. Returns the clock. */
  function examBar(minutes) {
    const E = S.exam;
    const clock = el("div", { class: "lw-exam-clock", role: "timer", "aria-live": "off", text: fmtClock(minutes * 60) });
    const count = el("span", { class: "count" });
    const btn = el("button", { class: "lw-exam-nav", type: "button", "aria-expanded": "false" }, [el("span", { text: "Übersicht" }), count]);
    const panel = el("div", { class: "lw-exam-panel", role: "dialog", "aria-label": "Übersicht der Aufgaben" });
    panel.hidden = true;
    E.nav = { count, panel, open(on) {
      panel.hidden = !on;
      btn.setAttribute("aria-expanded", on ? "true" : "false");
      examPaint();
    } };
    btn.addEventListener("click", (e) => { e.stopPropagation(); E.nav.open(panel.hidden); });
    panel.addEventListener("click", (e) => e.stopPropagation());
    E.away = (e) => { if (!panel.hidden && (e.type !== "keydown" || e.key === "Escape")) E.nav.open(false); };
    document.addEventListener("click", E.away);
    document.addEventListener("keydown", E.away);
    S.root.append(el("div", { class: "lw-exam-bar" }, [btn, clock, panel]));
    return clock;
  }

  /** Number and mark button on a task card of an exam. */
  function examDress(i, inst) {
    const E = S.exam, label = inst.el.querySelector(".lw-step-label");
    if (!label) return;
    if (!E.spec) {
      const name = label.querySelector("span:not(.dot)");
      inst.examTitle = name ? name.textContent : "";
      if (name) name.textContent = (E.format === "tmua" || E.format === "tara" ? "Question " : "Aufgabe ") + (i + 1);
      // as in the test, nothing tells how hard a question is meant to be
      if (E.format) label.querySelectorAll(".lw-level").forEach((x) => x.remove());
    }
    if (E.over) return;
    const b = el("button", { class: "lw-exam-flag", type: "button", "aria-pressed": "false", text: "Vormerken" });
    b.addEventListener("click", () => {
      const on = !E.flags.has(i);
      if (on) E.flags.add(i); else E.flags.delete(i);
      b.setAttribute("aria-pressed", on ? "true" : "false");
      b.textContent = on ? "Vorgemerkt" : "Vormerken";
      examPaint();
    });
    label.append(b);
  }

  /** Brings cards, overview and control card in line with the answers. */
  function examPaint() {
    const E = S.exam;
    if (!E || E.over || !E.nav) return;
    const list = examQuestions(), given = list.filter((i) => E.answered.has(i)).length;
    for (const i of list) {
      const inst = S.insts[i];
      if (!inst) continue;
      inst.el.classList.toggle("exam-given", E.answered.has(i));
      inst.el.classList.toggle("exam-later", !E.answered.has(i) && (i < E.front || !!E.checked));
    }
    E.nav.count.textContent = given + "/" + list.length;
    if (!E.nav.panel.hidden) {
      E.nav.panel.innerHTML = "";
      E.nav.panel.append(el("div", { class: "lw-exam-panel-title", text: given + " von " + list.length + " beantwortet" }), examGrid(), examLegend());
    }
    if (E.control) {
      const open = list.length - given, flags = list.filter((i) => E.flags.has(i)).length;
      const last = !examNextPart();
      const text = (open ? "**" + (open === 1 ? "Eine Aufgabe ist" : open + " Aufgaben sind") + " noch offen.** " : "**Alle Aufgaben sind beantwortet.** ") +
        (flags ? (flags === 1 ? "Eine ist vorgemerkt. " : flags + " sind vorgemerkt. ") : "") +
        "Tippe auf eine Nummer, um die Antwort zu ändern oder nachzuholen. " +
        (last ? "Nach dem Abgeben ist nichts mehr zu ändern." : "Nach dem Abschließen kommst du in diesen Teil nicht mehr zurück.") +
        (open && (E.format === "tmua" || E.format === "tara") ? " Falsche Antworten kosten nichts: Rate lieber, als etwas offen zu lassen." : "");
      E.control.body.innerHTML = "";
      E.control.body.append(el("div", { class: "lw-md", html: md(text) }), examGrid(), examLegend());
    }
  }

  /** An answer was changed, in the task in focus or in any other one still open. */
  function examTouched(i) {
    const E = S.exam, inst = S.insts[i];
    if (!inst || !inst.question || E.over || i < examRange()[0]) { announce(); return; }
    let ok = false;
    try { ok = !!inst.canCheck(); } catch (e) { /* counts as open */ }
    if (ok) E.answered.add(i); else E.answered.delete(i);
    if (S.cur !== i || S.phase === "control") examFocus(i, false);
    else { examPaint(); announce(); }
  }

  /** Puts a task that is already on the page in focus. */
  function examFocus(i, scroll) {
    const inst = S.insts[i];
    if (!inst) return;
    if (S.inst && S.inst !== inst && S.inst.leave) S.inst.leave();
    S.cur = i;
    S.inst = inst;
    S.phase = inst.question ? "answering" : "done";
    examPaint();
    if (scroll) requestAnimationFrame(() => inst.el.scrollIntoView({ behavior: reduceMotion() ? "auto" : "smooth", block: "start" }));
    announce();
  }

  /** From the overview to any task of the part; those in between not seen yet appear as open ones. */
  function examGoto(i) {
    const E = S.exam;
    if (!E || E.over) return;
    if (E.nav) E.nav.open(false);
    if (!S.insts[i]) {
      while (E.front < i) showStep(E.front + 1, E.front + 1 < i);
      return;
    }
    examFocus(i, true);
  }

  /** On from the task in focus: to the furthest one reached, to the next new one, or to the control card. */
  function examNext() {
    const E = S.exam;
    if (!E.checked && S.cur < E.front) { examFocus(E.front, true); return; }
    if (!E.checked && S.cur < examRange()[1]) { showStep(S.cur + 1); return; }
    examControl();
  }

  /** The card before handing in. */
  function examControl() {
    const E = S.exam;
    if (S.inst && S.inst.leave) S.inst.leave();
    E.checked = true;
    if (!E.control) {
      const body = el("div");
      const card = el("section", { class: "lw-step lw-exam-control" }, [
        el("div", { class: "lw-step-label" }, [el("span", { class: "dot" }), el("span", { text: "Vor dem Abgeben" })]), body]);
      card.style.scrollMarginTop = "calc(var(--inset-top) + 8px)";
      E.control = { el: card, body };
      S.root.append(card);
    }
    S.inst = { el: E.control.el, question: false };
    S.phase = "control";
    examPaint();
    requestAnimationFrame(() => E.control && E.control.el.scrollIntoView({ behavior: reduceMotion() ? "auto" : "smooth", block: "start" }));
    announce();
  }

  /** Takes the tools of the running exam off the page. */
  function examTidy() {
    const E = S.exam;
    S.root.classList.remove("lw-exam-running");
    if (E.away) { document.removeEventListener("click", E.away); document.removeEventListener("keydown", E.away); }
    if (E.nav) E.nav.panel.hidden = true;
    if (E.control) { E.control.el.remove(); E.control = null; }
    S.root.querySelectorAll(".lw-exam-flag").forEach((x) => x.remove());
    S.insts.forEach((inst, i) => {
      if (!inst) return;
      if (inst.leave) inst.leave();
      if (inst.lock) inst.lock();
      inst.el.classList.remove("exam-open", "exam-given", "exam-later");
      inst.el.classList.add("done");
      if (inst.question && !E.answered.has(i)) inst.el.classList.add("exam-skipped");
      const name = inst.examTitle && inst.el.querySelector(".lw-step-label span:not(.dot)");
      if (name) name.textContent += " · " + inst.examTitle;
    });
  }

  function finishExam(timeUp) {
    const E = S.exam;
    if (!E || S.phase === "finished") return;
    if (E.spec) { specFinish(timeUp); return; }
    if (E.over) return;
    E.over = true;
    clearInterval(E.timer);
    examTidy();
    // tasks the time did not reach come with their solution too
    for (let i = 0; i < S.steps.length; i++) if (!S.insts[i]) renderLate(i);
    S.results = [];
    for (let i = 0; i < S.steps.length; i++) {
      const inst = S.insts[i];
      if (!inst) { record({ correct: false, skipped: true, attempts: 1 }, i); continue; }
      if (!inst.question) continue;
      if (E.answered.has(i)) {
        let r = { correct: false };
        try { r = inst.check() || r; } catch (e) { /* a broken task counts as wrong */ }
        record({ correct: !!r.correct, attempts: 1, entered: r.entered }, i);
        inst.el.classList.add(r.correct ? "state-correct" : "state-wrong");
        if (!r.correct && inst.reveal) inst.reveal();
      } else {
        if (inst.reveal) inst.reveal();
        if (inst.lock) inst.lock();
        inst.el.classList.add("state-wrong");
        record({ correct: false, skipped: true, attempts: 1 }, i);
      }
    }
    const used = Math.round((Date.now() - S.startedAt) / 1000);
    const byTopic = new Map();
    for (const r of S.results) {
      const key = r.topicId || "?";
      const t = byTopic.get(key) || { title: E.topics[key] || "Weitere Aufgaben", n: 0, ok: 0 };
      t.n += 1;
      if (r.correct) t.ok += 1;
      byTopic.set(key, t);
    }
    const total = S.results.length, ok = S.results.filter((r) => r.correct).length;
    const rows = [...byTopic.values()].sort((a, b) => a.ok / a.n - b.ok / b.n).map((t) =>
      el("div", { class: "lw-exam-row" + (t.ok / t.n < 0.6 ? " weak" : "") }, [
        el("span", { class: "name", text: t.title }),
        el("span", { class: "bar" }, [el("span", { style: "width:" + Math.round((100 * t.ok) / t.n) + "%" })]),
        el("span", { class: "count", text: t.ok + " / " + t.n }),
      ]));
    const summary = el("section", { class: "lw-step lw-exam-summary" }, [
      el("div", { class: "lw-step-label" }, [el("span", { class: "dot" }), el("span", { text: "Auswertung" })]),
      el("div", { class: "lw-exam-score", text: ok + " von " + total + " richtig" }),
      el("div", { class: "lw-subtitle", text: (timeUp ? "Die Zeit ist abgelaufen. " : "") + "Gebraucht: " + fmtClock(used) + " von " + fmtClock(E.minutes * 60) + " Minuten." }),
      el("div", { class: "lw-exam-table" }, rows),
      E.format === "tmua" ? el("div", { class: "lw-md lw-tmua-score", html: md(tmuaScoreText(ok, total) + levelNote(E.level)) }) : null,
      E.format === "tara" ? el("div", { class: "lw-md lw-tmua-score", html: md(taraPaceText(used, total)) }) : null,
      el("div", { class: "lw-md", html: md(ok === total ? "Alles richtig. Diese Themen sitzen." : "Unten stehen alle Aufgaben mit Lösung. Rot markierte Themen lohnen eine Trainingsrunde." + (S.logMistakes ? " Falsch beantwortete Aufgaben stehen im **Fehlerprotokoll** und kommen wieder." : "")) }),
    ]);
    const head = S.root.querySelector(".lw-head");
    if (head && head.nextSibling) S.root.insertBefore(summary, head.nextSibling); else S.root.append(summary);
    requestAnimationFrame(() => summary.scrollIntoView({ behavior: reduceMotion() ? "auto" : "smooth", block: "start" }));
    E.timeUp = !!timeUp;
    finish();
  }

  /** TMUA scale 1.0 to 9.0, estimated from the share of correct answers (scaled to 40 questions). */
  function tmuaScore(ok, total) {
    const raw = total ? (ok / total) * 40 : 0;
    // anchors from the vault (Prüfungsstruktur TMUA): about 26 of 40 gave 7.0, about 34 of 40 gave 8.0
    const P = [[0, 1], [5, 2], [10, 3.2], [15, 4.4], [20, 5.6], [26, 7], [34, 8], [37, 8.5], [40, 9]];
    for (let i = 1; i < P.length; i++) if (raw <= P[i][0]) { const f = (raw - P[i - 1][0]) / (P[i][0] - P[i - 1][0]); return Math.round((P[i - 1][1] + f * (P[i][1] - P[i - 1][1])) * 10) / 10; }
    return 9;
  }
  LW.tmuaScore = tmuaScore;
  /** An estimate from tasks easier or harder than the test says so; "Schwer" is the level of the test. */
  function levelNote(level) {
    if (!level || level === 3) return "";
    return " Alle Aufgaben liefen auf Stufe **" + LEVELS[level].name + "**, " + (level < 3 ? "leichter als im Test: Der Wert liegt darum zu hoch." : "schwerer als im Test: Der Wert liegt darum zu niedrig.");
  }
  /** TARA: time per question against the test, 40 minutes for 22 questions. */
  function taraPaceText(used, total) {
    if (!total) return "";
    const per = Math.round(used / total);
    const slow = per > 115;
    return "Im Schnitt **" + fmtClock(per) + "** pro Frage; im Test sind es 40 Minuten für 22 Fragen, also knapp **1:50**. " +
      (slow ? "Lass harte Fragen schneller los: Raten kostet nichts, Zeit schon." : "Das Tempo passt zum Test.");
  }
  function tmuaScoreText(ok, total) {
    const s = tmuaScore(ok, total);
    return "Geschätzter TMUA-Wert: **" + String(s).replace(".", ",") + "** von 9,0. Grobe Schätzung aus " + ok + " von " + total + " richtig, auf 40 Fragen hochgerechnet: Früher entsprachen rund 26 von 40 etwa 7,0 und rund 34 von 40 etwa 8,0. Dein Arbeitsziel 7,5 heißt etwa 29 bis 30 von 40; die echte Umrechnung schwankt von Jahr zu Jahr.";
  }

  // ------------------------------------------------------------------ exams from a file: Abitur, Uni, TMUA
  // courses/<course>/exams/<id>.json:
  // { id, format: "abitur" | "uni" | "tmua", title, subtitle, md, minutes,
  //   parts: [{ id, title, minutes, calculator, formulas, aids, md,
  //             steps: [step | { type: "ref", lesson, step, points, part } | { type: "gen", gen, level, points, topicId }] }] }
  // Answers are handed in without feedback. At the end (or when the time is up) choice, numeric and proof tasks are
  // marked at once; written tasks (rubric) open their Erwartungshorizont, and the learner ticks what the own solution
  // contains. Abitur: Bewertungseinheiten to Notenpunkte. Uni: Punkte to the grade 1,0 to 5,0, passed from 50 percent.
  // TMUA: right answers to the scale 1 to 9. A part with its own minutes closes when they are up (Teil ohne Hilfsmittel).

  const UNI_KEY = [[95, "1,0"], [90, "1,3"], [85, "1,7"], [80, "2,0"], [75, "2,3"], [70, "2,7"], [65, "3,0"], [60, "3,3"], [55, "3,7"], [50, "4,0"], [0, "5,0"]];
  LW.uniNote = (pct) => (UNI_KEY.find(([p]) => pct >= p) || [0, "5,0"])[1];
  const EXAM_KICKER = { abitur: "Abiturklausur", uni: "Uni-Klausur", tmua: "TMUA-Paper", tara: "TARA" };
  const fmtPts = (x) => String(Math.round(x * 10) / 10).replace(".", ",");
  const pointsOf = (st) => (st.type === "rubric" || st.type === "essay"
    ? st.points || (st.criteria || []).reduce((s, c) => s + (c.points || 1), 0) || 1
    : st.points != null ? st.points : 1);
  /** A writing task: an essay step, or a generator that makes one (its definition says kind: "essay"). */
  const isEssay = (st) => !!st && (st.type === "essay" || (st.type === "gen" && !!LW.generators[st.gen] && LW.generators[st.gen].kind === "essay"));
  /** TARA module names in short: CT, PS. */
  const taraShort = (t) => (/^critical/i.test(t) ? "CT" : /^problem/i.test(t) ? "PS" : t);

  /** The grade of an exam: big for the summary, text for the app, passed, and the percentage. */
  function examGrade(format, got, max, ok, total, parts) {
    const pct = max ? (100 * got) / max : 0;
    if (format === "tara") {
      // raw score per module; the Writing Task is not marked in the test and stays out of it
      const mods = (parts || []).filter((x) => x.max > 0 && !/^writing/i.test(x.title));
      const text = mods.length ? mods.map((x) => taraShort(x.title) + " " + fmtPts(x.got) + "/" + fmtPts(x.max)).join(" · ") : ok + "/" + total;
      return { text, big: text, passed: pct >= 50, pct };
    }
    if (format === "tmua") {
      const s = tmuaScore(ok, total), t = String(s).replace(".", ",");
      return { text: t, big: t + " von 9,0", passed: s >= 7, pct };
    }
    if (format === "uni") {
      const n = LW.uniNote(pct);
      return { text: n, big: "Note " + n, passed: pct >= 50, pct };
    }
    const np = LW.notenpunkte(pct);
    return { text: np + " NP", big: np + (np === 1 ? " Notenpunkt" : " Notenpunkte"), passed: np >= 5, pct };
  }
  LW.examGrade = examGrade;

  function gradeKeyText(format) {
    if (format === "tara") return "Rohwert je Modul: jede richtige Antwort ein Punkt, falsche kosten nichts. UAT-UK rechnet jedes Modul auf 1,0 bis 9,0 um (Median 4,5, 90. Perzentil 7,0); eine offizielle Umrechnungstabelle gibt es nicht. Die Writing Task wird im Test nicht benotet, sondern an die Universitäten geschickt.";
    if (format === "uni") return "Notenschlüssel: ab 50 Prozent 4,0 (bestanden), dann alle 5 Prozent eine Stufe besser: 3,7, 3,3, 3,0, 2,7, 2,3, 2,0, 1,7, 1,3 und ab 95 Prozent 1,0. Unter 50 Prozent 5,0.";
    if (format === "tmua") return "Die Schätzung rechnet auf 40 Fragen hoch: rund 26 von 40 entsprachen früher etwa 7,0, rund 34 von 40 etwa 8,0. Falsche Antworten kosten nichts.";
    const key = NP_KEY.filter(([, n]) => n % 3 === 0 || n === 15).map(([p, n]) => n + " NP ab " + p + " %").join(" · ");
    return "Notenschlüssel der Oberstufe: " + key + ". Unter 20 Prozent gibt es 0 Punkte; ab 5 Punkten gilt eine Leistung als ausreichend.";
  }

  async function startSpecExam(X) {
    const spec = X.spec || (await fetchJSON(X.url));
    const base = X.url ? X.url.replace(/[^/]*$/, "") : "";
    const format = spec.format || X.format || "abitur";
    // admission tests count questions, not points, and allow no calculator
    const test = format === "tmua" || format === "tara";
    const unit = format === "uni" ? "P." : test ? "" : "BE";
    const parts = spec.parts && spec.parts.length ? spec.parts : [{ steps: spec.steps || [] }];
    const lessons = new Map();
    const steps = [], meta = [], partInfo = [], drawn = new Map();
    for (let pi = 0; pi < parts.length; pi++) {
      const P = parts[pi];
      const pid = P.id || String.fromCharCode(65 + pi);
      const aidsOk = !test && P.calculator !== false;
      const info = { id: pid, title: P.title || (parts.length > 1 ? "Teil " + pid : "Aufgaben"), minutes: P.minutes || 0,
        calculator: aidsOk, formulas: aidsOk && P.formulas !== false, max: 0, first: steps.length, deadline: 0 };
      const resolved = [];
      for (const raw of P.steps || []) {
        let st = raw;
        if (raw.type === "gen" && Array.isArray(raw.oder)) {
          // one of several question types at this place, drawn anew every time; those used least so far come first
          const all = [raw].concat(raw.oder).filter((x) => LW.generators[x.gen]);
          const least = Math.min(...all.map((x) => drawn.get(x.gen) || 0));
          const x = shuffled(all.filter((y) => (drawn.get(y.gen) || 0) === least), "oder" + S.run + "." + pi + "." + resolved.length)[0] || raw;
          st = Object.assign({}, raw, { gen: x.gen, params: x.params, topicId: x.topicId, topicTitle: x.topicTitle });
          delete st.oder;
        }
        if (st.type === "gen") {
          drawn.set(st.gen, (drawn.get(st.gen) || 0) + 1);
          // a level chosen in the app replaces the levels of the file
          if (X.level && !isEssay(st)) st = Object.assign({}, st, { level: clampLevel(X.level) });
        }
        if (raw.type === "ref") {
          // a task taken word for word from a lesson; points, part and label may be set anew
          const url = base + "../lessons/" + raw.lesson + ".json";
          if (!lessons.has(url)) lessons.set(url, await fetchJSON(url));
          const found = normalizeSteps(lessons.get(url)).find((x) => x.id === raw.step);
          if (!found) throw new Error("Klausur: Schritt " + raw.step + " fehlt in " + raw.lesson + ".");
          st = Object.assign({}, found);
          ["points", "part", "label", "md", "topicId"].forEach((key) => { if (raw[key] != null) st[key] = raw[key]; });
        }
        resolved.push(st);
      }
      const isQ = (st) => QUESTION_TYPES.includes(st.type);
      info.max = resolved.filter(isQ).reduce((sum, st) => sum + pointsOf(st), 0);
      const qCount = resolved.filter(isQ).length;
      const writing = resolved.some(isEssay);
      const facts = [info.minutes ? info.minutes + " Minuten" : null,
        unit ? (info.max ? fmtPts(info.max) + " " + unit : null)
          : writing ? (qCount === 1 ? "eine Aufgabe" : qCount + " Aufgaben") : qCount ? qCount + (qCount === 1 ? " Frage" : " Fragen") : null,
        P.aids || (aidsOk ? "Taschenrechner und Formelsammlung erlaubt" : "ohne Taschenrechner und Formelsammlung")].filter(Boolean);
      const intro = ["**" + info.title + "**", facts.join(" · ")];
      if (pi === 0 && spec.md) intro.push(spec.md);
      if (P.md) intro.push(P.md);
      steps.push({ id: "teil-" + pid, type: "text", label: parts.length > 1 ? "Teil " + pid : "Hinweise", md: intro.join("\n\n"), lessonId: null, review: false });
      meta.push({ partIndex: pi, question: false });
      let n = 0;
      resolved.forEach((st, k) => {
        const q = isQ(st);
        if (q) n += 1;
        const label = st.part ? "Aufgabe " + st.part : isEssay(st) ? "Writing Task" : test ? "Question " + n : "Aufgabe " + (parts.length > 1 ? pid : "") + n;
        steps.push(Object.assign({}, st, { id: pid + "." + (st.id || "s" + (k + 1)), lessonId: null, review: false, from: null, courseId: st.courseId || X.courseId }));
        meta.push({ partIndex: pi, question: q, points: q ? pointsOf(st) : 0, self: q && (st.type === "rubric" || isEssay(st)), label,
          topicId: st.topicId || null, topicTitle: st.topicTitle || null });
      });
      partInfo.push(info);
    }
    const minutes = Math.max(1, spec.minutes || X.minutes || partInfo.reduce((sum, x) => sum + x.minutes, 0) || 60);
    const maxPoints = partInfo.reduce((sum, x) => sum + x.max, 0);
    S.steps = steps;
    S.exam = { title: spec.title || X.title || "Klausur", courseId: X.courseId, chapterId: null, examId: spec.id || X.examId || null,
      minutes, topics: {}, answered: new Set(), flags: new Set(), front: 0, checked: false, deadline: Date.now() + minutes * 60000, timer: null,
      timeUp: false, format, level: X.level || null, spec: true, unit, meta, parts: partInfo, curPart: -1, maxPoints, over: false };
    S.lesson = { id: "exam", title: S.exam.title };
    S.base = base + "../lessons/";
    S.root.classList.add("lw-exam-running");
    if (test) S.root.classList.add("lw-paper");
    const size = format === "tara" ? (partInfo.length > 1 ? partInfo.length + " Module" : null)
      : maxPoints ? fmtPts(maxPoints) + " " + (unit === "P." ? "Punkte" : unit || "Fragen") : null;
    S.root.append(el("header", { class: "lw-head exam" }, [
      el("div", { class: "lw-kicker", text: X.kicker || EXAM_KICKER[format] || "Klausur" }),
      el("div", { class: "lw-title", text: S.exam.title }),
      el("div", { class: "lw-subtitle", text: [spec.subtitle, minutes + " Minuten", size].filter(Boolean).join(" · ") + ". Bewertet wird erst am Ende, bis dahin lässt sich jede Antwort ändern." }),
    ]));
    S.exam.clock = examBar(minutes);
    S.exam.timer = setInterval(examTick, 1000);
  }

  function examTick() {
    const E = S.exam;
    if (!E || E.over) return;
    const now = Date.now();
    const left = (E.deadline - now) / 1000;
    const P = E.parts[E.curPart];
    const partLeft = P && P.deadline ? (P.deadline - now) / 1000 : Infinity;
    const shown = Math.min(left, partLeft);
    E.clock.textContent = (partLeft < left ? "Teil " + P.id + "  " : "") + fmtClock(shown);
    E.clock.classList.toggle("low", shown <= 60);
    if (left <= 0) finishExam(true);
    else if (partLeft <= 0) closePart();
  }

  /** A part is over, by its clock or by hand: its open tasks stay unanswered, the next part begins. There is no way back. */
  function closePart() {
    const E = S.exam;
    const [a, b] = examRange();
    E.parts[E.curPart].deadline = 0;
    const next = E.parts[E.curPart + 1];
    if (!next) { finishExam(true); return; }
    if (E.nav) E.nav.open(false);
    for (let i = a; i <= b; i++) {
      const inst = S.insts[i];
      if (!inst) continue;
      if (inst.leave) inst.leave();
      if (inst.lock) inst.lock();
      inst.el.classList.add("done", "exam-closed");
      inst.el.querySelectorAll(".lw-exam-flag").forEach((x) => x.remove());
    }
    if (E.control) { E.control.el.remove(); E.control = null; }
    E.checked = false;
    E.front = next.first;
    showStep(next.first);
  }

  /** Entering a new part starts its clock and tells the app which tools are allowed. */
  function examEnter(i) {
    const E = S.exam;
    const m = E.meta[i];
    if (!m || m.partIndex === E.curPart || E.over) return;
    E.curPart = m.partIndex;
    const P = E.parts[m.partIndex];
    P.deadline = P.minutes ? Math.min(E.deadline, Date.now() + P.minutes * 60000) : 0;
    post({ type: "tools", calculator: P.calculator, formulas: P.formulas });
  }

  /** Exam tasks are named by number with their points, whatever their source called them. */
  function examDecorate(i, inst) {
    const m = S.exam.spec ? S.exam.meta[i] : null;
    if (!m || !m.question) return;
    const label = inst.el.querySelector(".lw-step-label");
    if (!label) return;
    // no training level inside an exam, also not on written tasks
    label.querySelectorAll(".lw-level").forEach((x) => x.remove());
    if (m.self) return;
    const name = label.querySelector("span:not(.dot)");
    if (name) name.textContent = m.label;
    label.querySelectorAll(".lw-level").forEach((x) => x.remove());
    if (S.exam.unit) label.append(el("span", { class: "lw-be", text: fmtPts(m.points) + " " + S.exam.unit }));
  }

  /** A task the time did not reach: shown after the end at its place, with the solution. */
  function renderLate(i) {
    let step = S.steps[i];
    if (step.type === "gen") {
      try {
        const made = realizeFresh(step, S.seed + "|" + step.id + "|" + S.run);
        if (made) { step = made; S.steps[i] = made; }
      } catch (e) { return; }
    }
    const render = R[step.type];
    let inst = null;
    try { inst = render ? render(step, stepContext()) : null; } catch (e) { inst = null; }
    if (!inst) return;
    S.insts[i] = inst;
    examDecorate(i, inst);
    if (inst.question) examDress(i, inst);
    inst.el.classList.add("done");
    if (inst.question) inst.el.classList.add("exam-late");
    let after = null;
    for (let j = i + 1; j < S.steps.length; j++) if (S.insts[j] && S.insts[j].el.isConnected) { after = S.insts[j].el; break; }
    if (after) S.root.insertBefore(inst.el, after); else S.root.append(inst.el);
  }

  function specFinish(timeUp) {
    const E = S.exam;
    if (!E || E.over) return;
    E.over = true;
    clearInterval(E.timer);
    E.timeUp = !!timeUp;
    examTidy();
    const free = E.format !== "tmua" && E.format !== "tara";
    post({ type: "tools", calculator: free, formulas: free });
    for (let i = 0; i < S.steps.length; i++) if (!S.insts[i]) renderLate(i);
    E.used = Math.round((Date.now() - S.startedAt) / 1000);
    E.items = [];
    for (let i = 0; i < S.steps.length; i++) {
      const m = E.meta[i], inst = S.insts[i];
      if (!m || !m.question || !inst) continue;
      const answered = E.answered.has(i);
      const item = { i, m, inst, answered, max: m.points, points: 0, correct: false, self: m.self && typeof inst.assess === "function" };
      if (item.self && answered) {
        inst.assess();
      } else if (!item.self && answered) {
        let r = { correct: false };
        try { r = inst.check() || r; } catch (e) { /* a broken task counts as wrong */ }
        item.correct = !!r.correct;
        item.entered = r.entered;
        // a written task graded by its check questions scores the share answered right
        item.points = typeof r.points === "number" && r.max ? (m.points * r.points) / r.max : item.correct ? m.points : 0;
        inst.el.classList.add(item.correct ? "state-correct" : "state-wrong");
        if (!item.correct && inst.reveal) inst.reveal();
        if (inst.lock) inst.lock();
      } else {
        // not handed in: the solution is there to learn from, it scores nothing
        if (inst.reveal) inst.reveal();
        if (inst.lock) inst.lock();
        inst.el.classList.add("state-wrong");
      }
      E.items.push(item);
    }
    E.card = el("section", { class: "lw-step lw-exam-summary" });
    const head = S.root.querySelector(".lw-head");
    if (head && head.nextSibling) S.root.insertBefore(E.card, head.nextSibling); else S.root.prepend(E.card);
    E.paint = paintExam;
    if (E.items.some((x) => x.self && x.answered)) {
      S.phase = "assessing";
      paintExam(false);
      announce();
      requestAnimationFrame(() => E.card.scrollIntoView({ behavior: reduceMotion() ? "auto" : "smooth", block: "start" }));
    } else {
      finalizeExam();
      requestAnimationFrame(() => E.card.scrollIntoView({ behavior: reduceMotion() ? "auto" : "smooth", block: "start" }));
    }
  }

  function examTotals() {
    const E = S.exam;
    const parts = E.parts.map((x) => ({ title: x.title, got: 0, max: 0 }));
    let got = 0, max = 0, ok = 0;
    for (const x of E.items) {
      const pts = x.self ? (x.answered ? x.inst.result().points : 0) : x.points;
      x.now = pts;
      got += pts;
      max += x.max;
      if (x.self ? x.answered && pts >= x.max / 2 : x.correct) ok += 1;
      parts[x.m.partIndex].got += pts;
      parts[x.m.partIndex].max += x.max;
    }
    return { got, max, ok, total: E.items.length, parts };
  }

  function paintExam(final) {
    const E = S.exam;
    const T = examTotals();
    const g = examGrade(E.format, T.got, T.max, T.ok, T.total, T.parts);
    const row = (name, got, max) => el("div", { class: "lw-exam-row" + (max && got / max < 0.5 ? " weak" : "") }, [
      el("span", { class: "name", text: name }),
      el("span", { class: "bar" }, [el("span", { style: "width:" + (max ? Math.round((100 * got) / max) : 0) + "%" })]),
      el("span", { class: "count", text: fmtPts(got) + " / " + fmtPts(max) }),
    ]);
    const tara = E.format === "tara";
    // TARA: the multiple-choice questions count, the Writing Task is checked apart
    const mcq = E.items.filter((x) => !x.m.self), okMcq = mcq.filter((x) => x.correct).length;
    const amount = tara ? okMcq + " von " + mcq.length + " Fragen richtig"
      : E.format === "tmua" ? T.ok + " von " + T.total + " richtig" : fmtPts(T.got) + " von " + fmtPts(T.max) + (E.unit === "P." ? " Punkten" : " BE");
    const pct = tara ? (mcq.length ? (100 * okMcq) / mcq.length : 0) : g.pct;
    const verdict = E.format === "uni" ? (g.passed ? ", bestanden" : ", nicht bestanden") : "";
    E.card.innerHTML = "";
    E.card.append(
      el("div", { class: "lw-step-label" }, [el("span", { class: "dot" }), el("span", { text: final ? "Auswertung" : "Selbstbewertung" })]),
      el("div", { class: "lw-exam-score", text: g.big }),
      el("div", { class: "lw-subtitle", text: amount + ", " + Math.round(pct) + " Prozent" + verdict + ". " + (E.timeUp ? "Die Zeit ist abgelaufen. " : "") + "Gebraucht: " + fmtClock(E.used) + " von " + fmtClock(E.minutes * 60) + " Minuten." }),
    );
    if (!final) {
      E.card.append(el("div", { class: "lw-md lw-exam-hint", html: md(tara
        ? "**Jetzt prüfst du deine Writing Task.** Unter dem Text steht eine Mustergliederung zu deiner Aussage. Hake ab, was dein Text wirklich leistet. Die Fragen sind schon ausgewertet. Zum Schluss: **Bewertung abschließen**."
        : "**Jetzt bewertest du selbst.** Unter jeder schriftlichen Aufgabe steht der Erwartungshorizont. Hake ab, was deine Lösung wirklich enthält; Punkte und Note rechnen mit. Auswahl-, Rechen- und Beweisbausteine sind schon bewertet. Zum Schluss: **Bewertung abschließen**.") }));
    }
    if (T.parts.length > 1) E.card.append(el("div", { class: "lw-exam-table" }, T.parts.map((x) => row(x.title, x.got, x.max))));
    if (E.items.some((x) => x.m.topicTitle)) {
      // by question type: where the points went
      const by = new Map();
      for (const x of E.items) {
        const key = x.m.topicTitle || x.m.label;
        const t = by.get(key) || { got: 0, max: 0 };
        t.got += x.now;
        t.max += x.max;
        by.set(key, t);
      }
      E.card.append(el("div", { class: "lw-exam-table lw-exam-tasks" }, [...by.entries()].sort((a, b) => a[1].got / a[1].max - b[1].got / b[1].max).map(([k, t]) => row(k, t.got, t.max))));
    } else {
      E.card.append(el("div", { class: "lw-exam-table lw-exam-tasks" }, E.items.map((x) => row(x.m.label + (x.answered ? "" : " (offen)"), x.now, x.max))));
    }
    if (final) {
      E.card.append(el("div", { class: "lw-md lw-np-key", html: md(gradeKeyText(E.format)) }));
      if (S.logMistakes && E.items.some((x) => !x.correct && S.steps[x.i].gen)) {
        E.card.append(el("div", { class: "lw-md", html: md("Falsch beantwortete Aufgaben stehen im **Fehlerprotokoll** und kommen wieder.") }));
      }
    }
  }

  function finalizeExam() {
    const E = S.exam;
    if (!E || S.phase === "finished") return;
    S.results = [];
    for (const x of E.items) {
      let pts = x.points;
      if (x.self) {
        pts = x.answered ? x.inst.result().points : 0;
        x.correct = x.answered && pts >= x.max / 2;
        if (x.inst.lock) x.inst.lock();
        if (x.answered) x.inst.el.classList.add(x.correct ? "state-correct" : "state-wrong");
      }
      record({ correct: x.correct, attempts: 1, self: x.self, skipped: !x.answered, points: pts, max: x.max, entered: x.entered }, x.i);
      const r = S.results[S.results.length - 1];
      r.part = x.m.label;
      if (!r.topicId && x.m.topicId) r.topicId = x.m.topicId;
    }
    const T = examTotals();
    const g = examGrade(E.format, T.got, T.max, T.ok, T.total, T.parts);
    Object.assign(E, { points: T.got, maxPoints: T.max, grade: g.text, passed: g.passed, share: T.max ? T.got / T.max : 0,
      partScores: T.parts.map((x) => ({ title: x.title, got: x.got, max: x.max })) });
    paintExam(true);
    finish();
  }

  /** After a generated task: one more of the same kind, with new numbers, right after this one. */
  function variantButton(card, source) {
    if (!source || S.mode === "review" || S.mode === "exam" || S.mode === "mix") return;
    const b = el("button", { class: "lw-variant", type: "button", text: "Noch eine Aufgabe dieser Art" });
    b.addEventListener("click", () => {
      if (S.phase === "answering" || S.phase === "finished") return;
      b.remove();
      S.variants += 1;
      const next = Object.assign({}, source, { id: source.id + "~" + S.variants, review: false });
      S.steps.splice(S.cur + 1, 0, next);
      if (S.inst) S.inst.el.classList.add("done");
      showStep(S.cur + 1);
    });
    card.append(b);
  }

  function announce() {
    // while the learner marks the written tasks, the summary counts along
    if (S.phase === "assessing" && S.exam && S.exam.paint) S.exam.paint(false);
    const p = primaryState();
    post(Object.assign({ type: "primary" }, p));
    // in an exam the bar shows how far it has come, also while the learner looks at an earlier task again
    const at = S.mode === "exam" && S.exam && S.phase !== "finished" ? Math.max(S.exam.front, S.cur) : S.cur;
    post({ type: "progress", index: Math.max(0, at), total: S.steps.length, answered: S.phase !== "answering" });
  }

  /** i: the step the context belongs to; in an exam every task on the page can still be changed. */
  function stepContext(i) {
    // a generated task puts its options in a new order in every run, otherwise the place alone would give the letter away
    const made = i != null && S.steps[i] && S.steps[i].gen;
    return {
      mode: S.mode, seed: made ? S.seed + "|" + S.run : S.seed, theme: S.theme,
      changed: () => {
        S.needsChange = false;
        if (S.mode === "exam" && S.exam && i != null && S.phase !== "assessing" && S.phase !== "finished") examTouched(i);
        else announce();
      },
      primaryFromPage: () => LW.primary(),
      asset: (p) => (/^vault:/i.test(p) ? LW.vaultBase + encodeURIComponent(p.slice(6)).replace(/%2F/g, "/") : /^[a-z]+:/i.test(p) ? p : S.base + p),
    };
  }

  // ------------------------------------------------------------------ short first, more on request
  // A step shows its quintessence; "more" holds the full explanation behind a button at the end of the card. A long
  // text step without "more" (not reworked yet) shows its first paragraphs and keeps the rest behind the button.

  function splitLong(text) {
    const md0 = String(text || "");
    if (md0.length <= 420) return null;
    const blocks = md0.split(/\n\s*\n/);
    const head = [];
    let len = 0, k = 0;
    for (; k < blocks.length; k++) {
      const b = blocks[k];
      if (head.length && len >= 160) break;
      head.push(b);
      len += b.length;
      // a table or a callout is shown whole and ends the short part
      if (/^\s*[|>]/.test(b) && len >= 60) { k++; break; }
    }
    const rest = blocks.slice(k).join("\n\n").trim();
    if (rest.length < 120) return null;
    // tables and materials are what a task works with: they stay visible
    if (/^\s*\|/m.test(rest) || /\*\*(Material|M\d)/.test(rest)) return null;
    return { head: head.join("\n\n"), rest };
  }
  LW.splitLong = splitLong;

  function moreBox(text) {
    const inner = el("div", { class: "lw-md", html: md(text) });
    const body = el("div", { class: "lw-more-body", "aria-hidden": "true" }, [el("div", null, [inner])]);
    const label = el("span", { text: "Erweiterte Erklärung" });
    const btn = el("button", { class: "lw-more-btn", type: "button", "aria-expanded": "false" }, [label]);
    const box = el("div", { class: "lw-more" }, [btn, body]);
    btn.addEventListener("click", () => {
      const open = !box.classList.contains("open");
      box.classList.toggle("open", open);
      btn.setAttribute("aria-expanded", open ? "true" : "false");
      body.setAttribute("aria-hidden", open ? "false" : "true");
      label.textContent = open ? "Weniger anzeigen" : "Erweiterte Erklärung";
    });
    return box;
  }

  // ------------------------------------------------------------------ parts of a lesson
  // A step may name its part ("teil": film | begriff | satz | beweis | typen | blatt). Where the part changes, the feed
  // gets a heading "Teil 3 von 6" on the page, outside the cards. lesson.teile adds a line per part:
  // { "satz": "Konvergente Folgen sind beschränkt" } or { "satz": { "titel": "…", "md": "…" } }.

  const TEILE = { film: "Film", begriff: "Begriff", satz: "Satz", beweis: "Beweis", typen: "Aufgabentypen", blatt: "Übungsblatt" };

  /** The part each step belongs to: a step without "teil" (a note added later, the summary) stays in the part before it. */
  function teilRuns() {
    let cur = null;
    return S.steps.map((s) => (cur = (s && s.teil) || cur));
  }

  function teilHead(i) {
    if (S.mode !== "lesson") return null;
    const parts = teilRuns();
    const teil = parts[i];
    if (!teil || (i > 0 && parts[i - 1] === teil)) return null;
    // parts are counted as runs of steps, so a part that comes back counts again
    let run = 0, runs = 0;
    parts.forEach((p, j) => {
      if (p && (j === 0 || parts[j - 1] !== p)) { runs += 1; if (j <= i) run = runs; }
    });
    const info = (S.lesson && S.lesson.teile && S.lesson.teile[teil]) || null;
    const title = (info && typeof info === "object" && info.titel) || TEILE[teil] || teil;
    const sub = typeof info === "string" ? info : info && info.md;
    const head = el("div", { class: "lw-teil", "data-teil": teil }, [
      el("div", { class: "lw-teil-kicker", text: "Teil " + run + " von " + runs }),
      el("h2", { class: "lw-teil-title", text: title }),
      sub ? el("div", { class: "lw-teil-sub lw-md", html: md(sub) }) : null,
    ]);
    head.style.scrollMarginTop = "calc(var(--inset-top) + 8px)";
    return head;
  }

  /** quiet: one of several steps shown at once (a jump in an exam); no scrolling, no message to the app. */
  function showStep(i, quiet) {
    if (S.inst && S.inst.leave) S.inst.leave();
    S.cur = i;
    if (S.exam) S.exam.front = Math.max(S.exam.front || 0, i);
    if (S.exam && S.exam.spec) examEnter(i);
    S.attempts = 0;
    S.needsChange = false;
    S.helped = false;
    S.hints = 0;
    S.entered = [];
    let step = S.steps[i];
    let inst;
    if (step.type === "gen") {
      try {
        const made = realizeFresh(step, S.seed + "|" + step.id + "|" + S.run);
        if (made) { step = made; S.steps[i] = made; }
      } catch (e) {
        post({ type: "error", message: "Schritt " + (i + 1) + " (" + step.gen + "): " + e.message });
      }
    }
    if (step.type === "text" && !step.more) {
      const cut = splitLong(step.md);
      if (cut) step = Object.assign({}, step, { md: cut.head, more: cut.rest });
    }
    const render = R[step.type];
    try {
      inst = render ? render(step, stepContext(i)) : null;
    } catch (e) {
      inst = null;
      post({ type: "error", message: "Schritt " + (i + 1) + ": " + e.message });
    }
    if (inst && inst.el && step.more) inst.el.append(moreBox(step.more));
    if (!inst) {
      const card = shell(Object.assign({}, step, { md: null }), stepContext());
      card.append(el("div", { class: "lw-unsupported", text: "Dieser Schrittyp (" + step.type + ") braucht eine neuere Lernwerk-Version. Du kannst ihn überspringen." }));
      inst = { el: card, question: false };
    }
    S.inst = inst;
    S.insts[i] = inst;
    if (S.exam && S.exam.spec) examDecorate(i, inst);
    S.phase = inst.question ? "answering" : "done";
    if (S.mode === "exam" && inst.question) {
      inst.el.classList.add("exam-open");
      examDress(i, inst);
    }
    const head = teilHead(i);
    if (head) S.root.append(head);
    S.root.append(inst.el);
    if (inst.shown) inst.shown();
    if (S.mode === "exam") examPaint();
    if (quiet) return;
    if (i > 0) {
      const target = head || inst.el;
      requestAnimationFrame(() => target.scrollIntoView({ behavior: reduceMotion() ? "auto" : "smooth", block: "start" }));
    }
    announce();
  }

  function record(result, index) {
    const i = index == null ? S.cur : index;
    const step = S.steps[i];
    const helped = index == null ? !!S.helped : false;
    S.results.push({
      stepId: step.id, lessonId: step.lessonId || (S.lesson && S.lesson.id && S.mode === "lesson" ? S.lesson.id : null), type: step.type,
      correct: !!result.correct, firstTry: !!result.correct && (result.attempts || S.attempts) === 1 && !result.revealed && !helped,
      attempts: result.attempts || S.attempts, revealed: !!result.revealed, self: !!result.self, helped,
      topicId: step.topicId || (S.practice && S.practice.topicId) || null,
      courseId: step.courseId || (S.practice && S.practice.courseId) || null,
      level: step.level || null, gen: step.gen || null, skipped: !!result.skipped,
    });
    if (result.max) Object.assign(S.results[S.results.length - 1], { points: result.points || 0, max: result.max, part: step.part || step.label || null });
    if (S.logMistakes && !result.correct && !result.self && step.gen) {
      try {
        const task = JSON.parse(JSON.stringify(step));
        delete task.alt;
        // the numbers entered (numeric tasks; "entered", since proof steps already use "given" for their premise), and a
        // video proof when the task can show which question they answer. A task asked again from the log brings its
        // old numbers along; they are replaced, and only finite numbers go in (the app keeps the task as JSON text).
        delete task.entered;
        const entered = (result.entered != null ? [result.entered] : index == null ? (S.entered || []).slice() : []).filter((x) => typeof x === "number" && isFinite(x));
        if (entered.length) task.entered = entered;
        let vp = null;
        try { vp = LW.videoProof && LW.videoProof.detect ? LW.videoProof.detect(task, entered) : null; } catch (e) { vp = null; }
        // without a number of the learner there is nothing to explain: no video proof then (a generator's own
        // videoProof without answer stays, an old one from an earlier logging goes)
        if (vp && entered.length) task.videoProof = vp;
        else { vp = null; if (task.videoProof && task.videoProof.answer !== undefined) delete task.videoProof; }
        S.results[S.results.length - 1].task = task;
        if (vp) S.results[S.results.length - 1].videoProof = vp;
      } catch (e) { /* a task that cannot be copied is not logged */ }
    }
  }

  function finish() {
    if (S.inst && S.inst.leave) S.inst.leave();
    const q = S.results.filter((r) => r.type !== "text");
    // an exam from a file scores by its points, everything else by the answers right at the first try
    const score = S.exam && S.exam.spec ? S.exam.share || 0 : q.length ? q.filter((r) => r.firstTry || (r.self && r.correct)).length / q.length : 1;
    S.phase = "finished";
    const endText = { review: "Wiederholung abgeschlossen.", practice: "Training abgeschlossen.", exam: "Klausur ausgewertet.", mix: "Tagesmix abgeschlossen.", puzzle: "Rätsel beendet.", videoproof: "Videobeweis abgeschlossen." }[S.mode] || "Lektion abgeschlossen.";
    S.root.append(el("div", { class: "lw-end", text: endText }));
    const msg = {
      type: "finished", lessonId: S.mode === "lesson" ? S.lesson && S.lesson.id : null, mode: S.mode, results: S.results, score,
      seconds: Math.round((Date.now() - S.startedAt) / 1000),
    };
    if (S.puzzle) msg.puzzle = puzzleInfo();
    if (S.practice) msg.practice = { topicId: S.practice.topicId || null, courseId: S.practice.courseId || null, level: S.practice.level };
    if (S.exam) {
      msg.exam = { title: S.exam.title, courseId: S.exam.courseId || null, chapterId: S.exam.chapterId || null, timeUp: !!S.exam.timeUp, minutes: S.exam.minutes, format: S.exam.format || null, level: S.exam.level || null };
      if (S.exam.spec) Object.assign(msg.exam, { examId: S.exam.examId, points: S.exam.points, maxPoints: S.exam.maxPoints, grade: S.exam.grade, passed: !!S.exam.passed, parts: S.exam.partScores || [] });
    }
    post(msg);
    if (S.mode === "exam") announce();
  }

  /** Called by the native primary button (and Enter in numeric fields). */
  LW.primary = function () {
    const inst = S.inst;
    if (!inst || S.phase === "finished") return;
    if (S.mode === "exam") {
      if (S.phase === "assessing") { finalizeExam(); return; }
      if (S.phase === "control") {
        if (examNextPart()) closePart(); else finishExam(false);
        return;
      }
      if (S.phase === "answering" && inst.question && (!examIsBack() || inst.selfCheck)) {
        if (!inst.canCheck()) return;
        S.exam.answered.add(S.cur);
      }
      examNext();
      return;
    }
    if (S.phase === "answering" && inst.question) {
      if (!inst.canCheck()) return;
      S.attempts += 1;
      const r = inst.check();
      if (r && typeof r.entered === "number" && isFinite(r.entered)) (S.entered || (S.entered = [])).push(r.entered);
      // a step that only opened more of itself (next section, the solution) has not been answered yet
      if (r && r.pending) { S.attempts -= 1; announce(); return; }
      if (r && r.invalid) { S.attempts -= 1; post({ type: "feedback", correct: false, invalid: true }); announce(); return; }
      post({ type: "feedback", correct: !!(r && r.correct), self: !!(r && r.self) });
      if (r && r.correct) {
        inst.el.classList.add("state-correct");
        if (inst.lock) inst.lock();
        record(r);
        S.phase = "done";
      } else if (r && r.self) {
        inst.el.classList.add("state-wrong");
        if (inst.lock) inst.lock();
        record(r);
        S.phase = "done";
      } else {
        inst.el.classList.add("state-wrong");
        S.needsChange = true;
        const maxAttempts = S.steps[S.cur].attempts || 2;
        if (S.attempts >= maxAttempts) {
          if (inst.reveal) inst.reveal();
          if (inst.lock) inst.lock();
          record({ correct: false, revealed: true });
          S.phase = "done";
          S.needsChange = false;
        }
      }
      if (S.phase === "done") variantButton(inst.el, S.steps[S.cur].genSource);
      if (S.phase === "done" && S.mode === "puzzle") puzzleSettled(inst, !!(r && r.correct));
      announce();
      return;
    }
    // continue
    inst.el.classList.add("done");
    if (S.cur >= S.steps.length - 1) { finish(); return; }
    showStep(S.cur + 1);
  };

  /** Reveals the solution of the current question without counting it as solved. */
  LW.giveUp = function () {
    const inst = S.inst;
    // in an exam the second button skips the task, which stays open, or leads from the control card to the first open one
    if (S.mode === "exam" && S.phase === "control") {
      const open = examOpen();
      if (open.length) examGoto(open[0]);
      return;
    }
    if (!inst || S.phase !== "answering" || !inst.question) return;
    if (S.mode === "exam") { examNext(); return; }
    // a step with its own help shows a part of the solution and stays open
    if (inst.help) { inst.help(); announce(); return; }
    if (inst.reveal) inst.reveal();
    if (inst.lock) inst.lock();
    S.attempts = Math.max(1, S.attempts);
    record({ correct: false, revealed: true });
    S.phase = "done";
    S.needsChange = false;
    variantButton(inst.el, S.steps[S.cur].genSource);
    if (S.mode === "puzzle") { S.puzzle.revealed = true; puzzleSettled(inst, false); }
    announce();
  };

  // ------------------------------------------------------------------ puzzles
  // puzzles/<tier>.json: { tier, puzzles: [{ id, title, tier, category, teaser, md, image, answer: { type: "numeric" |
  //   "choice" | "cloze", ...the fields of that step type }, hints: [md], solution: md, more: md }] }
  // No clock and no limit of tries. Hints halve the points, the solution shown first leaves none; the app keeps the
  // score. Every change (hint, solution, solve) is reported at once with { type: "puzzle" }, so closing early loses
  // nothing.

  function puzzleInfo() {
    const P = S.puzzle;
    return { id: P.id, solved: !!P.solved, hints: S.hints || 0, revealed: !!P.revealed, attempts: S.attempts || 0 };
  }

  function puzzlePost() {
    if (!S.puzzle) return;
    post(Object.assign({ type: "puzzle" }, puzzleInfo()));
  }

  /** Solved or given up: the full solution comes under the task, the app hears of it. */
  function puzzleSettled(inst, solved) {
    const P = S.puzzle;
    if (!P || P.settled) return;
    P.settled = true;
    P.solved = !!solved;
    if (P.solution) inst.el.append(el("div", { class: "lw-help" }, [
      el("div", { class: "lw-help-item way" }, [el("div", { class: "lw-help-label", text: solved ? "So geht es" : "Lösung" }), mdEl(P.solution)]),
    ]));
    if (P.more) inst.el.append(el("div", { class: "lw-help" }, [el("div", { class: "lw-help-item hint" }, [el("div", { class: "lw-help-label", text: "Weiterdenken" }), mdEl(P.more)])]));
    puzzlePost();
  }

  async function startPuzzle(X) {
    const file = await fetchJSON(X.url);
    const p = (file.puzzles || []).find((q) => q.id === X.id);
    if (!p) throw new Error("Rätsel nicht gefunden: " + X.id);
    const tier = clampTier(p.tier || file.tier || 1);
    S.puzzle = { id: p.id, solution: p.solution, more: p.more, solved: false, revealed: !!X.revealedBefore, settled: false };
    S.lesson = { id: "puzzle-" + p.id, title: p.title };
    const wrong = "Noch nicht. Lass dir Zeit, es läuft keine Uhr.";
    const ans = p.answer || {};
    S.steps = [Object.assign({}, ans, {
      id: p.id, md: p.md, image: p.image, alt: p.alt, label: "Rätsel", hints: p.hints || [], hintsOpen: X.hintsShown || 0,
      attempts: 1e9, way: null, explain: ans.explain || null, review: false, lessonId: null, level: null,
      wrong: ans.wrong || wrong,
    })];
    S.base = String(X.url).replace(/[^/]*$/, "");
    const pts = X.points || 0;
    const note = X.solvedBefore ? "Schon gelöst. Noch einmal lösen bringt keine neuen Punkte."
      : X.revealedBefore ? "Die Lösung hast du schon gesehen. Lösen zählt jetzt ohne Punkte."
      : (pts ? pts + " Punkte, mit Tipp die Hälfte. " : "") + "Keine Uhr, beliebig viele Versuche.";
    S.root.append(el("header", { class: "lw-head practice lv" + tier }, [
      el("div", { class: "lw-level-band", "aria-hidden": "true" }),
      el("div", { class: "lw-kicker", text: X.kicker || "Puzzle" }),
      el("div", { class: "lw-title", text: p.title }),
      el("div", { class: "lw-subtitle" }, [levelChip(tier), el("span", { text: " " + note })]),
    ]));
  }

  LW.setInsets = function (ins) {
    const r = document.documentElement.style;
    if (ins && ins.top != null) r.setProperty("--inset-top", ins.top + "px");
    if (ins && ins.bottom != null) r.setProperty("--inset-bottom", ins.bottom + "px");
  };

  LW.setTheme = function (theme) {
    S.theme = Object.assign({}, S.theme, theme);
    if (theme && theme.accent) {
      const r = document.documentElement.style;
      r.setProperty("--accent", theme.accent);
      r.setProperty("--accent-text-light", LW.accentText(theme.accent, "light"));
      r.setProperty("--accent-text-dark", LW.accentText(theme.accent, "dark"));
    }
    if (theme && theme.fontScale) document.documentElement.style.setProperty("--fs", String(theme.fontScale));
    if (theme && theme.reduceMotion != null) {
      userReduceMotion = !!theme.reduceMotion;
      document.documentElement.classList.toggle("lw-reduce-motion", userReduceMotion);
    }
    if (theme && theme.nativeKeys != null) document.documentElement.classList.toggle("lw-native-keys", !!theme.nativeKeys);
  };

  // ------------------------------------------------------------------ reading aloud
  // LW.speech() returns the current step as plain German text for the speech synthesizer of the app: formulas are
  // read in words, buttons and drawings are left out.

  function texToSpeech(tex) {
    let s = " " + String(tex) + " ";
    const once = (re, to) => { s = s.replace(re, to); };
    const loop = (re, to) => { let prev; do { prev = s; s = s.replace(re, to); } while (s !== prev); };
    once(/\\left|\\right|\\big|\\Big|\\bigg|\\displaystyle|\\textstyle|\\[,;!]|\\quad|\\qquad|\\limits/g, " ");
    loop(/\\(?:t|d)?frac\{([^{}]*)\}\{([^{}]*)\}/g, " ($1) durch ($2) ");
    loop(/\\sqrt\[([^\]]*)\]\{([^{}]*)\}/g, " $1te Wurzel aus ($2) ");
    loop(/\\sqrt\{([^{}]*)\}/g, " Wurzel aus ($1) ");
    loop(/\\(?:text|mathrm|operatorname|mathbf|mathit|mathsf|boldsymbol)\{([^{}]*)\}/g, " $1 ");
    loop(/\\(?:abs)\{([^{}]*)\}/g, " Betrag von ($1) ");
    loop(/\\(?:norm)\{([^{}]*)\}/g, " Norm von ($1) ");
    once(/\\mathbb\{R\}|\\R(?![a-z])/g, " R ");
    once(/\\mathbb\{N\}|\\N(?![a-z])/g, " N ");
    once(/\\mathbb\{Z\}|\\Z(?![a-z])/g, " Z ");
    once(/\\mathbb\{Q\}|\\Q(?![a-z])/g, " Q ");
    once(/\\mathbb\{C\}|\\C(?![a-z])/g, " C ");
    loop(/\^\{([^{}]*)\}/g, " hoch ($1) ");
    once(/\^(\w)/g, " hoch $1 ");
    loop(/_\{([^{}]*)\}/g, " $1 ");
    once(/_(\w)/g, " $1 ");
    const words = [
      [/\\sum/g, " Summe über "], [/\\prod/g, " Produkt über "], [/\\int/g, " Integral "], [/\\lim/g, " Grenzwert "], [/\\infty/g, " unendlich "],
      [/\\cdot|\\times/g, " mal "], [/\\leq?(?![a-z])/g, " kleiner gleich "], [/\\geq?(?![a-z])/g, " größer gleich "], [/\\neq?(?![a-z])/g, " ungleich "],
      [/\\approx/g, " ungefähr "], [/\\to(?![a-z])|\\rightarrow/g, " gegen "], [/\\Rightarrow|\\implies/g, " daraus folgt "],
      [/\\Leftrightarrow|\\iff/g, " genau dann, wenn "], [/\\in(?![a-z])/g, " in "], [/\\notin/g, " nicht in "], [/\\pm/g, " plus minus "],
      [/\\pi/g, " pi "], [/\\varepsilon|\\epsilon|\\eps(?![a-z])/g, " Epsilon "], [/\\delta/g, " Delta "], [/\\Delta/g, " Delta "],
      [/\\alpha/g, " Alpha "], [/\\beta/g, " Beta "], [/\\gamma/g, " Gamma "], [/\\lambda/g, " Lambda "], [/\\mu/g, " mü "],
      [/\\sigma/g, " Sigma "], [/\\theta/g, " Theta "], [/\\omega/g, " Omega "], [/\\phi|\\varphi/g, " Phi "], [/\\rho/g, " Rho "],
      [/\\forall/g, " für alle "], [/\\exists/g, " es gibt "], [/\\land|\\wedge/g, " und "], [/\\lor|\\vee/g, " oder "], [/\\lnot|\\neg/g, " nicht "],
      [/\\subseteq|\\subset/g, " Teilmenge von "], [/\\cup/g, " vereinigt "], [/\\cap/g, " geschnitten "], [/\\emptyset/g, " leere Menge "],
      [/\\dots|\\ldots|\\cdots/g, " und so weiter "], [/\\circ/g, " nach "], [/\\mapsto/g, " wird abgebildet auf "],
      [/\\sin/g, " Sinus "], [/\\cos/g, " Kosinus "], [/\\tan/g, " Tangens "], [/\\ln/g, " natürlicher Logarithmus "], [/\\log/g, " Logarithmus "],
      [/\\exp/g, " e hoch "], [/\{,\}/g, " Komma "], [/\\%/g, " Prozent "], [/\|([^|]+)\|/g, " Betrag von $1 "],
      [/=/g, " gleich "], [/</g, " kleiner als "], [/>/g, " größer als "], [/\+/g, " plus "], [/−|-/g, " minus "], [/\//g, " durch "],
      [/\\[a-zA-Z]+/g, " "], [/[{}&]/g, " "], [/\\\\/g, " "],
    ];
    for (const [re, to] of words) once(re, to);
    return s.replace(/\(\s*([^()\s]+)\s*\)/g, " $1 ").replace(/\s+/g, " ").trim();
  }
  LW.texToSpeech = texToSpeech;

  function speakable(node) {
    const c = node.cloneNode(true);
    c.querySelectorAll("svg, canvas, .lw-keyrow, .lw-hint-btn, .lw-variant, .lw-feedback:not(.show), .lw-anim-bar, .lw-step-label .dot, .lw-option:not(.show-why) .why, script, style, [aria-hidden='true']").forEach((x) => x.remove());
    c.querySelectorAll(".katex").forEach((k) => {
      const tex = k.getAttribute("data-tex");
      k.replaceWith(document.createTextNode(" " + (tex != null ? texToSpeech(tex) : k.textContent) + " "));
    });
    c.querySelectorAll(".lw-option .mark").forEach((m) => { if (m.textContent.trim()) m.textContent = "Antwort " + m.textContent.trim() + ": "; });
    c.querySelectorAll("p, li, div, h1, h2, h3, button").forEach((b) => b.append(document.createTextNode(". ")));
    return c.textContent.replace(/\s+/g, " ").replace(/\s+\./g, ".").replace(/([.?!:])(\s*\.)+/g, "$1").trim();
  }

  /** The current step as text to read aloud. */
  LW.speech = function () {
    if (!S.inst || !S.inst.el) return "";
    return speakable(S.inst.el);
  };

  /** The current step as Markdown for a vault note: its text with the formulas as TeX, a vault graphic as embed,
   *  options, lines or items as a list. The app's note panel puts it into the note ("Frage übernehmen"). */
  LW.questionMarkdown = function () {
    const step = S.steps[S.cur];
    if (!step) return "";
    const txt = (x) => (typeof x === "string" ? x : x && (x.md || x.text)) || "";
    const parts = [];
    if (step.md) parts.push(String(step.md).replace(/\{\{\d+\}\}/g, "___"));
    if (step.image && /^vault:/i.test(step.image)) parts.push("![[" + step.image.slice(6) + "]]");
    const list = step.type === "spot" ? (step.lines || []).map((l, k) => (k + 1) + ". " + txt(l))
      : (step.options || step.items || step.statements || []).map((o) => "- " + txt(o));
    if (list.length) parts.push(list.filter((l) => !/^(- |\d+\. )$/.test(l)).join("\n"));
    return parts.join("\n\n").trim();
  };

  // ------------------------------------------------------------------ formulas
  // courses/<course>/formeln.json: { id, course, title, groups: [{ title, formulas: [{ id, name, tex, vars: [[symbol, name, unit]],
  //   lessons: [lessonId], abi: "blatt" | "merken", solve: { symbol: tex }, wrong: [tex], note }] }] }
  // The app names every book in options.formulaUrls; the runtime loads them before a start. The formula panel
  // (mode "formulas"), the formula cards (generator formelkarte, review cards under the lesson id "formeln-<course>") and the
  // training generators formeln-<course> read them from LW.formulas.
  LW.formulas = LW.formulas || {};
  // graphics from the vault: the app serves them from its offline wiki copy, the test server from the vault folder
  LW.vaultBase = location.protocol === "lw:" ? "lw://app/vault/" : "/vault/";
  async function preloadFormulas(urls) {
    await Promise.all((urls || []).map(async (u) => {
      try {
        const res = await fetch(u, { cache: "no-store" });
        if (!res.ok) return;
        const doc = await res.json();
        if (doc && doc.course && doc.groups) LW.formulas[doc.course] = doc;
      } catch (e) { /* a course without formulas */ }
    }));
  }
  LW.preloadFormulas = preloadFormulas;
  /** All formulas of a course, each with its group title. */
  function formulaList(course) {
    const book = LW.formulas[course];
    return book ? book.groups.flatMap((g) => (g.formulas || []).map((f) => Object.assign({ group: g.title, course }, f))) : [];
  }
  LW.formulaList = formulaList;

  function normalizeSteps(lesson, lessonUrl) {
    // a formula book stands in for a lesson in the review: every formula is a card with fresh questions
    if (lesson && lesson.groups && lesson.course) {
      LW.formulas[lesson.course] = lesson;
      return formulaList(lesson.course).map((f) => ({ id: f.id, type: "gen", gen: "formelkarte", params: { course: lesson.course, id: f.id }, lessonId: "formeln-" + lesson.course, lessonTitle: lesson.title }));
    }
    return (lesson.steps || []).map((s, i) => Object.assign({ id: "s" + (i + 1), lessonId: lesson.id, lessonTitle: lesson.title }, s));
  }

  /** The formula panel: every formula of the given courses, searchable, those of the current lesson first. */
  function formulaPanel(F) {
    const courses = (F.courses || []).filter((c) => LW.formulas[c]);
    const all = courses.flatMap(formulaList);
    const here = new Set(F.lessonId ? all.filter((f) => (f.lessons || []).includes(F.lessonId)).map((f) => f.id) : []);
    S.root.classList.add("lw-formulas");
    S.root.append(el("header", { class: "lw-head" }, [
      el("div", { class: "lw-kicker", text: F.kicker || "Formeln" }),
      el("div", { class: "lw-title", text: F.title || (courses.length === 1 ? LW.formulas[courses[0]].title : "Formelsammlung") }),
      el("div", { class: "lw-subtitle", text: all.length + (all.length === 1 ? " Formel" : " Formeln") + (here.size ? ", " + here.size + " davon in dieser Lektion" : "") }),
    ]));
    if (!all.length) {
      S.root.append(el("div", { class: "lw-step" }, [el("div", { class: "lw-md", html: md("Für diesen Kurs gibt es noch keine Formelsammlung.") })]));
      return;
    }
    const search = el("input", { class: "lw-input lw-formula-search", type: "search", placeholder: "Formel suchen", "aria-label": "Formel suchen", autocomplete: "off" });
    let filter = here.size ? "lektion" : "alle";
    const chips = el("div", { class: "w-btns lw-formula-filter" });
    const opts = [["alle", "Alle"], ["lektion", "Diese Lektion"], ["blatt", "Formelsammlung"], ["merken", "Auswendig"]].filter(([k]) => k !== "lektion" || here.size);
    const chipEls = opts.map(([k, label]) => {
      const b = el("button", { class: "w-btn" + (k === filter ? " on" : ""), type: "button", text: label });
      b.addEventListener("click", () => { filter = k; chipEls.forEach((x, i) => x.classList.toggle("on", opts[i][0] === k)); paint(); });
      chips.append(b);
      return b;
    });
    const list = el("div", { class: "lw-formula-list" });
    S.root.append(el("div", { class: "lw-formula-tools" }, [search, chips]), list);
    const fold = (s) => String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
    function card(f) {
      const vars = (f.vars || []).map(([s, n, u]) => el("span", { class: "lw-formula-var", html: math(s) + " " + esc(n) + (u ? " <span class=\"unit\">in " + esc(u) + "</span>" : "") }));
      const badges = [];
      if (here.has(f.id)) badges.push(el("span", { class: "lw-badge lesson", text: "diese Lektion" }));
      if (f.abi === "blatt") badges.push(el("span", { class: "lw-badge", text: "Formelsammlung" }));
      if (f.abi === "merken") badges.push(el("span", { class: "lw-badge merken", text: "auswendig" }));
      return el("article", { class: "lw-formula" + (here.has(f.id) ? " here" : "") }, [
        el("div", { class: "lw-formula-name" }, [el("span", { text: f.name })].concat(badges)),
        el("div", { class: "lw-formula-tex", html: math(f.tex, true) }),
        vars.length ? el("div", { class: "lw-formula-vars" }, vars) : null,
        f.note ? el("div", { class: "lw-formula-note lw-md", html: md(f.note) }) : null,
      ]);
    }
    function paint() {
      const q = fold(search.value.trim());
      list.innerHTML = "";
      let shown = 0;
      const groups = new Map();
      for (const f of all) {
        if (filter === "lektion" && !here.has(f.id)) continue;
        if ((filter === "blatt" || filter === "merken") && f.abi !== filter) continue;
        if (q && !fold(f.name + " " + f.group + " " + (f.vars || []).map((v) => v[1]).join(" ")).includes(q)) continue;
        const key = (courses.length > 1 ? LW.formulas[f.course].title + " · " : "") + f.group;
        if (!groups.has(key)) groups.set(key, []);
        groups.get(key).push(f);
        shown++;
      }
      groups.forEach((fs, title) => {
        list.append(el("h3", { class: "lw-formula-group", text: title }));
        fs.forEach((f) => list.append(card(f)));
      });
      if (!shown) list.append(el("div", { class: "lw-formula-empty", text: "Keine Formel passt." }));
    }
    search.addEventListener("input", paint);
    paint();
  }

  async function fetchJSON(url) {
    const res = await fetch(url, { cache: "no-store" });
    if (!res.ok) throw new Error("Lektion nicht gefunden: " + url);
    return res.json();
  }

  /** The step a review card names ({lessonUrl, stepId}), with the title of its lesson as "from". A question that
   *  moved when its lesson was split ("moved": { stepId: newLessonId } in the lesson it left) is fetched from its new
   *  lesson but keeps the lesson id of the card, so the answer is filed on that card until the app moves it. */
  async function reviewStep(item, cache) {
    const load = async (url) => {
      if (!cache.has(url)) cache.set(url, await fetchJSON(url));
      return cache.get(url);
    };
    const lesson = await load(item.lessonUrl);
    const st = normalizeSteps(lesson).find((s) => s.id === item.stepId);
    if (st) return Object.assign({}, st, { from: lesson.title });
    const to = lesson && lesson.moved && lesson.moved[item.stepId];
    if (!to || !/^[a-z0-9-]+$/.test(to)) return null;
    let other = null;
    try { other = await load(String(item.lessonUrl).replace(/[^/]+\.json(\?.*)?$/, to + ".json")); } catch (e) { return null; }
    const moved = normalizeSteps(other).find((s) => s.id === item.stepId);
    return moved ? Object.assign({}, moved, { lessonId: lesson.id, from: other.title }) : null;
  }

  /**
   * options: { lesson | lessonUrl, mode: "lesson" | "review" | "practice" | "exam" | "mix" | "puzzle", items: [{lessonUrl, stepId}],
   *            puzzle: {url, id, kicker, points, hintsShown, revealedBefore, solvedBefore},
   *            practice: {title, kicker, topicId, courseId, gens: [name | {gen, params}], level, count},
   *            exam: {title, kicker, courseId, chapterId, minutes, count, gens: [{gen, level, topicId, topicTitle, courseId}],
   *                   level (all tasks on this one, kept with the result), profile: "test" (levels rise from 2 to 4 as in the test)}
   *                  or {url | spec, examId, title, kicker, courseId, format} for an exam from a file,
   *            mix: {title, items: [{lessonUrl, stepId}], gens: [{gen, level, topicId, topicTitle, courseId}]},
   *            videoProof: {dist, n, p, ask, k | a, b, answer, note} with mode "videoproof" (from task.videoProof of a
   *                  mistake-log entry; docs/council/videobeweis-vertrag.md),
   *            theme: {accent, fontScale, reduceMotion, nativeKeys}, insets: {top, bottom}, resumeAt, seed, vaultLinks }
   * seed varies the generated tasks; without it every start brings new numbers.
   */
  LW.start = async function (options) {
    const o = options || {};
    if (S.inst && S.inst.leave) S.inst.leave();
    S.mode = o.mode || "lesson";
    S.results = [];
    S.startedAt = Date.now();
    S.theme = {};
    S.run = o.seed != null ? o.seed : Date.now() % 1000003;
    S.practice = null;
    S.variants = 0;
    S.seen = new Set();
    S.kinds = new Set();
    S.inst = null;
    S.insts = [];
    S.helped = false;
    if (S.exam && S.exam.timer) clearInterval(S.exam.timer);
    S.exam = null;
    S.puzzle = null;
    S.hints = 0;
    S.logMistakes = !!o.logMistakes;
    // vaultLinks: the shell opens a vault note on {type: "vault", path}; widgets then offer a button for it
    LW.vaultLinks = !!o.vaultLinks;
    // gangs: the guided proofs as the shell keeps them (shell 2 and later)
    LW.adoptGangs(o.gangs);
    LW.setTheme(o.theme || {});
    LW.setInsets(o.insets || {});
    document.body.innerHTML = "";
    S.root = el("main", { class: "lw-lesson" });
    document.body.append(S.root);
    watchMath(S.root);
    await preloadFormulas(o.formulaUrls);
    if (S.mode === "formulas") {
      S.steps = [];
      formulaPanel(o.formulas || {});
      post({ type: "ready", steps: 0 });
      return;
    }
    try {
      if (S.mode === "practice") {
        const P = o.practice || {};
        const level = clampLevel(P.level);
        const gens = (P.gens || []).map((g) => (typeof g === "string" ? { gen: g } : g)).filter((g) => g && LW.generators[g.gen]);
        if (!gens.length) throw new Error("Für dieses Thema gibt es in dieser Version noch keine Aufgaben.");
        const count = Math.max(1, P.count || 6);
        // each generator about equally often, in a shuffled order
        const order = [];
        while (order.length < count) order.push(...shuffled(gens.map((g, k) => k), "order" + S.run + order.length));
        S.practice = { topicId: P.topicId, courseId: P.courseId, level };
        S.lesson = { id: "practice", title: P.title || "Training" };
        // alt: when a generator runs out of new tasks on this level, the round switches to another of the topic
        S.steps = order.slice(0, count).map((k, i) => ({ id: "p" + (i + 1), type: "gen", gen: gens[k].gen, params: gens[k].params, level, lessonId: null, review: false, alt: gens }));
        S.base = "";
        const head = el("header", { class: "lw-head practice lv" + level }, [
          el("div", { class: "lw-level-band", "aria-hidden": "true" }),
          el("div", { class: "lw-kicker", text: P.kicker || "Training" }),
          el("div", { class: "lw-title", text: P.title || "Training" }),
          el("div", { class: "lw-subtitle" }, [levelChip(level), el("span", { text: " " + count + " Aufgaben, jedes Mal neu gemischt" })]),
        ]);
        S.root.append(head);
      } else if (S.mode === "puzzle") {
        // puzzle: { url, id, kicker, points, hintsShown, revealedBefore, solvedBefore }
        await startPuzzle(o.puzzle || {});
      } else if (S.mode === "exam" && o.exam && (o.exam.url || o.exam.spec)) {
        // exam from a file: { url | spec, examId, title, kicker, courseId, format, minutes }
        await startSpecExam(o.exam);
      } else if (S.mode === "exam") {
        // exam: { title, kicker, courseId, chapterId, minutes, count, gens: [{gen, level, topicId, topicTitle, courseId}] }
        const X = o.exam || {};
        const gens = (X.gens || []).filter((g) => g && LW.generators[g.gen]);
        if (!gens.length) throw new Error("Für dieses Kapitel gibt es noch keine Klausuraufgaben. Schließe zuerst eine Lektion mit Training ab.");
        const count = Math.max(1, X.count || 10);
        const order = [];
        while (order.length < count) order.push(...shuffled(gens.map((g, k) => k), "exam" + S.run + order.length));
        const topics = {};
        gens.forEach((g) => { if (g.topicId) topics[g.topicId] = g.topicTitle || g.topicId; });
        S.steps = order.slice(0, count).map((k, i) => {
          const g = gens[k];
          // other generators of the same topic may stand in, so the topic stays the same
          const alt = gens.filter((x) => x.topicId === g.topicId).map((x) => ({ gen: x.gen, params: x.params }));
          return { id: "e" + (i + 1), type: "gen", gen: g.gen, params: g.params, level: X.profile === "test" ? rampLevel(i, count) : clampLevel(g.level || 2), topicId: g.topicId, courseId: g.courseId || X.courseId, lessonId: null, review: false, alt };
        });
        const minutes = Math.max(1, X.minutes || Math.ceil(count * 1.5));
        S.exam = { title: X.title || "Klausur", courseId: X.courseId, chapterId: X.chapterId, minutes, topics, answered: new Set(), flags: new Set(), front: 0, checked: false,
          deadline: Date.now() + minutes * 60000, timer: null, timeUp: false, over: false, format: X.format || null, level: X.level || null };
        S.lesson = { id: "exam", title: S.exam.title };
        S.base = "";
        S.root.classList.add("lw-exam-running");
        S.root.append(el("header", { class: "lw-head exam" }, [
          el("div", { class: "lw-kicker", text: X.kicker || "Klausur" }),
          el("div", { class: "lw-title", text: S.exam.title }),
          el("div", { class: "lw-subtitle", text: X.format === "tmua"
            ? count + " questions, " + minutes + " minutes, no calculator. Wie im Test: eine Antwort von A bis H, bis zur Abgabe änderbar, Lösungen erst am Ende."
            : X.format === "tara"
              ? count + " questions, " + minutes + " minutes, no calculator. Wie im Test: eine Antwort von A bis E, bis zur Abgabe änderbar, Lösungen erst am Ende."
              : count + " Aufgaben, " + minutes + " Minuten. Rückmeldung und Lösungen gibt es erst am Ende, bis dahin lässt sich jede Antwort ändern." }),
        ]));
        const clock = examBar(minutes);
        if (X.format === "tmua" || X.format === "tara") S.root.classList.add("lw-paper");
        const E = S.exam;
        E.timer = setInterval(() => {
          const left = (E.deadline - Date.now()) / 1000;
          clock.textContent = fmtClock(left);
          clock.classList.toggle("low", left <= 60);
          if (left <= 0) finishExam(true);
        }, 1000);
      } else if (S.mode === "mix") {
        // mix: { title, items: [{lessonUrl, stepId}], gens: [{gen, level, topicId, courseId}] }
        const X = o.mix || {};
        const cache = new Map();
        const review = [];
        for (const item of X.items || []) {
          try {
            const st = await reviewStep(item, cache);
            if (st) review.push(st);
          } catch (e) { /* a lesson that vanished from the content is skipped */ }
        }
        const fresh = (X.gens || []).filter((g) => g && LW.generators[g.gen]).map((g, i) => ({
          id: "m" + (i + 1), type: "gen", gen: g.gen, params: g.params, level: clampLevel(g.level || 1),
          topicId: g.topicId, courseId: g.courseId, lessonId: null, review: false, from: g.topicTitle, alt: [],
        }));
        // alternate: one repetition, one new task
        const steps = [];
        for (let i = 0; i < Math.max(review.length, fresh.length); i++) {
          if (review[i]) steps.push(review[i]);
          if (fresh[i]) steps.push(fresh[i]);
        }
        S.lesson = { id: "mix", title: "Tagesmix" };
        S.steps = steps;
        S.base = "";
        S.root.append(el("header", { class: "lw-head" }, [
          el("div", { class: "lw-kicker", text: "Tagesmix" }),
          el("div", { class: "lw-title", text: X.title || "Heute gemischt" }),
          el("div", { class: "lw-subtitle", text: review.length + (review.length === 1 ? " Wiederholung, " : " Wiederholungen, ") + fresh.length + (fresh.length === 1 ? " neue Aufgabe" : " neue Aufgaben") + (X.scoped ? " aus abgeschlossenen Lektionen" : " aus deinen Fächern") }),
        ]));
      } else if (S.mode === "review") {
        const cache = new Map();
        const steps = [];
        for (const item of o.items || []) {
          // a task from the mistake log comes complete; it is asked exactly as it was
          if (item.step) { steps.push(Object.assign({}, item.step, { id: item.stepId || item.step.id, lessonId: null, review: true, from: item.from || "Fehlerprotokoll", gen: null })); continue; }
          const st = await reviewStep(item, cache);
          if (st) steps.push(st);
        }
        S.lesson = { id: "review", title: "Wiederholung" };
        S.steps = steps;
        S.base = "";
        S.root.append(el("header", { class: "lw-head" }, [
          el("div", { class: "lw-kicker", text: "Wiederholung" }),
          el("div", { class: "lw-title", text: o.title || "Heute fällig" }),
          el("div", { class: "lw-subtitle", text: steps.length + (steps.length === 1 ? " Aufgabe" : " Aufgaben") }),
        ]));
      } else if (S.mode === "videoproof") {
        // videoProof: the parameters a mistake-log entry carries (task.videoProof, widgets/videobeweis.js)
        if (!LW.videoProof || !LW.videoProof.lesson) throw new Error("Der Videobeweis braucht eine neuere Lernwerk-Version.");
        // or task: the stored task itself (object or JSON text), for entries logged before the runtime knew video proofs
        const vp = o.videoProof || (o.task ? LW.videoProof.detect(o.task) : null);
        if (!vp) throw new Error("Für diesen Eintrag gibt es keinen Videobeweis.");
        const lesson = LW.videoProof.lesson(vp);
        S.lesson = lesson;
        // no lesson progress and no review cards: the results only report how the proof went
        S.steps = normalizeSteps(lesson).map((s) => Object.assign(s, { lessonId: null, review: false }));
        S.base = "";
        S.root.append(el("header", { class: "lw-head" }, [
          el("div", { class: "lw-kicker", text: o.kicker || lesson.kicker || "Videobeweis" }),
          el("div", { class: "lw-title", text: lesson.title }),
          lesson.subtitle ? el("div", { class: "lw-subtitle", text: lesson.subtitle }) : null,
        ]));
      } else {
        const lesson = o.lesson || (await fetchJSON(o.lessonUrl));
        S.lesson = lesson;
        S.steps = normalizeSteps(lesson);
        S.base = o.lessonUrl ? o.lessonUrl.replace(/[^/]*$/, "") : "";
        S.root.append(el("header", { class: "lw-head" }, [
          el("div", { class: "lw-kicker", text: o.kicker || lesson.kicker || "" }),
          el("div", { class: "lw-title", text: lesson.title }),
          lesson.subtitle ? el("div", { class: "lw-subtitle", text: lesson.subtitle }) : null,
        ]));
      }
      S.seed = (S.lesson && S.lesson.id) || "lw";
      if (!S.steps.length) throw new Error("Keine Schritte gefunden.");
      const resume = Math.max(0, Math.min(o.resumeAt || 0, S.steps.length - 1));
      // Steps before the resume point are shown as already read, so the context is there.
      for (let i = 0; i < resume; i++) {
        showStep(i);
        if (S.inst.question && S.inst.reveal) { S.inst.reveal(); if (S.inst.lock) S.inst.lock(); }
        S.inst.el.classList.add("done");
      }
      showStep(resume);
      post({ type: "ready", steps: S.steps.length });
    } catch (e) {
      S.root.append(el("div", { class: "lw-step" }, [el("div", { class: "lw-error", text: String(e.message || e) })]));
      post({ type: "error", message: String(e.message || e) });
    }
  };

  LW.state = () => ({ cur: S.cur, phase: S.phase, total: S.steps.length, results: S.results.slice() });

  /** Scrolls the current step back into view (the app calls it when the scratch pad takes part of the screen). */
  LW.revealCurrent = function () {
    if (S.inst && S.inst.el) S.inst.el.scrollIntoView({ behavior: reduceMotion() ? "auto" : "smooth", block: "start" });
    return 0;
  };

  /** Collects question steps that are worth repeating later (used by the shell for spaced repetition). */
  const QUESTION_TYPES = ["choice", "multi", "truefalse", "numeric", "cloze", "order", "match", "sort", "reveal", "gen", "spot", "proof", "estimate", "timeline", "quadrant", "rubric", "essay", "gang"];
  LW.questionTypes = QUESTION_TYPES;
  LW.reviewable = function (lesson) {
    return normalizeSteps(lesson).filter((s) => s.review !== false && QUESTION_TYPES.includes(s.type) || (s.type === "widget" && s.goal && s.review === true)).map((s) => s.id);
  };

  // features: modes and messages beyond api 1 that this runtime understands
  post({ type: "loaded", version: LW.version, api: LW.api, features: ["videoproof", "vaultLinks", "gang", "teile", "examEdit", "meister"] });
})();
