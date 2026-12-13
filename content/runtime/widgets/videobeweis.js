/* Videobeweis: eine falsche Antwort wird auf die Nachbarfrage zurückgeführt, die sie wirklich beantwortet.
 *
 *   videobeweis   Binomialverteilung X ~ B(n; p). Gefragt war ein Ereignis (ask), die eingegebene Zahl (answer) wird
 *                 gegen die typischen Nachbarfragen gehalten (Fallen-Operatoren: Grenze ±1, Komplement, Einzelwert statt
 *                 Summe, Summe statt Einzelwert, beide Grenzen, Abzug vergessen). Passt eine, zeigt das Labor beide Ereignisse
 *                 übereinander: durchgezogene Grenze „richtig“, gestrichelte Grenze „du“, die strittigen Balken
 *                 schraffiert, dazu Ablesezeilen. Kamerawechsel Graph | Tabelle | Simulation.
 *     params: dist "binom", n, p, ask "lt" | "le" | "gt" | "ge" | "eq" | "between", k (bzw. a, b), answer (Zahl oder Text),
 *             note {path, title} (Vault-Notiz), transfer (true: gleiche Falle mit neuen oder vorgegebenen Zahlen,
 *             dann wählt der Lernende den richtigen Ausdruck), trap (Operator-id für transfer), seed (Simulation)
 *     Prüfbarer Schritt (goal: {} genügt): mit passender Nachbarfrage benennt der Lernende die Ursache; ohne (oder bei
 *     transfer) wählt er den Ausdruck, der die gefragte Wahrscheinlichkeit ergibt. check() ist ohne Nebenwirkung.
 *
 * LW.videoProof stellt die Analyse auch der Runtime zur Verfügung (lw.js): detect(task, answers) erkennt einen
 * Fehlerprotokoll-Eintrag mit Binomialverteilung, lesson(vp) baut die Lektion für LW.start({mode: "videoproof"}).
 * Vertrag: docs/council/videobeweis-vertrag.md.
 */
(function () {
  "use strict";
  const LW = window.LW;
  const K = LW.kit;

  // ---------------------------------------------------------------- style (lives in the widget, not in lw.css)

  const HATCH = "repeating-linear-gradient(135deg, color-mix(in srgb, var(--accent) 34%, transparent) 0 2px, transparent 2px 6px)";
  const CSS =
    // secondary text: the label colour at 64 %, at least 4.5:1 also on the grey panels (label-2 reaches about 3.4:1 there)
    ".lw-vb{container-type:inline-size;--vb-2:color-mix(in srgb, var(--label) 64%, transparent)}" +
    ".lw-widget.lw-vb svg{touch-action:pan-y}" +
    ".lw-vb .vb-grid{display:grid;gap:12px;grid-template-columns:minmax(0,1fr)}" +
    "@container (min-width: 600px){.lw-vb .vb-grid{grid-template-columns:minmax(190px,0.75fr) minmax(0,2fr)}}" +
    ".lw-vb .vb-panel{background:var(--fill);border-radius:16px;padding:12px 14px;min-width:0}" +
    ".lw-vb .vb-side{display:flex;flex-direction:column;gap:12px;min-width:0}" +
    "@container (min-width: 420px) and (max-width: 599px){.lw-vb .vb-side{display:grid;grid-template-columns:1fr 1fr;align-items:start}.lw-vb .vb-side .vb-chip{grid-column:1 / -1}}" +
    ".lw-vb .vb-cap{font-size:0.72em;font-weight:650;letter-spacing:0.04em;text-transform:uppercase;color:var(--vb-2);display:flex;align-items:center;gap:6px;flex-wrap:wrap}" +
    ".lw-vb .vb-tag{text-transform:none;letter-spacing:0;border:1.5px dashed var(--label-2);border-radius:6px;padding:0 6px;color:var(--label);font-weight:650}" +
    ".lw-vb .vb-big{font-size:1.55em;font-weight:700;line-height:1.25;margin:4px 0 2px;font-variant-numeric:tabular-nums;overflow-wrap:anywhere}" +
    ".lw-vb .vb-big.long{font-size:1.28em}" +
    ".lw-vb .vb-rel{display:inline-block;border:2px solid var(--accent-text, var(--accent));border-radius:999px;padding:0 0.16em;margin:0 0.06em;line-height:1.08}" +
    ".lw-vb .vb-sub{color:var(--vb-2);font-size:0.86em;font-variant-numeric:tabular-nums}" +
    ".lw-vb .vb-sub b{color:var(--label);font-weight:650}" +
    ".lw-vb .vb-nw{white-space:nowrap}" +
    ".lw-vb .vb-halo{paint-order:stroke;stroke:var(--card-solid);stroke-width:4px;stroke-linejoin:round}" +
    ".lw-vb .vb-chip{display:inline-flex;align-items:center;gap:8px;align-self:flex-start;justify-self:start;border-radius:999px;padding:6px 12px;background:var(--accent-soft);color:var(--accent-text);font-weight:650;font-size:0.86em}" +
    ".lw-vb .vb-chip .op{white-space:nowrap;font-variant-numeric:tabular-nums;border:1.5px solid currentColor;border-radius:999px;padding:0 6px;font-size:0.9em}" +
    ".lw-vb .vb-head{display:flex;flex-wrap:wrap;align-items:baseline;gap:2px 10px}" +
    ".lw-vb .vb-title{font-weight:700}" +
    ".lw-vb .vb-model{color:var(--vb-2);font-size:0.86em;font-variant-numeric:tabular-nums}" +
    ".lw-vb .vb-seg{display:flex;gap:2px;padding:2px;border-radius:12px;background:var(--fill);margin:10px 0 6px;overflow-x:auto;scrollbar-width:none}" +
    ".lw-vb .vb-seg::-webkit-scrollbar{display:none}" +
    ".lw-vb .vb-seg button{flex:1 1 0;min-width:max-content;white-space:nowrap;min-height:44px;border:0;border-radius:10px;background:transparent;color:var(--label);font:inherit;font-size:0.9em;font-weight:600;cursor:pointer;padding:0 10px;transition:background-color .2s ease,box-shadow .2s ease}" +
    ".lw-vb .vb-seg button[aria-selected=true]{background:var(--card-solid);font-weight:700;box-shadow:0 1px 3px rgba(0,0,0,.14),0 0 0 .5px rgba(0,0,0,.05)}" +
    "@media (prefers-color-scheme: dark){.lw-vb .vb-seg button[aria-selected=true]{background:#636366;box-shadow:0 1px 3px rgba(0,0,0,.35)}}" +
    ":root[data-theme=dark] .lw-vb .vb-seg button[aria-selected=true]{background:#636366}" +
    ":root[data-theme=light] .lw-vb .vb-seg button[aria-selected=true]{background:#ffffff}" +
    ".lw-vb .vb-cam{min-height:120px}" +
    ".lw-vb .vb-t{fill:var(--vb-2);font-size:calc(12px * var(--fs));font-family:-apple-system,system-ui,sans-serif;font-variant-numeric:tabular-nums}" +
    ".lw-vb .vb-ts{fill:var(--label);font-size:calc(12.5px * var(--fs));font-weight:650;font-family:-apple-system,system-ui,sans-serif;font-variant-numeric:tabular-nums}" +
    ".lw-vb .vb-read{display:grid;grid-template-columns:auto auto minmax(0,1fr);gap:6px 12px;align-items:baseline;margin-top:10px;font-size:0.9em;font-variant-numeric:tabular-nums}" +
    ".lw-vb .vb-read .l{display:flex;align-items:center;gap:8px;white-space:nowrap}" +
    ".lw-vb .vb-read .v{font-weight:700;text-align:right}" +
    ".lw-vb .vb-read .t{color:var(--vb-2)}" +
    "@container (max-width: 380px){.lw-vb .vb-read{grid-template-columns:auto minmax(0,1fr)}.lw-vb .vb-read .v{text-align:left}.lw-vb .vb-read .t{grid-column:1 / -1;margin:-4px 0 4px 26px}}" +
    ".lw-vb .vb-sw{flex:none;display:inline-block;width:18px;height:13px;border-radius:3px;box-sizing:border-box}" +
    ".lw-vb .vb-sw.du{border:1.6px dashed var(--label)}" +
    ".lw-vb .vb-sw.ok{background:var(--accent)}" +
    ".lw-vb .vb-sw.diff{background:" + HATCH + ";border:1.6px solid var(--accent)}" +
    ".lw-vb table.vb-table{width:100%;border-collapse:collapse;font-variant-numeric:tabular-nums;font-size:0.9em}" +
    ".lw-vb .vb-table th{font-size:0.8em;color:var(--vb-2);text-align:right;font-weight:600;padding:6px 6px;border-bottom:0.5px solid var(--separator);white-space:nowrap}" +
    ".lw-vb .vb-table td{text-align:right;padding:6px 6px;border-bottom:0.5px solid var(--separator);white-space:nowrap}" +
    ".lw-vb .vb-table th:first-child,.lw-vb .vb-table td:first-child{text-align:left}" +
    ".lw-vb .vb-table tbody th{font-size:1em;font-weight:650;color:var(--label)}" +
    ".lw-vb .vb-table tr.in td,.lw-vb .vb-table tr.in th{background:var(--accent-soft)}" +
    ".lw-vb .vb-table tr.diff td,.lw-vb .vb-table tr.diff th{background:" + HATCH + ";font-weight:700}" +
    ".lw-vb .vb-table td.read{text-decoration:underline 2px;text-underline-offset:3px;font-weight:700}" +
    ".lw-vb .vb-table td.mk{text-align:center;color:var(--label)}" +
    ".lw-vb .vb-scroll{max-height:min(440px, 62vh);overflow:auto;-webkit-overflow-scrolling:touch;border-radius:10px}" +
    ".lw-vb .vb-small{color:var(--vb-2);font-size:0.82em;margin-top:8px}" +
    ".lw-vb .vb-btn{appearance:none;display:inline-flex;align-items:center;justify-content:center;gap:8px;min-height:44px;min-width:44px;padding:10px 16px;border-radius:999px;border:0;background:var(--fill);color:var(--label);font:inherit;font-size:0.92em;font-weight:650;cursor:pointer}" +
    ".lw-vb .vb-btn:disabled{opacity:.45;cursor:default}" +
    ".lw-vb .vb-btn svg{width:17px;height:17px;flex:none}" +
    ".lw-vb .vb-actions{display:flex;flex-wrap:wrap;gap:10px;margin-top:12px}" +
    ".lw-vb .vb-q{margin-top:16px}" +
    ".lw-vb .vb-q .p{font-weight:650}" +
    ".lw-vb .vb-opt{appearance:none;display:flex;gap:12px;align-items:flex-start;width:100%;text-align:left;min-height:44px;padding:11px 14px;margin-top:8px;border-radius:14px;border:1.5px solid var(--separator);background:var(--card-solid);color:var(--label);font:inherit;font-size:0.95em;line-height:1.35;cursor:pointer}" +
    ".lw-vb .vb-opt .dot{flex:none;position:relative;width:20px;height:20px;margin-top:1px;border-radius:50%;border:2px solid var(--vb-2);box-sizing:border-box}" +
    ".lw-vb .vb-opt[aria-checked=true]{border:2px solid var(--accent-text, var(--accent));padding:10.5px 13.5px}" +
    ".lw-vb .vb-opt[aria-checked=true] .dot{border-color:var(--accent-text, var(--accent))}" +
    ".lw-vb .vb-opt[aria-checked=true] .dot::after{content:'';position:absolute;inset:3px;border-radius:50%;background:var(--accent-text, var(--accent))}" +
    ".lw-vb .vb-opt .txt{flex:1;min-width:0;font-variant-numeric:tabular-nums}" +
    ".lw-vb .vb-opt .res{display:block;margin-top:4px;font-size:0.85em;font-weight:650}" +
    ".lw-vb .vb-opt .res.ok{color:var(--green-text)}" +
    ".lw-vb .vb-opt .res.no{color:var(--vb-2)}" +
    ".lw-vb .vb-opt:disabled{cursor:default}" +
    ".lw-vb .vb-why{margin-top:12px}" +
    ".lw-vb .vb-why label{display:block;font-size:0.86em;color:var(--vb-2);margin-bottom:6px}" +
    ".lw-vb .vb-why textarea{display:block;width:100%;box-sizing:border-box;min-height:48px;font:inherit;font-size:0.95em;line-height:1.35;border-radius:12px;border:1px solid var(--separator);background:var(--card-solid);color:var(--label);padding:11px 12px;resize:vertical;-webkit-user-select:text;user-select:text}" +
    ".lw-vb .vb-note{display:flex;gap:6px 12px;align-items:center;flex-wrap:wrap;margin-top:12px;padding:10px 14px;border-radius:14px;background:var(--fill);font-size:0.9em}" +
    ".lw-vb .vb-note .nt{flex:1 1 200px;min-width:0}" +
    ".lw-vb .vb-note .path{display:block;color:var(--vb-2);font-size:0.88em;overflow-wrap:anywhere}" +
    ".lw-vb .vb-rule{margin-top:12px;padding:10px 14px;border-radius:14px;border:1.5px solid var(--separator);font-size:0.92em}" +
    ".lw-vb .vb-rule b{color:var(--accent-text)}" +
    ".lw-vb [hidden]{display:none !important}" +
    ".lw-vb .vb-sr{position:absolute;width:1px;height:1px;margin:-1px;padding:0;border:0;overflow:hidden;clip:rect(0 0 0 0);clip-path:inset(50%);white-space:nowrap}" +
    "@media (prefers-reduced-motion: reduce){.lw-vb .vb-seg button{transition:none}}" +
    ".lw-reduce-motion .lw-vb .vb-seg button{transition:none}";
  function ensureStyle() {
    if (document.getElementById("lw-vb-style")) return;
    const st = document.createElement("style");
    st.id = "lw-vb-style";
    st.textContent = CSS;
    document.head.append(st);
  }

  // ---------------------------------------------------------------- numbers

  const f4 = (v) => (Math.abs(v) < 5e-5 ? 0 : v).toFixed(4).replace(".", ",").replace("-", "−");
  const fp = (p) => K.fmt(p, 4);
  const toNum = (v) => (typeof v === "number" ? v : v == null || v === "" ? NaN : LW.parseNumber(String(v)));

  /** pmf and cdf of B(n; p), computed in log space so large n do not overflow. */
  function binom(n, p) {
    const pmf = new Array(n + 1).fill(0);
    if (p <= 0) pmf[0] = 1;
    else if (p >= 1) pmf[n] = 1;
    else {
      const lp = Math.log(p), lq = Math.log(1 - p);
      let lc = 0;
      for (let k = 0; k <= n; k++) {
        if (k > 0) lc += Math.log((n - k + 1) / k);
        pmf[k] = Math.exp(lc + k * lp + (n - k) * lq);
      }
    }
    const cdf = [];
    let s = 0;
    for (let k = 0; k <= n; k++) { s += pmf[k]; cdf[k] = Math.min(1, s); }
    const F = (k) => (k < 0 ? 0 : k >= n ? 1 : cdf[k]);
    return { n, p, pmf, cdf, F };
  }

  // ---------------------------------------------------------------- events
  // An event is an interval {lo, hi} of the values 0..n, or its complement (neg). Prefix and suffix complements are
  // turned back into intervals, so only "X ≠ k" and "outside [a, b]" stay negated.

  function ev(lo, hi, n, neg) {
    if (!isFinite(lo) || !isFinite(hi)) return null;
    lo = Math.max(0, lo); hi = Math.min(n, hi);
    if (lo > hi) return null;
    if (neg) {
      if (lo === 0 && hi === n) return null;
      if (lo === 0) return { lo: hi + 1, hi: n, neg: false };
      if (hi === n) return { lo: 0, hi: lo - 1, neg: false };
      return { lo, hi, neg: true };
    }
    if (lo === 0 && hi === n) return null;
    return { lo, hi, neg: false };
  }
  const has = (e, k) => (e.neg ? k < e.lo || k > e.hi : k >= e.lo && k <= e.hi);
  const keyOf = (e) => (e.neg ? "n" : "i") + e.lo + ":" + e.hi;
  function prob(B, e) {
    const inner = B.F(e.hi) - B.F(e.lo - 1);
    return e.neg ? 1 - inner : inner;
  }

  /** The asked event; null if the numbers do not make one. */
  function askEvent(ask, k, a, b, n) {
    switch (ask) {
      case "le": return ev(0, k, n);
      case "lt": return ev(0, k - 1, n);
      case "ge": return ev(k, n, n);
      case "gt": return ev(k + 1, n, n);
      case "eq": return k >= 0 && k <= n ? { lo: k, hi: k, neg: false } : null;
      case "between": return a <= b ? ev(a, b, n) : null;
      default: return null;
    }
  }

  const REL = { le: "≤", lt: "<", ge: "≥", gt: ">", eq: "=" };
  /** How the question was asked, with its own relation sign: P(X < 7). */
  function askParts(ask, k, a, b) {
    if (ask === "between") return [a + " ", "≤", " X ", "≤", " " + b];
    return ["X ", REL[ask], " " + k];
  }
  const askText = (ask, k, a, b) => "P(" + askParts(ask, k, a, b).join("") + ")";

  /** The event as an inequality: "X ≤ 6", "X ≥ 7", "X = 7", "3 ≤ X ≤ 9", "X ≠ 4". v names the variable. */
  function ineq(e, n, v) {
    v = v || "X";
    if (e.neg) return e.lo === e.hi ? v + " ≠ " + e.lo : v + " < " + e.lo + " oder " + v + " > " + e.hi;
    if (e.lo === e.hi) return v + " = " + e.lo;
    if (e.lo === 0) return v + " ≤ " + e.hi;
    if (e.hi === n) return v + " ≥ " + e.lo;
    return e.lo + " ≤ " + v + " ≤ " + e.hi;
  }
  /** The event split for display around its relation sign: [before, sign, after]. */
  function ineqParts(e, n) {
    if (e.neg) return e.lo === e.hi ? ["X ", "≠", " " + e.lo] : ["X < " + e.lo + " oder X ", ">", " " + e.hi];
    if (e.lo === e.hi) return ["X ", "=", " " + e.lo];
    if (e.lo === 0) return ["X ", "≤", " " + e.hi];
    if (e.hi === n) return ["X ", "≥", " " + e.lo];
    return [e.lo + " ", "≤", " X ≤ " + e.hi];
  }
  /** The event as an expression of the cumulative distribution, as it is read from a table. */
  function expr(e, n) {
    if (e.neg) return e.lo === e.hi ? "1 − P(X = " + e.lo + ")" : "1 − P(" + e.lo + " ≤ X ≤ " + e.hi + ")";
    if (e.lo === e.hi) return "P(X = " + e.lo + ")";
    if (e.lo === 0) return "P(X ≤ " + e.hi + ")";
    if (e.hi === n) return "1 − P(X ≤ " + (e.lo - 1) + ")";
    return "P(X ≤ " + e.hi + ") − P(X ≤ " + (e.lo - 1) + ")";
  }
  /** The bars of a set of values, in words: "der Balken P(X = 7)", "die Balken P(X = 6) und P(X = 7)", … */
  function barsText(ks, n) {
    if (!ks.length) return "";
    if (ks.length === 1) return "der Balken P(X = " + ks[0] + ")";
    const run = ks.every((k, i) => i === 0 || k === ks[i - 1] + 1);
    if (ks.length === 2) return "die Balken P(X = " + ks[0] + ") und P(X = " + ks[1] + ")";
    const last = ks[ks.length - 1];
    if (run && ks[0] === 0) return "die Balken bis " + last + ", P(X ≤ " + last + ")";
    if (run && last === n) return "die Balken ab " + ks[0] + ", P(X ≥ " + ks[0] + ")";
    if (run) return "die Balken von " + ks[0] + " bis " + last + ", P(" + ks[0] + " ≤ X ≤ " + last + ")";
    return "die Balken bei " + ks.join(", ");
  }

  /** Formula text for VoiceOver. */
  function say(s) {
    return String(s).replace(/P\(/g, "P von ").replace(/\)/g, "").replace(/≤/g, " kleiner oder gleich ").replace(/≥/g, " größer oder gleich ")
      .replace(/≠/g, " ungleich ").replace(/</g, " kleiner als ").replace(/>/g, " größer als ").replace(/−/g, " minus ").replace(/~/g, " verteilt nach ")
      .replace(/\s+/g, " ").trim();
  }

  // ---------------------------------------------------------------- trap operators

  const OPS = {
    "grenze+1": { title: "Grenze +1", sign: "+1" },
    "grenze-1": { title: "Grenze −1", sign: "−1" },
    komplement: { title: "Komplement", sign: "1 −" },
    "komplement-grenze": { title: "Komplement und Grenze", sign: "1 − ±1" },
    einzelwert: { title: "Einzelwert statt Summe", sign: "Σ" },
    summe: { title: "Summe statt Einzelwert", sign: "Σ" },
    "beide-grenzen": { title: "Beide Grenzen", sign: "±1" },
    abzug: { title: "Abzug vergessen", sign: "−" },
  };
  /** The trap a lesson shows when no answer names one: the classic of each kind of question. */
  const MAIN_TRAP = { lt: "grenze+1", le: "grenze-1", ge: "grenze+1", gt: "grenze-1", eq: "summe", between: "grenze+1" };

  /**
   * The neighbouring questions of an asked event, each with the operator that leads there and a reason in the first
   * person (the learner picks the one that explains the picture). Order: the most common trap first.
   */
  function traps(ask, k, a, b, n) {
    const out = [];
    const add = (op, e, why) => { if (e) out.push({ op, ev: e, why }); };
    if (ask === "lt") {
      add("grenze+1", ev(0, k, n), "»Weniger als " + k + "« schließt die " + k + " aus; ich habe sie mitgezählt.");
      add("komplement", ev(k, n, n), "Ich habe die Gegenwahrscheinlichkeit berechnet, also »mindestens " + k + "«.");
      add("einzelwert", ev(k - 1, k - 1, n), "Ich habe nur den einen Balken P(X = " + (k - 1) + ") berechnet, statt alle Balken bis " + (k - 1) + " zu summieren.");
      add("grenze-1", ev(0, k - 2, n), "Ich habe auch die " + (k - 1) + " weggelassen, obwohl sie kleiner als " + k + " ist.");
      add("komplement-grenze", ev(k + 1, n, n), "Ich habe das Gegenereignis mit verschobener Grenze genommen: 1 − P(X ≤ " + k + ").");
    } else if (ask === "le") {
      add("grenze-1", ev(0, k - 1, n), "»Höchstens " + k + "« schließt die " + k + " ein; ich habe sie weggelassen.");
      add("komplement", ev(k + 1, n, n), "Ich habe die Gegenwahrscheinlichkeit berechnet, also »mehr als " + k + "«.");
      add("einzelwert", ev(k, k, n), "Ich habe nur den einen Balken P(X = " + k + ") berechnet, statt alle Balken bis " + k + " zu summieren.");
      add("grenze+1", ev(0, k + 1, n), "Ich habe die " + (k + 1) + " mitgezählt, obwohl höchstens " + k + " gefragt war.");
      add("komplement-grenze", ev(k, n, n), "Ich habe das Gegenereignis mit verschobener Grenze genommen: 1 − P(X ≤ " + (k - 1) + ").");
    } else if (ask === "ge") {
      add("grenze+1", ev(k + 1, n, n), "Beim Gegenereignis habe ich 1 − P(X ≤ " + k + ") gerechnet; das Gegenteil von »mindestens " + k + "« ist aber »höchstens " + (k - 1) + "«.");
      add("komplement", ev(0, k - 1, n), "Ich habe nur P(X ≤ " + (k - 1) + ") berechnet und das »1 −« vergessen.");
      add("einzelwert", ev(k, k, n), "Ich habe nur den einen Balken P(X = " + k + ") berechnet, statt alle Balken ab " + k + " zu summieren.");
      add("grenze-1", ev(k - 1, n, n), "Ich habe die " + (k - 1) + " mitgezählt, obwohl erst ab " + k + " gezählt wird.");
      add("komplement-grenze", ev(0, k, n), "Ich habe P(X ≤ " + k + ") berechnet: kein »1 −« und dazu die Grenze verschoben.");
    } else if (ask === "gt") {
      add("grenze-1", ev(k, n, n), "»Mehr als " + k + "« schließt die " + k + " aus; mit 1 − P(X ≤ " + (k - 1) + ") habe ich sie mitgezählt.");
      add("komplement", ev(0, k, n), "Ich habe nur P(X ≤ " + k + ") berechnet und das »1 −« vergessen.");
      add("einzelwert", ev(k + 1, k + 1, n), "Ich habe nur den einen Balken P(X = " + (k + 1) + ") berechnet, statt alle Balken ab " + (k + 1) + " zu summieren.");
      add("grenze+1", ev(k + 2, n, n), "Ich habe auch die " + (k + 1) + " weggelassen, obwohl sie größer als " + k + " ist.");
      add("komplement-grenze", ev(0, k - 1, n), "Ich habe P(X ≤ " + (k - 1) + ") berechnet: kein »1 −« und dazu die Grenze verschoben.");
    } else if (ask === "eq") {
      add("summe", ev(0, k, n), "Ich habe alle Balken bis " + k + " summiert; gefragt war nur der eine Balken bei " + k + ".");
      add("komplement", ev(k, k, n, true), "Ich habe die Gegenwahrscheinlichkeit 1 − P(X = " + k + ") berechnet.");
      add("grenze+1", ev(k + 1, k + 1, n), "Ich habe den Nachbarbalken bei " + (k + 1) + " berechnet statt den bei " + k + ".");
      add("summe", ev(k, n, n), "Ich habe alle Balken ab " + k + " summiert; gefragt war nur der eine Balken bei " + k + ".");
      add("grenze-1", ev(k - 1, k - 1, n), "Ich habe den Nachbarbalken bei " + (k - 1) + " berechnet statt den bei " + k + ".");
    } else if (ask === "between") {
      add("grenze+1", ev(a + 1, b, n), "Ich habe P(X ≤ " + b + ") − P(X ≤ " + a + ") gerechnet; damit fällt die untere Grenze " + a + " heraus, abziehen muss man P(X ≤ " + (a - 1) + ").");
      add("abzug", ev(0, b, n), "Ich habe nur P(X ≤ " + b + ") abgelesen und vergessen, P(X ≤ " + (a - 1) + ") abzuziehen.");
      add("komplement", ev(a, b, n, true), "Ich habe die Gegenwahrscheinlichkeit berechnet, also außerhalb von " + a + " bis " + b + ".");
      add("grenze-1", ev(a, b - 1, n), "Die obere Grenze " + b + " gehört dazu; ich habe sie weggelassen.");
      add("beide-grenzen", ev(a + 1, b - 1, n), "Ich habe beide Grenzen ausgeschlossen; hier gehören " + a + " und " + b + " dazu.");
      add("grenze-1", ev(a - 1, b, n), "Ich habe unten zu früh angefangen und die " + (a - 1) + " mitgezählt.");
    }
    return out;
  }

  /** A rule of reading the table, with the numbers of the task. */
  function rule(ask, k, a, b) {
    switch (ask) {
      case "lt": return "P(X < " + k + ") = P(X ≤ " + (k - 1) + "): Bei »weniger als« gehört die Grenze nicht dazu.";
      case "le": return "P(X ≤ " + k + ") steht direkt in der Tabelle: Bei »höchstens« gehört die Grenze dazu.";
      case "ge": return "P(X ≥ " + k + ") = 1 − P(X ≤ " + (k - 1) + "): Das Gegenteil von »mindestens " + k + "« ist »höchstens " + (k - 1) + "«.";
      case "gt": return "P(X > " + k + ") = 1 − P(X ≤ " + k + "): Das Gegenteil von »mehr als " + k + "« ist »höchstens " + k + "«.";
      case "eq": return "P(X = " + k + ") = P(X ≤ " + k + ") − P(X ≤ " + (k - 1) + "): ein einzelner Balken, keine Summe.";
      case "between": return "P(" + a + " ≤ X ≤ " + b + ") = P(X ≤ " + b + ") − P(X ≤ " + (a - 1) + "): Abgezogen wird alles unterhalb von " + a + ".";
      default: return "";
    }
  }

  // ---------------------------------------------------------------- analysis

  /** Decimal places of a typed number, to judge how closely it must match. */
  function decimals(raw) {
    const m = String(raw).replace(",", ".").match(/\.(\d+)/);
    return m ? m[1].length : 0;
  }

  /**
   * Analysis of a video proof: the asked event and its value, the answer, the neighbouring question it answers
   * (trap) or null, and whether the answer is only rounded (near).
   */
  function analyze(P) {
    if (!P) return null;
    const n = Math.round(+P.n), p = +P.p;
    if (!(n >= 1 && n <= 2000) || !(p > 0 && p < 1)) return null;
    const ask = P.ask, k = Math.round(+P.k), a = Math.round(+P.a), b = Math.round(+P.b);
    if (ask === "between" ? !(isFinite(a) && isFinite(b)) : !isFinite(k)) return null;
    const B = binom(n, p);
    const right = askEvent(ask, k, a, b, n);
    if (!right) return null;
    const rv = prob(B, right);
    const list = traps(ask, k, a, b, n).map((t) => Object.assign(t, { val: prob(B, t.ev) }))
      .filter((t, i, all) => keyOf(t.ev) !== keyOf(right) && Math.abs(t.val - rv) >= 0.0006 && all.findIndex((u) => keyOf(u.ev) === keyOf(t.ev)) === i);
    const raw = P.answer;
    const ans = toNum(raw);
    let trap = null, pct = false, answer = isFinite(ans) ? ans : null;
    if (answer != null) {
      const scales = ans > 1 && ans <= 100 ? [1, 0.01] : [1];
      let best = null;
      for (const s of scales) {
        const v = ans * s;
        // rounding of the typed digits, on the scale of a probability (77 % has the rounding of 0.77); at least the
        // rounding to four places, at most to two: a number rounded more coarsely is not pinned on any neighbour
        const tol = Math.min(0.0051, Math.max(0.0011, 0.5 * Math.pow(10, -decimals(raw)) * s + 1e-9));
        for (const t of list) {
          const d = Math.abs(v - t.val);
          if (d <= tol && (!best || d < best.d)) best = { t, d, s };
        }
      }
      // the neighbour must explain the number better than the right value does
      if (best && Math.abs(ans * best.s - rv) > best.d) {
        trap = best.t;
        pct = best.s !== 1;
        answer = ans * best.s;
      } else if (ans > 1 && ans <= 100) {
        // a percentage is still read as one
        answer = ans / 100;
        pct = true;
      }
    }
    const near = answer != null && !trap && Math.abs(answer - rv) <= 0.006;
    return { n, p, ask, k, a, b, B, right, rv, raw, answer, pct, trap, near, traps: list };
  }

  /** Bars that belong to one event but not the other. */
  function diffBars(A, e1, e2) {
    const only1 = [], only2 = [];
    for (let k = 0; k <= A.n; k++) {
      const i1 = has(e1, k), i2 = has(e2, k);
      if (i1 && !i2) only1.push(k);
      if (i2 && !i1) only2.push(k);
    }
    return { only1, only2 };
  }

  // ---------------------------------------------------------------- recognising a task from the mistake log

  function matches(text, re) {
    const out = [];
    let m;
    while ((m = re.exec(text))) out.push(m);
    return out;
  }
  const dec = (s) => parseFloat(String(s).replace(",", "."));

  /** Plain text of a task: LaTeX relations as signs, {,} as decimal comma, no thin spaces. */
  function plain(s) {
    return String(s || "")
      .replace(/\\(?:leq?|leqslant)\b/g, "≤").replace(/\\(?:geq?|geqslant)\b/g, "≥").replace(/\\(?:neq?)\b/g, "≠")
      .replace(/\\lt\b/g, "<").replace(/\\gt\b/g, ">").replace(/\{,\}/g, ",").replace(/\\[,;! ]/g, " ")
      .replace(/\\(?:dots|ldots|cdots)\b/g, "…").replace(/\\\{/g, "{").replace(/\\\}/g, "}").replace(/\*\*/g, "").replace(/\$/g, " ");
  }

  const NOTE = { path: "02 Wiki/Mathematik/09 Stochastik/Aufgabentypen/Kumulierte Binomialverteilung.md", title: "Kumulierte Binomialverteilung" };

  /**
   * Recognises a binomial task in a step (a numeric task of a generator) and returns the video-proof parameters,
   * or null. Every reading is checked against the stored right answer, so only a reading that reproduces it counts.
   * A generator may also name its numbers itself: step.videoProof = {dist: "binom", n, p, ask, k | a, b}.
   * answers: the numbers given (last one last); the one that lands on a neighbouring question is taken.
   */
  function detect(task, answers) {
    if (typeof task === "string") { try { task = JSON.parse(task); } catch (e) { return null; } }
    if (!task || typeof task !== "object" || task.type !== "numeric") return null;
    const target = toNum([].concat(task.answer)[0]);
    if (!(target >= 0 && target <= 1)) return null;
    const tol = Math.max(task.tolerance != null ? +task.tolerance : 0, 0.0006);
    const given = [].concat(answers != null ? answers : task.entered || []).map(toNum).filter((x) => isFinite(x));
    let base = null;
    const own = task.videoProof;
    if (own && own.dist === "binom" && own.n && own.p != null && own.ask) {
      base = { n: +own.n, p: +own.p, ask: own.ask, k: own.k, a: own.a, b: own.b };
    } else {
      const md = plain(task.md), more = plain((task.explain || "") + " " + (task.hint || ""));
      const all = md + " \n " + more;
      const ns = [], ps = [], evs = [];
      const pushU = (arr, v) => { if (isFinite(v) && !arr.includes(v)) arr.push(v); };
      matches(all, /B\(\s*(\d+)\s*[;|]\s*(\d+(?:[.,]\d+)?)\s*\)/g).forEach((m) => { pushU(ns, +m[1]); pushU(ps, dec(m[2])); });
      matches(all, /\bn\s*=\s*(\d+)/g).forEach((m) => pushU(ns, +m[1]));
      matches(md, /\b[Bb]ei\s+(\d+)\s/g).forEach((m) => pushU(ns, +m[1]));
      matches(md, /(\d+)\s*-?\s*mal\b/g).forEach((m) => pushU(ns, +m[1]));
      matches(md, /(\d+)\s+(?:Versuche|Versuchen|Würfe|Würfen|Ziehungen|Personen|Bauteile|Bauteilen|Körner|Körnern|Spiele|Spielen)\b/g).forEach((m) => pushU(ns, +m[1]));
      // the true p of a type II error comes later in the text, so every p is tried
      matches(all, /\bp(?:_?[01])?\s*=\s*(\d+(?:[.,]\d+)?)/g).forEach((m) => pushU(ps, dec(m[1])));
      if (/faire[nr]?\s+Münze/i.test(md)) pushU(ps, 0.5);
      const addEv = (ask, k, a, b) => { if (!evs.some((e) => e.ask === ask && e.k === k && e.a === a && e.b === b)) evs.push({ ask, k, a, b }); };
      const relAsk = { "≤": "le", "<": "lt", "≥": "ge", ">": "gt", "=": "eq" };
      [md, more].forEach((t) => {
        matches(t, /P\(\s*(\d+)\s*≤\s*X\s*≤\s*(\d+)\s*\)/g).forEach((m) => addEv("between", undefined, +m[1], +m[2]));
        matches(t, /P\(\s*X\s*(≤|<|≥|>|=)\s*(\d+)\s*\)/g).forEach((m) => addEv(relAsk[m[1]], +m[2]));
        matches(t, /mindestens\s+(\d+)/gi).forEach((m) => addEv("ge", +m[1]));
        matches(t, /mindestens\s+(?:eine[nmrs]?|ein)\b/gi).forEach(() => addEv("ge", 1));
        matches(t, /höchstens\s+(\d+)/gi).forEach((m) => addEv("le", +m[1]));
        matches(t, /genau\s+(\d+)/gi).forEach((m) => addEv("eq", +m[1]));
        matches(t, /mehr\s+als\s+(\d+)/gi).forEach((m) => addEv("gt", +m[1]));
        matches(t, /weniger\s+als\s+(\d+)/gi).forEach((m) => addEv("lt", +m[1]));
        matches(t, /zwischen\s+(\d+)\s+und\s+(\d+)/gi).forEach((m) => addEv("between", undefined, +m[1], +m[2]));
        // a rejection region {k, …, n}: type I error P(X ≥ k), type II error P(X < k)
        matches(t, /\{\s*(\d+)\s*,\s*…/g).forEach((m) => { addEv("ge", +m[1]); addEv("lt", +m[1]); });
      });
      outer: for (const e of evs) {
        for (const n of ns) {
          for (const p of ps) {
            if (!(p > 0 && p < 1) || !(n >= 1 && n <= 2000)) continue;
            const r = askEvent(e.ask, e.k, e.a, e.b, n);
            if (!r) continue;
            if (Math.abs(prob(binom(n, p), r) - target) <= tol) { base = { n, p, ask: e.ask, k: e.k, a: e.a, b: e.b }; break outer; }
          }
        }
      }
    }
    if (!base) return null;
    // the answer that lands on a neighbouring question, the latest first; otherwise the latest answer
    let pick = given.length ? given[given.length - 1] : null;
    for (let i = given.length - 1; i >= 0; i--) {
      const T = analyze(Object.assign({}, base, { answer: given[i] }));
      if (T && T.trap) { pick = given[i]; break; }
    }
    const A = analyze(Object.assign({}, base, { answer: pick }));
    if (!A) return null;
    const out = { dist: "binom", n: A.n, p: A.p, ask: A.ask };
    if (A.ask === "between") { out.a = A.a; out.b = A.b; } else out.k = A.k;
    out.answer = pick;
    out.right = +A.rv.toFixed(6);
    out.trap = A.trap ? A.trap.op : null;
    out.trapLabel = A.trap ? OPS[A.trap.op].title : null;
    if (A.trap) out.answered = expr(A.trap.ev, A.n);
    out.note = { path: NOTE.path, title: NOTE.title };
    if (task.gen) out.gen = task.gen;
    if (task.level) out.level = task.level;
    return out;
  }

  const texOf = (s) => s.replace(/≤/g, "\\le ").replace(/≥/g, "\\ge ").replace(/≠/g, "\\ne ").replace(/−/g, "-");

  /** The lesson the runtime starts for LW.start({mode: "videoproof", videoProof}). */
  function lesson(vp) {
    vp = Object.assign({ dist: "binom" }, vp || {});
    const A = analyze(vp);
    if (!A) throw new Error("Für diesen Eintrag gibt es keinen Videobeweis.");
    const asked = askText(A.ask, A.k, A.a, A.b);
    const model = "X ~ B(" + A.n + "; " + fp(A.p) + ")";
    const note = vp.note && vp.note.path ? vp.note : NOTE;
    const trapOp = A.trap ? A.trap.op : MAIN_TRAP[A.ask];
    const steps = [{
      id: "vb1", type: "widget", widget: "videobeweis", label: "Videobeweis",
      md: A.trap
        ? "Gestellt war $" + texOf(asked) + "$. Links steht, welche Frage deine Zahl wirklich beantwortet. Im Diagramm ist die richtige Grenze durchgezogen, deine gestrichelt; der Unterschied ist schraffiert. Benenne unten, woran es lag."
        : "Gestellt war $" + texOf(asked) + "$. Deine Zahl passt zu keiner der typischen Nachbarfragen. Das Labor zeigt deshalb, wie die richtige Rechnung aussieht. Wähle unten den Ausdruck, der die gefragte Wahrscheinlichkeit ergibt.",
      params: vp, goal: {}, explain: rule(A.ask, A.k, A.a, A.b),
    }, {
      id: "vb2", type: "widget", widget: "videobeweis", label: "Gleiche Falle, neue Zahlen",
      md: "Dieselbe Falle mit neuen Zahlen. Wähle den Ausdruck, der die gefragte Wahrscheinlichkeit ergibt; danach zeigt das Labor die richtige Grenze und die Falle.",
      params: { dist: "binom", transfer: true, ask: A.ask, trap: trapOp, note }, goal: {},
      explain: "Die Grafik zeigt jetzt die richtige Grenze durchgezogen und die Falle gestrichelt.",
    }];
    return {
      id: "videoproof", title: A.trap ? "Deine Zahl beantwortet die Nachbarfrage" : "Richtig gegen deine Antwort",
      subtitle: model + ", gefragt war " + asked + (A.trap ? ". Deine Zahl gehört zu " + expr(A.trap.ev, A.n) + "." : "."),
      kicker: "Videobeweis", vault: [note], steps,
    };
  }

  /** New numbers for the same trap: a right value in a readable range and a gap of at least 0.03. */
  function draw(ask, op, r, avoid) {
    const pick = (arr) => arr[Math.floor(r() * arr.length)];
    const int = (lo, hi) => lo + Math.floor(r() * (hi - lo + 1));
    for (let tries = 0; tries < 400; tries++) {
      const n = int(8, 30), p = pick([0.1, 0.15, 0.2, 0.25, 0.3, 0.35, 0.4, 0.45, 0.5, 0.6, 0.7]);
      const mu = Math.round(n * p);
      let k = mu + int(-2, 2), a, b;
      if (ask === "between") {
        a = mu - int(1, 3); b = mu + int(1, 3); k = undefined;
        if (a < 1 || b > n - 1) continue;
      } else if (k < 2 || k > n - 2) continue;
      if (avoid && avoid.n === n && avoid.p === p && avoid.k === k && avoid.a === a) continue;
      const A = analyze({ n, p, ask, k, a, b });
      if (!A || A.rv < 0.06 || A.rv > 0.94) continue;
      const t = A.traps.find((x) => x.op === op) || A.traps[0];
      if (!t || Math.abs(t.val - A.rv) < 0.03) continue;
      return ask === "between" ? { n, p, ask, a, b } : { n, p, ask, k };
    }
    return ask === "between" ? { n: 20, p: 0.3, ask, a: 4, b: 8 } : { n: 20, p: 0.3, ask: ask || "lt", k: 7 };
  }

  LW.videoProof = { analyze, detect, lesson, traps, askText, expr, rule, binom, ops: OPS, note: NOTE };

  // ---------------------------------------------------------------- widget

  const ICON_NEW = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M16 10a6 6 0 1 1-1.8-4.3" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="M16.4 3.2v4.4H12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const ICON_NOTE = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M5 3.5h7l3 3v10H5z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M8 9.5h4M8 12.5h4" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>';
  let uid = 0;

  LW.widget("videobeweis", {
    mount(host, P0, ctx) {
      ensureStyle();
      host.classList.add("lw-vb");
      const id = "vb" + ++uid;
      const el = LW.el;
      const seedBase = String(ctx.seed || "vb") + "|" + (ctx.run != null ? ctx.run : Date.now());
      const note = P0.note && P0.note.path ? P0.note : NOTE;

      let P = Object.assign({}, P0);
      let round = 0, cam = "graph", locked = false, chosen = -1, wrongPick = -1, simSeed = Math.max(1, Math.round(+P0.seed) || 1);
      let S = null; // the current state: { mode, A, trap, q }

      function shuffle(list, r) {
        const a = list.slice();
        for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
        return a;
      }

      // Which explanation fits the picture: the trap's own reason against reasons of other operators.
      function reasonQuestion(A, trap, r) {
        const others = [];
        for (const t of A.traps) {
          if (t === trap || t.op === trap.op || others.some((o) => o.op === t.op)) continue;
          others.push(t);
          if (others.length === 3) break;
        }
        const opts = shuffle([{ text: trap.why, ok: true }].concat(others.map((t) => ({ text: t.why, ok: false }))), r);
        return { kind: "reason", prompt: "Woran lag es? Wähle die Erklärung, die zum Bild passt.", options: opts, right: opts.findIndex((o) => o.ok) };
      }

      // Which expression gives the asked probability: the right one against the neighbouring questions.
      function exprQuestion(A, trap, r) {
        const list = [{ text: expr(A.right, A.n), ev: A.right, ok: true }];
        const pool = (trap ? [trap] : []).concat(A.traps.filter((t) => t !== trap));
        for (const t of pool) {
          const tx = expr(t.ev, A.n);
          if (list.some((o) => o.text === tx)) continue;
          list.push({ text: tx, ev: t.ev, ok: false });
          if (list.length === 4) break;
        }
        const opts = shuffle(list, r);
        return { kind: "expr", prompt: "Welcher Ausdruck ergibt " + askText(A.ask, A.k, A.a, A.b) + "?", options: opts, right: opts.findIndex((o) => o.ok) };
      }

      /** Builds the state for the current parameters: proof, honest or transfer. */
      function build() {
        if (P.transfer && !(P.n && P.p && P.ask)) {
          const ask = P.ask || "lt";
          Object.assign(P, draw(ask, P.trap || MAIN_TRAP[ask], LW.rng(LW.hash(seedBase + "|draw|" + round)), null));
        }
        const A = analyze(P.transfer ? Object.assign({}, P, { answer: null }) : P);
        if (!A) throw new Error("Ungültige Verteilung oder Frage");
        let mode, trap = null;
        if (P.transfer) {
          mode = "transfer";
          trap = A.traps.find((t) => t.op === (P.trap || MAIN_TRAP[A.ask])) || A.traps[0] || null;
        } else if (A.trap) {
          mode = "proof";
          trap = A.trap;
        } else {
          mode = "honest";
        }
        const r = LW.rng(LW.hash(seedBase + "|q|" + round));
        const q = mode === "proof" ? reasonQuestion(A, trap, r) : exprQuestion(A, trap, r);
        S = { mode, A, trap, q };
        chosen = -1;
        wrongPick = -1;
      }

      // ---------------------------------------------------------- layout
      const grid = el("div", { class: "vb-grid" });
      const side = el("div", { class: "vb-side" });
      const main = el("div", { class: "vb-panel vb-main" });
      grid.append(side, main);
      host.append(grid);

      const head = el("div", { class: "vb-head" });
      const modelEl = el("span", { class: "vb-model" });
      head.append(el("span", { class: "vb-title", text: "Verteilungslabor" }), modelEl);
      main.append(head);

      const CAMS = [{ id: "graph", label: "Graph" }, { id: "table", label: "Tabelle" }, { id: "sim", label: "Simulation" }];
      const seg = el("div", { class: "vb-seg", role: "tablist", "aria-label": "Darstellung" });
      const camPanel = el("div", { class: "vb-cam", role: "tabpanel", id: id + "-cam" });
      const segBtns = CAMS.map((c, i) => {
        const b = el("button", { type: "button", role: "tab", id: id + "-tab-" + c.id, "aria-controls": id + "-cam", "aria-selected": "false", text: c.label });
        b.addEventListener("click", () => setCam(c.id));
        b.addEventListener("keydown", (e) => {
          const d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
          if (!d) return;
          e.preventDefault();
          const j = (i + d + CAMS.length) % CAMS.length;
          setCam(CAMS[j].id);
          segBtns[j].focus();
        });
        seg.append(b);
        return b;
      });
      main.append(seg, camPanel);
      const readEl = el("div", { class: "vb-read" });
      main.append(readEl);

      const qBox = el("div", { class: "vb-q" });
      const qPrompt = el("div", { class: "p", id: id + "-q" });
      const qGroup = el("div", { role: "radiogroup", "aria-labelledby": id + "-q" });
      qBox.append(qPrompt, qGroup);
      host.append(qBox);

      const why = el("div", { class: "vb-why" });
      const whyField = el("textarea", { id: id + "-why", rows: "2", autocomplete: "off", spellcheck: "true", placeholder: "In einem Satz, in deinen Worten" });
      why.append(el("label", { for: id + "-why", text: "Warum? (freiwillig, wird nicht bewertet)" }), whyField);
      host.append(why);

      const ruleEl = el("div", { class: "vb-rule", hidden: true });
      host.append(ruleEl);

      const noteBox = el("div", { class: "vb-note" });
      const noteText = el("div", { class: "nt" });
      noteText.append(el("span", { text: "Nachlesen im Vault: " }), el("b", { text: note.title || "Notiz" }), el("span", { class: "path", text: note.path }));
      noteBox.append(noteText);
      // the app opens the note in its sheet; without that, the hint stays text
      if (LW.vaultLinks) {
        const open = el("button", { class: "vb-btn", type: "button", html: ICON_NOTE + "<span>Notiz öffnen</span>" });
        open.addEventListener("click", () => LW.post({ type: "vault", path: note.path, title: note.title || null }));
        noteBox.append(open);
      }
      host.append(noteBox);

      const actions = el("div", { class: "vb-actions" });
      const again = el("button", { class: "vb-btn", type: "button" });
      again.addEventListener("click", newNumbers);
      actions.append(again);
      host.append(actions);

      const live = el("div", { class: "vb-sr", "aria-live": "polite" });
      host.append(live);
      const tell = (t) => { live.textContent = ""; setTimeout(() => { live.textContent = t; }, 30); };

      // ---------------------------------------------------------- what is shown
      // The proof (lines, hatching, readings) is open from the start; in a transfer round it opens once the step is
      // settled, so the picture does not give the answer away.
      const proofOpen = () => S.mode !== "transfer" || locked;
      /** The second event in the picture: the learner's (proof), the trap (transfer, once settled), or none. */
      function other() {
        if (S.mode === "honest" || !S.trap) return null;
        if (S.mode === "transfer" && !locked) return null;
        return S.trap.ev;
      }
      const otherName = () => (S.mode === "transfer" ? "Falle" : "du");

      function formula(parts, label) {
        // a long event (between) gets a smaller size, so it does not break inside the narrow side column
        const big = el("div", { class: "vb-big" + (parts.join("").length > 10 ? " long" : ""), role: "text", "aria-label": say(label) });
        big.append(document.createTextNode("P(" + parts[0]), el("span", { class: "vb-rel", "aria-hidden": "true", text: parts[1] }), document.createTextNode(parts[2] + ")"));
        return big;
      }

      function sidePanel() {
        side.innerHTML = "";
        const A = S.A;
        const asked = el("div", { class: "vb-panel" });
        const ap = askParts(A.ask, A.k, A.a, A.b);
        // between: only the first sign is ringed
        const parts = A.ask === "between" ? [ap[0], ap[1], ap.slice(2).join("")] : ap;
        asked.append(el("div", { class: "vb-cap", text: "Gestellt" }), formula(parts, askText(A.ask, A.k, A.a, A.b)));
        const sub = el("div", { class: "vb-sub" });
        if (proofOpen()) sub.innerHTML = "richtig: <b>" + f4(A.rv) + "</b>" + (expr(A.right, A.n) !== askText(A.ask, A.k, A.a, A.b) ? ' <span class="vb-nw">= ' + LW.esc(expr(A.right, A.n)) + "</span>" : "");
        else sub.textContent = "Wähle unten den Ausdruck, der diese Wahrscheinlichkeit ergibt.";
        asked.append(sub);
        side.append(asked);

        const mine = el("div", { class: "vb-panel" });
        if (S.mode === "proof") {
          mine.append(el("div", { class: "vb-cap" }, [el("span", { text: "Deine Antwort passt zu" }), el("span", { class: "vb-tag", text: "du" })]));
          mine.append(formula(ineqParts(S.trap.ev, A.n), "P(" + ineq(S.trap.ev, A.n) + ")"));
          mine.append(el("div", { class: "vb-sub", html: "deine Eingabe: <b>" + LW.esc(K.fmt(toNum(A.raw), 4)) + (A.pct ? " %" : "") + "</b>" + (A.pct ? " = " + f4(A.answer) : "") }));
          side.append(mine);
        } else if (S.mode === "honest") {
          mine.append(el("div", { class: "vb-cap", text: "Deine Antwort" }));
          if (A.answer == null) {
            mine.append(el("div", { class: "vb-sub", text: "Zu diesem Eintrag ist keine Eingabe gespeichert. Der Beweis zeigt deshalb nur die richtige Rechnung." }));
          } else {
            mine.append(el("div", { class: "vb-big", text: K.fmt(toNum(A.raw), 4) + (A.pct ? " %" : "") }));
            const gap = Math.abs(A.answer - A.rv);
            mine.append(el("div", { class: "vb-sub", text: A.near
              ? "Nur " + f4(gap) + " neben dem Ergebnis: Das ist keine andere Frage, sondern Rundung oder ein Tippfehler. Runde erst am Ende auf vier Stellen."
              : "Deine Zahl passt zu keiner typischen Nachbarfrage dieser Verteilung (Grenze ±1, Komplement, Einzelwert, Summe). Abstand zum richtigen Wert: " + f4(gap) + "." }));
          }
          side.append(mine);
        } else if (locked && S.trap) {
          mine.append(el("div", { class: "vb-cap" }, [el("span", { text: "Die Falle" }), el("span", { class: "vb-tag", text: "Falle" })]));
          mine.append(formula(ineqParts(S.trap.ev, A.n), "P(" + ineq(S.trap.ev, A.n) + ")"));
          mine.append(el("div", { class: "vb-sub", html: "typischer Fehlwert: <b>" + f4(S.trap.val) + "</b> = " + LW.esc(expr(S.trap.ev, A.n)) }));
          side.append(mine);
        }
        if (locked && S.trap && S.mode !== "honest") {
          const op = OPS[S.trap.op] || { title: S.trap.op, sign: "" };
          side.append(el("div", { class: "vb-chip" }, [el("span", { class: "op", "aria-hidden": "true", text: op.sign }), el("span", { text: "Operator: " + op.title })]));
        }
      }

      function readings() {
        readEl.innerHTML = "";
        const A = S.A, o = other();
        const row = (sw, label, value, text) => {
          readEl.append(el("div", { class: "l" }, [el("span", { class: "vb-sw " + sw, "aria-hidden": "true" }), el("span", { text: label })]),
            el("div", { class: "v", text: value }), el("div", { class: "t", text: text }));
        };
        if (!proofOpen()) {
          readEl.append(el("div", { class: "vb-small", style: "grid-column:1 / -1;margin-top:0", text: "Gesucht: " + askText(A.ask, A.k, A.a, A.b) + " für X ~ B(" + A.n + "; " + fp(A.p) + "). Die Balken zeigen P(X = k)." }));
          return;
        }
        const sameForm = expr(A.right, A.n) === askText(A.ask, A.k, A.a, A.b);
        if (o) {
          row("du", S.mode === "proof" ? "Deine Antwort" : "Falle", f4(S.mode === "proof" ? A.answer : S.trap.val), expr(o, A.n) + ", gestrichelte Grenze");
        } else if (S.mode === "honest" && A.answer != null) {
          row("", "Deine Antwort", f4(A.answer), "passt zu keiner Nachbarfrage");
        }
        row("ok", "Richtig", f4(A.rv), askText(A.ask, A.k, A.a, A.b) + (sameForm ? "" : " = " + expr(A.right, A.n)) + ", durchgezogen");
        if (o) {
          const d = diffBars(A, o, A.right);
          const gap = Math.abs(S.trap.val - A.rv);
          let text;
          if (!d.only1.length || !d.only2.length) text = "= genau " + barsText(d.only1.length ? d.only1 : d.only2, A.n) + ", schraffiert";
          else if (Math.abs(S.trap.val + A.rv - 1) < 1e-9) text = "Gegenereignis: " + f4(S.trap.val) + " + " + f4(A.rv) + " = 1; deine Balken schraffiert";
          else text = "Unterschied in " + (d.only1.length + d.only2.length) + " Balken; die nur bei dir sind schraffiert";
          row("diff", "Abstand", f4(gap), text);
        }
      }

      // ---------------------------------------------------------- cameras

      const width = () => Math.max(260, Math.round(camPanel.clientWidth || 0) || 320);

      /** Visible range of k: where bars can be seen, plus the boundaries that matter. */
      function range() {
        const A = S.A, n = A.n;
        let lo = n, hi = 0;
        for (let k = 0; k <= n; k++) if (A.B.pmf[k] >= 0.0015) { lo = Math.min(lo, k); hi = Math.max(hi, k); }
        const keep = [A.right.lo, A.right.hi];
        if (S.trap) keep.push(S.trap.ev.lo, S.trap.ev.hi);
        keep.forEach((k) => { if (k > 0 && k < n) { lo = Math.min(lo, k - 1); hi = Math.max(hi, k + 1); } });
        lo = Math.max(0, lo); hi = Math.min(n, hi);
        if (hi - lo < 6) { const c = (lo + hi) / 2; lo = Math.max(0, Math.floor(c - 3)); hi = Math.min(n, Math.ceil(c + 3)); }
        return [lo, hi];
      }

      /** Boundaries of an event inside the drawing, at half-integer positions. */
      function bounds(e, n) {
        if (e.neg) return [e.lo - 0.5, e.hi + 0.5];
        const out = [];
        if (e.lo > 0) out.push(e.lo - 0.5);
        if (e.hi < n) out.push(e.hi + 0.5);
        return out;
      }

      /** Bars with the event marks; values: heights per k; theory: model marks per k (simulation). */
      function barChart(values, theory, label) {
        const A = S.A, n = A.n, o = other(), open = proofOpen();
        const [x0, x1] = range();
        const fs = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--fs")) || 1;
        const g = Math.max(1, fs);
        const rows = (open ? 1 : 0) + (o ? 1 : 0);
        const W = width(), H = Math.round(Math.max(200, Math.min(310, W * 0.54)) + rows * 12 + 30 * (g - 1));
        const L0 = Math.round(38 * g), R0 = W - 8, T0 = Math.round((rows ? 18 + 17 * rows : 12) * g), B0 = H - Math.round(24 * g);
        let vmax = 0;
        for (let k = x0; k <= x1; k++) vmax = Math.max(vmax, values[k], theory ? theory[k] : 0);
        vmax = vmax * 1.06 || 1;
        const sx = K.scale(x0 - 0.5, x1 + 0.5, L0, R0), sy = K.scale(0, vmax, B0, T0);
        const svg = K.svg("svg", { viewBox: "0 0 " + W + " " + H, role: "img", "aria-label": label });
        const defs = K.svg("defs", null, svg);
        const pat = K.svg("pattern", { id: id + "-hatch", patternUnits: "userSpaceOnUse", width: 6, height: 6, patternTransform: "rotate(45)" }, defs);
        K.svg("rect", { width: 6, height: 6, fill: "var(--accent)", "fill-opacity": 0.16 }, pat);
        K.svg("line", { x1: 1, y1: 0, x2: 1, y2: 6, stroke: "var(--accent)", "stroke-width": 2.2 }, pat);
        K.ticks(0, vmax, 4).forEach((t) => {
          K.svg("line", { x1: L0, x2: R0, y1: sy(t), y2: sy(t), stroke: "var(--separator)", "stroke-width": 0.8 }, svg);
          K.text(svg, L0 - 6, sy(t), K.fmt(t, 2), "vb-t", "end");
        });
        const slot = (R0 - L0) / (x1 - x0 + 1);
        const bw = Math.max(3, slot * 0.72);
        const every = Math.max(1, Math.ceil((20 * g) / slot));
        const d = o ? diffBars(A, o, A.right) : { only1: [], only2: [] };
        // when both events have bars of their own (complement), only the learner's are hatched
        const mixed = d.only1.length && d.only2.length;
        const hatched = [];
        for (let k = x0; k <= x1; k++) {
          const inR = open && has(A.right, k), inO = o ? has(o, k) : false;
          const x = sx(k) - bw / 2, y = sy(values[k]), h = Math.max(0, B0 - y);
          if (o && inR !== inO && !(mixed && inR)) {
            hatched.push(k);
            K.svg("rect", { x, y, width: bw, height: h, fill: "url(#" + id + "-hatch)", stroke: "var(--accent)", "stroke-width": 1.5, "stroke-dasharray": inO ? "3 2" : null }, svg);
          } else if (inR) {
            K.svg("rect", { x, y, width: bw, height: h, rx: 1.5, fill: "var(--accent)" }, svg);
          } else {
            K.svg("rect", { x, y, width: bw, height: h, rx: 1.5, fill: "var(--label)", "fill-opacity": 0.26 }, svg);
          }
          if (theory) K.svg("line", { x1: sx(k) - bw / 2 - 2, x2: sx(k) + bw / 2 + 2, y1: sy(theory[k]), y2: sy(theory[k]), stroke: "var(--label)", "stroke-width": 2, "stroke-linecap": "round" }, svg);
        }
        // axis labels: every few values, the contested ones in bold; a regular label gives way to a bold one nearby
        const bold = d.only1.length + d.only2.length <= 3 ? hatched : [];
        for (let k = x0; k <= x1; k++) {
          const strong = bold.includes(k);
          if (!strong && ((k - x0) % every !== 0 || bold.some((b) => Math.abs(b - k) < every))) continue;
          K.text(svg, sx(k), B0 + 13 * g, String(k), strong ? "vb-ts" : "vb-t", "middle");
        }
        K.svg("line", { x1: L0, x2: R0, y1: B0, y2: B0, stroke: "var(--label-2)", "stroke-width": 1 }, svg);
        // boundary lines: right solid, the other dashed; their labels in two rows above the bars
        const lines = [];
        if (open) lines.push({ e: A.right, dash: null, name: "richtig", row: 0 });
        if (o) lines.push({ e: o, dash: "6 4", name: otherName(), row: 1 });
        const xs = lines.map((L) => bounds(L.e, n).filter((b) => b > x0 - 0.5 && b < x1 + 0.5));
        const rowY = (row) => Math.round(14 * g + row * 17 * g);
        lines.forEach((L, i) => {
          xs[i].forEach((b) => {
            const x = sx(b) + (i === 1 && (xs[0] || []).includes(b) ? 3.5 : 0);
            K.svg("line", { x1: x, x2: x, y1: rowY(L.row) + 9 * g, y2: B0, stroke: "var(--label)", "stroke-width": 2, "stroke-dasharray": L.dash }, svg);
          });
        });
        // values of the contested bars after the boundary lines, so the halo keeps them readable where a line crosses
        if (hatched.length && hatched.length <= 2 && !theory) hatched.forEach((k) => K.text(svg, sx(k), sy(values[k]) - 9 * g, f4(values[k]), "vb-ts vb-halo", "middle"));
        lines.forEach((L, i) => {
          if (!xs[i].length) return;
          // the label sits at the boundary that differs from the other line, if there is one
          const otherXs = xs[1 - i] || [];
          const own = xs[i].find((b) => !otherXs.includes(b));
          const at = own != null ? own : xs[i][0];
          const text = L.name + ": " + ineq(L.e, n, "k");
          const est = text.length * 6.7 * g;
          const myX = sx(at);
          const oAt = otherXs.length ? sx(otherXs.reduce((best, b) => (Math.abs(sx(b) - myX) < Math.abs(sx(best) - myX) ? b : best), otherXs[0])) : null;
          let anchor = oAt == null ? (myX > W / 2 ? "end" : "start") : myX < oAt - 1 ? "end" : myX > oAt + 1 ? "start" : L.row === 0 ? "end" : "start";
          if (anchor === "start" && myX + 5 + est > W) anchor = "end";
          if (anchor === "end" && myX - 5 - est < 0) anchor = "start";
          K.text(svg, myX + (anchor === "start" ? 5 : -5), rowY(L.row), text, "vb-ts", anchor);
        });
        return svg;
      }

      function graphLabel() {
        const A = S.A, o = other();
        let s = "Balkendiagramm von X ~ B(" + A.n + "; " + fp(A.p) + "), Balken P(X = k). ";
        if (proofOpen()) s += "Richtig: " + ineq(A.right, A.n) + ", durchgezogene Grenze. ";
        if (o) {
          const d = diffBars(A, o, A.right);
          s += (S.mode === "transfer" ? "Falle: " : "Du: ") + ineq(o, A.n) + ", gestrichelte Grenze. ";
          const ks = d.only1.concat(d.only2).sort((x, y) => x - y);
          if (ks.length <= 3) s += "Strittig, schraffiert: " + ks.map((k) => "k = " + k + " mit " + f4(A.B.pmf[k])).join(", ") + ".";
        }
        return say(s);
      }

      function paintGraph() {
        camPanel.innerHTML = "";
        camPanel.append(barChart(S.A.B.pmf, null, graphLabel()));
      }

      function paintTable() {
        camPanel.innerHTML = "";
        const A = S.A, n = A.n, o = other(), open = proofOpen();
        const [x0, x1] = range();
        // the cumulative values that are read off for the two expressions
        const reads = new Set();
        const readOf = (e) => {
          if (!e) return;
          if (!e.neg && e.lo === 0) reads.add(e.hi);
          else if (!e.neg && e.hi === n) reads.add(e.lo - 1);
          else { reads.add(e.hi); reads.add(e.lo - 1); }
        };
        if (open) readOf(A.right);
        if (o) readOf(o);
        const table = el("table", { class: "vb-table" });
        table.append(el("caption", { class: "vb-sr", text: "Tabelle der Binomialverteilung B(" + A.n + "; " + fp(A.p) + "), k von " + x0 + " bis " + x1 }));
        const hr = el("tr");
        ["k", "P(X = k)", "P(X ≤ k)"].forEach((h) => hr.append(el("th", { scope: "col", text: h })));
        if (open) hr.append(el("th", { scope: "col", text: "richtig" }));
        if (o) hr.append(el("th", { scope: "col", text: otherName() }));
        table.append(el("thead", null, hr));
        const tb = el("tbody");
        for (let k = x0; k <= x1; k++) {
          const inR = open && has(A.right, k), inO = o ? has(o, k) : false;
          const tr = el("tr", { class: o && inR !== inO ? "diff" : inR ? "in" : "" });
          tr.append(el("th", { scope: "row", text: String(k), "aria-label": "k = " + k + (o && inR !== inO ? ", strittig" : "") }));
          tr.append(el("td", { text: f4(A.B.pmf[k]) }));
          tr.append(el("td", { class: reads.has(k) ? "read" : null, text: f4(A.B.cdf[k]), "aria-label": f4(A.B.cdf[k]) + (reads.has(k) ? ", Ablesewert" : "") }));
          const mark = (on) => el("td", { class: "mk", text: on ? "✓" : "", "aria-label": on ? "gehört dazu" : "gehört nicht dazu" });
          if (open) tr.append(mark(inR));
          if (o) tr.append(mark(inO));
          tb.append(tr);
        }
        table.append(tb);
        camPanel.append(el("div", { class: "vb-scroll" }, table));
        const cut = x0 > 0 || x1 < n ? " Zeilen mit fast null Wahrscheinlichkeit sind ausgeblendet." : "";
        let txt = open ? "Unterstrichen: die Werte, die man in der Tabelle abliest." : "Die Tabelle zeigt P(X = k) und die kumulierten Werte P(X ≤ k).";
        if (o) txt += " Schraffiert: die strittigen Zeilen.";
        camPanel.append(el("div", { class: "vb-small", text: txt + cut }));
      }

      // Simulation: 1000 samples with a fixed seed; the frequencies settle near the model values.
      const SIM_N = 1000;
      let simAnim = 0;
      function sample(seed) {
        const A = S.A, r = LW.rng(LW.hash(seedBase + "|sim|" + round + "|" + seed));
        const out = new Array(SIM_N);
        for (let i = 0; i < SIM_N; i++) {
          let x = 0;
          for (let j = 0; j < A.n; j++) if (r() < A.p) x++;
          out[i] = x;
        }
        return out;
      }
      function paintSim(animate) {
        cancelAnimationFrame(simAnim);
        camPanel.innerHTML = "";
        const A = S.A, o = other(), open = proofOpen();
        const draws = sample(simSeed);
        const chartHost = el("div");
        const stats = el("div", { class: "vb-read", style: "margin-top:6px" });
        const btn = el("button", { class: "vb-btn", type: "button", html: ICON_NEW + "<span>Neue " + SIM_N + " Stichproben</span>" });
        btn.addEventListener("click", () => { simSeed += 1; paintSim(true); tell("Neue Stichproben gezogen."); });
        camPanel.append(chartHost, stats,
          el("div", { class: "vb-small", text: "Balken: relative Häufigkeit in " + SIM_N + " Stichproben zu je " + A.n + " Versuchen, feste Saat " + simSeed + ". Querstrich: Modellwert P(X = k)." }),
          el("div", { class: "vb-actions" }, btn));
        const ks = o ? (() => { const d = diffBars(A, o, A.right); return d.only1.concat(d.only2).sort((x, y) => x - y); })() : [];
        const frame = (m) => {
          const counts = new Array(A.n + 1).fill(0);
          let inR = 0, inO = 0, only = 0;
          for (let i = 0; i < m; i++) {
            const x = draws[i];
            counts[x]++;
            const a1 = has(A.right, x), a2 = o ? has(o, x) : false;
            if (a1) inR++;
            if (a2) inO++;
            if (o && a1 !== a2) only++;
          }
          const rel = counts.map((c) => c / Math.max(1, m));
          chartHost.innerHTML = "";
          const lab = "Simulation, " + m + " Stichproben. " + (open ? "Im Ereignis " + ineq(A.right, A.n) + ": " + inR + ". " : "") + (o ? "Im Ereignis " + ineq(o, A.n) + ": " + inO + "." : "");
          chartHost.append(barChart(rel, A.B.pmf, say(lab)));
          stats.innerHTML = "";
          // before a transfer round is settled the model value stays hidden: it would be the answer
          const line = (sw, label, count, model) => stats.append(
            el("div", { class: "l" }, [el("span", { class: "vb-sw " + sw, "aria-hidden": "true" }), el("span", { text: label })]),
            el("div", { class: "v", text: String(count) }),
            el("div", { class: "t", text: "von " + m + " = " + K.fmt(count / Math.max(1, m), 3) + (open ? ", Modell " + f4(model) : "") }));
          line(open ? "ok" : "", (open ? "Richtig, " : "Gesucht, ") + (open ? ineq(A.right, A.n, "k") : askParts(A.ask, A.k, A.a, A.b).join("").replace(/X/g, "k")), inR, A.rv);
          if (o) {
            line("du", (S.mode === "transfer" ? "Falle, " : "Du, ") + ineq(o, A.n, "k"), inO, S.trap.val);
            line("diff", "Strittig", only, ks.reduce((s, k) => s + A.B.pmf[k], 0));
          }
        };
        if (!animate || LW.reduceMotion()) { frame(SIM_N); return; }
        const t0 = performance.now(), dur = 700;
        const step = (t) => {
          const u = Math.min(1, (t - t0) / dur);
          frame(Math.max(1, Math.round(SIM_N * u)));
          if (u < 1) simAnim = requestAnimationFrame(step);
        };
        simAnim = requestAnimationFrame(step);
      }

      function paintCam(animate) {
        segBtns.forEach((b, i) => {
          const on = CAMS[i].id === cam;
          b.setAttribute("aria-selected", String(on));
          b.tabIndex = on ? 0 : -1;
        });
        camPanel.setAttribute("aria-labelledby", id + "-tab-" + cam);
        // the simulation brings its own counts; the readings stay with graph and table
        readEl.hidden = cam === "sim";
        if (cam === "graph") paintGraph();
        else if (cam === "table") paintTable();
        else paintSim(animate);
      }
      function setCam(c) {
        if (c === cam) return;
        cam = c;
        paintCam(true);
      }

      // ---------------------------------------------------------- question

      let optBtns = [];
      function paintQuestion() {
        const q = S.q;
        qPrompt.textContent = q.prompt;
        if (qGroup.dataset.round !== String(round)) {
          qGroup.innerHTML = "";
          qGroup.dataset.round = String(round);
          optBtns = q.options.map((o, i) => {
            const b = el("button", { class: "vb-opt", type: "button", role: "radio", "aria-checked": "false" }, [el("span", { class: "dot", "aria-hidden": "true" }), el("span", { class: "txt" })]);
            b.addEventListener("click", () => choose(i));
            b.addEventListener("keydown", (e) => {
              const dd = e.key === "ArrowDown" || e.key === "ArrowRight" ? 1 : e.key === "ArrowUp" || e.key === "ArrowLeft" ? -1 : 0;
              if (!dd || locked) return;
              e.preventDefault();
              const j = (i + dd + optBtns.length) % optBtns.length;
              choose(j);
              optBtns[j].focus();
            });
            qGroup.append(b);
            return b;
          });
        }
        optBtns.forEach((b, i) => {
          const o = q.options[i], on = i === chosen;
          const txt = b.querySelector(".txt");
          txt.innerHTML = "";
          txt.append(document.createTextNode(o.text));
          let label = q.kind === "expr" ? say(o.text) : o.text;
          if (locked) {
            if (i === q.right) {
              const v = q.kind === "expr" ? " · " + f4(prob(S.A.B, o.ev)) : "";
              txt.append(el("span", { class: "res ok", text: "✓ passt" + v }));
              label += ", passt" + v;
            } else if (q.kind === "expr") {
              const same = o.text === "P(" + ineq(o.ev, S.A.n) + ")";
              const t = f4(prob(S.A.B, o.ev)) + (same ? "" : " = P(" + ineq(o.ev, S.A.n) + ")") + (on || i === wrongPick ? " · deine Wahl" : "");
              txt.append(el("span", { class: "res no", text: t }));
              label += ", " + say(t);
            } else if (on || i === wrongPick) {
              txt.append(el("span", { class: "res no", text: "deine Wahl" }));
              label += ", deine Wahl";
            }
          }
          b.setAttribute("aria-label", label);
          b.setAttribute("aria-checked", String(on));
          b.disabled = locked;
          b.tabIndex = (chosen < 0 ? i === 0 : on) ? 0 : -1;
        });
        whyField.readOnly = locked;
        why.hidden = S.mode !== "proof";
      }
      function choose(i) {
        if (locked || i === chosen) return;
        chosen = i;
        paintQuestion();
        ctx.changed();
      }

      function paintRest() {
        const A = S.A;
        ruleEl.hidden = !locked;
        if (locked) ruleEl.innerHTML = "<b>Merksatz.</b> " + LW.esc(rule(A.ask, A.k, A.a, A.b));
        const label = S.mode === "transfer" ? "Noch einmal neue Zahlen" : "Gleiche Falle, neue Zahlen";
        again.innerHTML = ICON_NEW + "<span>" + label + "</span>";
        again.disabled = locked;
        again.setAttribute("aria-label", label + (S.trap && OPS[S.trap.op] ? ", Falle " + OPS[S.trap.op].title : ""));
      }

      function paint(animate) {
        const A = S.A;
        modelEl.textContent = "X ~ B(" + A.n + "; " + fp(A.p) + ") · Balken: P(X = k)";
        modelEl.setAttribute("aria-label", say("X ~ B(" + A.n + "; " + fp(A.p) + ")") + ", Balken: P von X gleich k");
        sidePanel();
        readings();
        paintCam(animate);
        paintQuestion();
        paintRest();
      }

      // Same trap, new numbers: from then on the step asks for the right expression.
      function newNumbers() {
        if (locked) return;
        const A = S.A;
        const op = S.trap ? S.trap.op : MAIN_TRAP[A.ask];
        round += 1;
        P = Object.assign({ dist: "binom", note }, draw(A.ask, op, LW.rng(LW.hash(seedBase + "|draw|" + round)), { n: A.n, p: A.p, k: A.ask === "between" ? undefined : A.k, a: A.ask === "between" ? A.a : undefined }));
        P.transfer = true;
        P.trap = op;
        simSeed = 1;
        build();
        paint(false);
        tell("Neue Zahlen: " + say("X ~ B(" + S.A.n + "; " + fp(S.A.p) + ")") + ". Gesucht ist " + say(askText(S.A.ask, S.A.k, S.A.a, S.A.b)) + ". Wähle den passenden Ausdruck.");
      }

      build();
      paint(false);
      // The chart takes the width of its panel, so it is drawn again when that changes (rotation, split view).
      let lastW = 0;
      if (typeof ResizeObserver === "function") {
        new ResizeObserver(() => {
          const w = Math.round(camPanel.clientWidth);
          if (w && Math.abs(w - lastW) > 2) { lastW = w; if (cam !== "table") paintCam(false); }
        }).observe(camPanel);
      }

      return {
        // No side effects: the runtime evaluates goals at any time; lock() opens the full picture.
        check() {
          const q = S.q, A = S.A;
          if (chosen < 0) return { correct: false, invalid: true, detail: q.kind === "reason" ? "Wähle zuerst eine Erklärung." : "Wähle zuerst einen Ausdruck." };
          if (chosen === q.right) {
            return { correct: true, detail: q.kind === "reason" ? "Genau. " + rule(A.ask, A.k, A.a, A.b) : expr(A.right, A.n) + " = " + f4(A.rv) + ". " + rule(A.ask, A.k, A.a, A.b) };
          }
          if (q.kind === "reason") {
            const d = diffBars(A, S.trap.ev, A.right);
            const ks = !d.only2.length ? d.only1 : !d.only1.length ? d.only2 : null;
            return { correct: false, detail: ks ? "Sieh auf das Schraffierte: Der Unterschied ist genau " + barsText(ks, A.n) + ". Welche Erklärung führt genau dorthin?" : "Vergleiche die beiden Grenzen im Diagramm: Welche Erklärung führt von der durchgezogenen zur gestrichelten?" };
          }
          const o = q.options[chosen];
          return { correct: false, detail: o.text + " = " + f4(prob(A.B, o.ev)) + " gehört zu " + ineq(o.ev, A.n) + "; gefragt ist " + askParts(A.ask, A.k, A.a, A.b).join("") + "." };
        },
        solve() {
          if (chosen >= 0 && chosen !== S.q.right) wrongPick = chosen;
          chosen = S.q.right;
          paintQuestion();
        },
        lock() {
          locked = true;
          cancelAnimationFrame(simAnim);
          paint(false);
        },
        shown() { lastW = Math.round(camPanel.clientWidth); paint(false); },
      };
    },
  });
})();
