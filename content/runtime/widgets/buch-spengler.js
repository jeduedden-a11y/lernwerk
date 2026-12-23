/* Lernwerk widgets for Spengler's Decline of the West.
 *
 *   kulturuhr: Spengler's comparative tables as an instrument. A hill carries the life of a culture through the seasons,
 *              a tree on it sprouts, blooms, bears fruit and dies back; a slider moves through the epochs, and below it every culture shows what Spengler calls "contemporary" at that point.
 *              The entries follow the three tables of volume 1 (edition of 1920), shortened.
 *              params: tafel "geist" | "kunst" | "politik", wahl (true: the table can be switched), k (epoch from 0)
 *              values: k, act: tafel.   goal: { "when": "k == 5", "hints": [{ "when", "text" }], "solve": { "k": 5 } }
 *
 *   ursymbol:  the space of a culture as a place to look into: 0 antique body (the sun walks round a closed temple),
 *              1 Egyptian way (gate after gate), 2 magic cave (light under a gold dome), 3 Faustian infinite space
 *              (arches and stars rush past), 4 Russian plane. It moves for some seconds after a change, then rests.
 *              params: s (start), nur (list of the numbers offered), wahl (false hides the buttons)
 *              values: s
 */
(function () {
  "use strict";
  const LW = window.LW;
  const K = LW.kit;

  // z: index of the season or phase; t: name of the epoch; e: one entry per culture
  const TAFELN = {
    geist: {
      name: "Geist", phasen: ["Frühling", "Sommer", "Herbst", "Winter"], jahr: [1, 2, 3, 4],
      baum: ["keim", "knospe", "bluete", "baum", "baum", "frucht", "frucht", "kahl", "kahl", "kahl"], zeichen: ["statue", "tempel", "kuppel", "dom"],
      kulturen: ["Indien, seit 1500 v. Chr.", "Antike, seit 1100 v. Chr.", "Arabische Kultur, seit 0", "Abendland, seit 900"],
      zeilen: [
        { z: 0, t: "Geburt eines Mythus", e: ["Mythologie des Veda (1500–1200 v. Chr.)", "Olympischer Mythos, Homer (1100–800 v. Chr.)", "Urchristentum, Evangelien (0–300)", "Germanischer Katholizismus, Edda, Gralssage (900–1200)"] },
        { z: 0, t: "Erste Mystik und Metaphysik", e: ["älteste Teile der Veden", "unbekannt", "Plotin, Origenes (3. Jh.)", "Thomas von Aquin, Dante, Meister Eckhart"] },
        { z: 1, t: "Reformation", e: ["Brahmanas, älteste Upanishaden", "Dionysosreligion, Orphiker (7. Jh. v. Chr.)", "Abfall der Monophysiten (449)", "Luther, Zwingli, Calvin (um 1500)"] },
        { z: 1, t: "Neue Mathematik", e: ["verschollen", "Zahl als Größe: Pythagoreer (seit 540 v. Chr.)", "unbestimmte Zahl: Algebra", "Zahl als Funktion: Descartes, Newton, Leibniz (17. Jh.)"] },
        { z: 1, t: "Puritanismus", e: ["Spuren in den Upanishaden", "Pythagoreischer Bund (seit 540 v. Chr.)", "Mohammed, Hedschra 622", "Puritaner, Jansenisten (17. Jh.)"] },
        { z: 2, t: "Aufklärung", e: ["Sutras, Sankhya", "Sophistik, Sokrates, Demokrit (5. Jh. v. Chr.)", "Mutaziliten (8. Jh.)", "Locke, Voltaire, Rousseau"] },
        { z: 2, t: "Die großen Systeme", e: ["Yoga, Vedanta, Nyaya", "Platon, Aristoteles", "Alfarabi, Avicenna", "Goethe, Kant, Hegel"] },
        { z: 3, t: "Materialismus", e: ["Tscharvaka", "Kyniker, Kyrenaiker, Pyrrhon", "Sekten der Abbasidenzeit (9. Jh.)", "Bentham, Feuerbach, Marx, Darwinisten"] },
        { z: 3, t: "Lebensideale ohne Metaphysik", e: ["Sekten der Buddhazeit", "Epikur, Zenon", "früher Sufismus", "Schopenhauer, Nietzsche, Ibsen"] },
        { z: 3, t: "Letzte Weltstimmung", e: ["Buddhismus (seit 500 v. Chr.)", "Stoizismus (seit 200 v. Chr.)", "Fatalismus des Islam (seit 1000)", "ethischer Sozialismus (seit Ende des 19. Jh.)"] },
      ],
    },
    kunst: {
      name: "Kunst", phasen: ["Vorzeit", "Frühzeit", "Spätzeit", "Zivilisation"], jahr: [0, 1, 2, 4],
      baum: ["keim", "knospe", "bluete", "baum", "frucht", "frucht", "kahl", "kahl"], zeichen: ["pyramide", "tempel", "kuppel", "dom"],
      kulturen: ["Ägypten", "Antike", "Arabische Kultur", "Abendland"],
      zeilen: [
        { z: 0, t: "Formen ohne Stil", e: ["Thinitenzeit (3400–3000 v. Chr.)", "kretisch-mykenische Zeit (1600–1100 v. Chr.)", "altsyrisch-arabische Kunst (vor 0)", "Merowinger- und Karolingerzeit (500–900)"] },
        { z: 1, t: "Geburt des Stils", e: ["Pyramidentempel des Alten Reichs", "Dorik, geometrischer Stil", "Kuppelbasilika, Katakombenmalerei", "Romanik, gotische Dome"] },
        { z: 1, t: "Erschöpfung der frühen Form", e: ["Ende des Pyramidenstils (6. Dynastie)", "protokorinthische Tonmalerei", "syrisch-byzantinische Kunst (4./5. Jh.)", "Spätgotik und Renaissance (14./15. Jh.)"] },
        { z: 2, t: "Die großen Meister", e: ["Mittleres Reich, wenig bekannt", "Fresko, ionische Säule (650–400 v. Chr.)", "Mosaik, Hagia Sophia (6. Jh.)", "Ölmalerei von Tizian bis Rembrandt"] },
        { z: 2, t: "Vollendung", e: ["Pylonentempel, Charakterbildnisse (12. Dynastie)", "Plastik von Myron bis Phidias", "Arabeske, maurische Kunst (7./8. Jh.)", "Musik von Bach bis Mozart (18. Jh.)"] },
        { z: 2, t: "Auflösung der großen Form", e: ["Anfang der Hyksoszeit", "Praxiteles, korinthische Säule", "Abbasidenzeit", "Empire, Beethoven, Delacroix"] },
        { z: 3, t: "Modernität", e: ["Hyksoszeit (1788–1580 v. Chr.)", "Hellenismus, Pergamon (300–100 v. Chr.)", "Seldschukenzeit (nach 1000)", "Liszt, Wagner, Impressionismus"] },
        { z: 3, t: "Ende des Formgefühls", e: ["18. Dynastie (1580–1350 v. Chr.)", "Römerzeit (100 v. bis 100 n. Chr.)", "Mongolenzeit (seit 1258)", "leeres Feld in der Tafel"] },
      ],
    },
    politik: {
      name: "Politik", phasen: ["Vorzeit", "Frühzeit", "Spätzeit", "Zivilisation"], jahr: [0, 1, 2, 4],
      baum: ["keim", "knospe", "bluete", "baum", "baum", "frucht", "kahl", "kahl", "kahl"], zeichen: ["pyramide", "tempel", "dom"],
      kulturen: ["Ägypten", "Antike", "Abendland"],
      zeilen: [
        { z: 0, t: "Stämme und Häuptlinge", e: ["Thinitenzeit (3400–3000 v. Chr.)", "spätmykenische Zeit (1600–1200 v. Chr.)", "Frankenzeit, Karl der Große (500–900)"] },
        { z: 1, t: "Lehnsstaat", e: ["4. Dynastie, Macht der Gaufürsten", "homerische Zustände", "deutsche Kaiserzeit, Kreuzzüge"] },
        { z: 1, t: "Zerfall der Lehnsordnung", e: ["erbliche Fürstentümer (6. Dynastie)", "kaum bekannt", "Interregnum, Macht der Vasallen"] },
        { z: 2, t: "Staatenwelt von strenger Form", e: ["Sturz der Feudalfürsten (11. Dynastie)", "Stadtstaat, Tyrannis (650–500 v. Chr.)", "Fronde, Richelieu, Wallenstein, Cromwell"] },
        { z: 2, t: "Absolutismus", e: ["12. Dynastie (2000–1788 v. Chr.)", "Athen unter Perikles (um 450 v. Chr.)", "Versailles, Friedrich II. (um 1700)"] },
        { z: 2, t: "Revolution und Napoleonismus", e: ["Umstürze und Militärregiment (1788–1680 v. Chr.)", "zweite Tyrannis, Alexander (4. Jh. v. Chr.)", "Französische Revolution, Napoleon"] },
        { z: 3, t: "Herrschaft des Geldes", e: ["Hyksoszeit (1788–1580 v. Chr.)", "Hellenismus bis Marius (300–100 v. Chr.)", "Großmächte, Parlamente, Imperialismus (1800–2000)"] },
        { z: 3, t: "Cäsarismus", e: ["18. Dynastie, Thutmosis III. (1580–1350 v. Chr.)", "Sulla bis Domitian (100 v. bis 100 n. Chr.)", "2000–2200 (Spenglers Vorhersage)"] },
        { z: 3, t: "Erstarrung", e: ["19. Dynastie, Ramses II. (1350–1205 v. Chr.)", "Trajan bis Aurelian (100–300)", "nach 2200 (Spenglers Vorhersage)"] },
      ],
    },
  };
  LW.spenglerTafeln = TAFELN;

  const CSS =
    ".ku-stage{max-width:560px;margin:0 auto 6px}" +
    ".ku .ku-ph{font-size:11.5px;fill:color-mix(in srgb,var(--label) 86%,transparent);paint-order:stroke;stroke:color-mix(in srgb,var(--card-solid) 60%,transparent);stroke-width:3px;stroke-linejoin:round}" +
    ".ku .ku-ph.on{fill:var(--label);font-weight:750}" +
    ".ku-ep{font-weight:700;font-size:1.06em;margin:4px 0 8px}" +
    ".ku-ep span{font-weight:500;font-size:.86em;color:color-mix(in srgb,var(--label) 72%,transparent)}" +
    ".ku-list{display:grid;gap:6px;margin-top:4px}" +
    ".ku-row{display:grid;grid-template-columns:34px minmax(5.8em,.8fr) 1.6fr;align-items:center;gap:10px;padding:7px 12px 7px 9px;border-radius:14px;background:var(--fill);font-size:.92em;line-height:1.32}" +
    ".ku-row svg{width:34px;height:34px;display:block}" +
    ".ku-row .c{font-weight:650}.ku-row .c small{display:block;font-weight:400;font-size:.84em;color:color-mix(in srgb,var(--label) 72%,transparent)}" +
    ".ku-row.wir{background:var(--accent-soft)}" +
    ".ku-neu{animation:ku-neu .42s cubic-bezier(.2,.9,.3,1) both}" +
    "@keyframes ku-neu{from{opacity:0;transform:translateY(7px)}to{opacity:1;transform:none}}" +
    ".lw-reduce-motion .ku-neu{animation:none}" +
    ".us-stage{max-width:560px;margin:0 auto 10px}" +
    ".us-sky{background:linear-gradient(180deg,#bfe0fb,#fdf6e6 62%,#f1dfbd)}" +
    ".us-sky.r1{background:linear-gradient(180deg,#f6b169,#ffe7bd 55%,#e4b878)}" +
    ".us-sky.r2{background:radial-gradient(circle at 50% 20%,#a9702c,#4b2b1c 48%,#17101a)}" +
    ".us-sky.r3{background:linear-gradient(180deg,#0a0e24,#1c2a5c 60%,#3a4a86)}" +
    ".us-sky.r4{background:linear-gradient(180deg,#a9c4d8,#f3ead9 58%,#e9dcae)}" +
    "@media (prefers-color-scheme:dark){:root:not([data-theme=light]) .us-sky.r0{background:linear-gradient(180deg,#1f3a5c,#3b3a44 62%,#463a27)}:root:not([data-theme=light]) .us-sky.r1{background:linear-gradient(180deg,#5a3115,#4c3a22 55%,#33220f)}:root:not([data-theme=light]) .us-sky.r4{background:linear-gradient(180deg,#22323f,#3b3a34 58%,#343017)}}" +
    ":root[data-theme=dark] .us-sky.r0{background:linear-gradient(180deg,#1f3a5c,#3b3a44 62%,#463a27)}:root[data-theme=dark] .us-sky.r1{background:linear-gradient(180deg,#5a3115,#4c3a22 55%,#33220f)}:root[data-theme=dark] .us-sky.r4{background:linear-gradient(180deg,#22323f,#3b3a34 58%,#343017)}";

  function style() {
    LW.schaubildStyle();
    if (document.getElementById("lw-ku-style")) return;
    const st = document.createElement("style");
    st.id = "lw-ku-style";
    st.textContent = CSS;
    document.head.append(st);
  }
  let uid = 0;
  const calm = () => !!(LW.reduceMotion && LW.reduceMotion());

  /** Runs tick(seconds, rest 1…0) for dur seconds after wake() and then stops; does nothing with reduced motion. */
  function life(svg, dur, tick) {
    let raf = 0, t0 = 0;
    const step = (now) => {
      raf = 0;
      if (!svg.isConnected) return;
      const t = (now - t0) / 1000;
      tick(Math.min(t, dur), Math.max(0, Math.min(1, (dur - t) / 1.6)));
      if (t < dur) raf = requestAnimationFrame(step);
    };
    return () => { if (calm()) return; t0 = performance.now(); if (!raf) raf = requestAnimationFrame(step); };
  }
  function gradient(defs, id, stops, attrs, radial) {
    const g = K.svg(radial ? "radialGradient" : "linearGradient", Object.assign({ id }, radial ? {} : { x1: 0, y1: 0, x2: 0, y2: 1 }, attrs || {}), defs);
    stops.forEach(([o, c, a]) => K.svg("stop", { offset: o, style: "stop-color:" + c + ";stop-opacity:" + (a == null ? 1 : a) }, g));
    return "url(#" + id + ")";
  }

  LW.widget("kulturuhr", {
    mount(host, p, ctx) {
      style();
      let tafel = TAFELN[p.tafel] ? p.tafel : "geist", k = p.k || 0, locked = false, seg = null;
      if (p.wahl) seg = K.segmented(host, Object.keys(TAFELN).map((id) => ({ id, label: TAFELN[id].name })), tafel, (id) => { if (locked) { seg.set(tafel); return; } tafel = id; k = K.clamp(k, 0, TAFELN[id].zeilen.length - 1); build(); ctx.changed(); });
      const W = 360, H = 212, X0 = 14, X1 = W - 14, FUSS = 184, id = "ku" + ++uid;
      const SKY = ["daemmer", "fruehling", "sommer", "herbst", "winter"], TON = ["var(--label-2)", "var(--green)", "var(--green)", "var(--orange)", "var(--label-2)"];
      const stage = LW.el("div", { class: "sb-stage ku-stage" });
      const skies = SKY.map((n) => { const d = LW.el("div", { class: "sb-sky " + n }); stage.append(d); return d; });
      host.append(stage);
      const svg = K.root(stage, W, H, "Lebenslauf einer Kultur nach Spengler: ein Hügel durch die Jahreszeiten, auf ihm ein Baum, der keimt, blüht, Früchte trägt und kahl wird");
      svg.setAttribute("class", "sb ku");
      const defs = K.svg("defs", null, svg);
      const glow = gradient(defs, id + "g", [[0, "var(--sb-glow)", 0.95], [0.4, "var(--sb-glow)", 0.36], [1, "var(--sb-glow)", 0]], null, true);
      const erde = gradient(defs, id + "e", [[0, "color-mix(in srgb,var(--accent) 34%,var(--card-solid))", 0.96], [1, "color-mix(in srgb,var(--accent) 12%,var(--card-solid))", 0.9]]);
      const sun = K.svg("g", null, svg);
      K.svg("circle", { r: 58, fill: glow }, sun);
      K.svg("circle", { r: 11, fill: "color-mix(in srgb,var(--sb-glow) 72%,#fff)", stroke: "var(--sb-gold)", "stroke-width": 1.4 }, sun);
      let far = "M-6," + FUSS;
      for (let x = -6; x <= W + 6; x += 10) far += " L" + x + "," + (128 - Math.sin(x / 41 + 1) * 11 - Math.sin(x / 17) * 4).toFixed(1);
      K.svg("path", { d: far + " V" + FUSS + " Z", fill: "color-mix(in srgb,var(--accent) 16%,var(--card-solid))", opacity: 0.55 }, svg);
      const g = K.svg("g", null, svg);
      const tree = K.svg("g", null, svg);
      const air = K.svg("g", { "aria-hidden": "true" }, svg);
      const flakes = [];
      for (let i = 0; i < 26; i++) { const r = (q) => Math.abs(Math.sin(i * q + q)) % 1; flakes.push({ x: r(12.9) * W, y: r(78.2) * 150, v: 14 + r(31.7) * 20, w: r(5.3) * 6, r: 1.4 + r(9.1) * 1.8, el: K.svg("ellipse", { cx: 0, cy: 0, opacity: 0 }, air) }); }
      const holder = LW.el("div");
      const ep = LW.el("div", { class: "ku-ep", "aria-live": "polite" });
      const rows = LW.el("div", { class: "ku-list" });
      host.append(holder, ep, rows);
      let slider = null, labels = [], trees = [], shown = "", dots = [], done = null;
      const n = () => TAFELN[tafel].zeilen.length;
      const xOf = (i) => X0 + ((i + 0.5) / n()) * (X1 - X0);
      // rises quickly, blooms shortly before the last phase, then sinks and levels out
      const yOf = (x) => { const u = (x - X0) / (X1 - X0); return 166 - 66 * Math.exp(-Math.pow((u - 0.5) / (u < 0.5 ? 0.27 : 0.3), 2)) - 7 * u; };

      function build() {
        const T = TAFELN[tafel];
        K.clear(g); K.clear(tree);
        labels = []; shown = "";
        let d = "M-6," + FUSS;
        for (let x = -6; x <= W + 6; x += 4) d += " L" + x + "," + yOf(K.clamp(x, X0, X1)).toFixed(1);
        K.svg("path", { d: d + " V" + FUSS + " Z", fill: erde }, g);
        K.svg("rect", { x: -6, y: FUSS, width: W + 12, height: H, fill: "color-mix(in srgb,var(--accent) 14%,var(--card-solid))", opacity: 0.9 }, g);
        T.phasen.forEach((name, z) => {
          const idx = T.zeilen.map((r, i) => i).filter((i) => T.zeilen[i].z === z);
          if (!idx.length) return;
          const a = X0 + (idx[0] / n()) * (X1 - X0), b = X0 + ((idx[idx.length - 1] + 1) / n()) * (X1 - X0);
          if (z) K.svg("line", { x1: a, y1: yOf(a) + 3, x2: a, y2: H - 8, stroke: "var(--label-2)", "stroke-width": 1, "stroke-opacity": 0.5, "stroke-dasharray": "2 4" }, g);
          labels.push({ z, el: K.text(g, (a + b) / 2, 199, name, "ku-ph") });
        });
        let c = "";
        for (let x = X0; x <= X1; x += 4) c += (c ? " L" : "M") + x + "," + yOf(x).toFixed(1);
        K.svg("path", { d: c, fill: "none", stroke: "var(--label-2)", "stroke-opacity": 0.55, "stroke-width": 2, "stroke-linecap": "round" }, g);
        done = K.svg("path", { d: c, fill: "none", stroke: "var(--sb-gold)", "stroke-width": 3.4, "stroke-linecap": "round", "stroke-linejoin": "round" }, g);
        done.len = done.getTotalLength ? done.getTotalLength() : 400;
        dots = T.zeilen.map((r, i) => K.svg("circle", { cx: xOf(i), cy: yOf(xOf(i)), r: 3.2, fill: "var(--card-solid)", stroke: "var(--sb-gold)", "stroke-width": 1.6 }, g));
        trees = T.zeilen.map((r, i) => {
          const q = K.svg("g", null, tree), z = T.jahr[r.z];
          const obst = T.baum[i] === "frucht";
          LW.formen.zeichne(q, obst ? "baum" : T.baum[i], 0, -27, 58, T.baum[i] === "bluete" ? "var(--red)" : TON[z]);
          if (obst) [[-13, -38], [3, -46], [13, -32], [-2, -31]].forEach(([x, y]) => LW.formen.zeichne(q, "apfel", x, y, 12, "var(--red)"));
          return q;
        });
        holder.innerHTML = "";
        slider = K.slider(holder, { label: "Epoche", aria: "Epoche im Lebenslauf der Kultur", min: 0, max: n() - 1, step: 1, value: Math.round(k), format: (v) => Math.round(v) + 1 + " von " + n(),
          onInput: (v) => { if (locked) { slider.set(Math.round(k)); return; } k = v; paint(); ctx.changed(); } });
        if (locked) slider.disable(true);
        paint();
      }
      /** What falls through the air: petals, light, leaves, snow. */
      function weather(t, rest) {
        const T = TAFELN[tafel], i = K.clamp(Math.round(k), 0, n() - 1), z = T.jahr[T.zeilen[i].z];
        flakes.forEach((f) => {
          const up = z === 2 ? -0.35 : 1, y = (((f.y + f.v * t * up) % 160) + 160) % 160, x = f.x + Math.sin(t * 0.9 + f.w) * (z === 4 ? 6 : 11);
          f.el.setAttribute("transform", "translate(" + x.toFixed(1) + "," + y.toFixed(1) + ") rotate(" + ((t * 50 + f.w * 60) % 360).toFixed(0) + ")");
          f.el.setAttribute("rx", z === 4 || z === 2 ? f.r : f.r * 1.5); f.el.setAttribute("ry", z === 4 || z === 2 ? f.r : f.r * 0.8);
          f.el.setAttribute("fill", ["#fff", "#ff9db0", "var(--sb-glow)", "var(--orange)", "#fff"][z]);
          f.el.setAttribute("stroke", z === 4 ? "rgba(90,110,140,.35)" : "none");
          f.el.setAttribute("opacity", z ? (0.35 + 0.55 * rest).toFixed(2) : 0);
        });
        const s = 1 + Math.sin(t * 2.4) * 0.05 * rest;
        sun.firstChild.setAttribute("transform", "scale(" + s.toFixed(3) + ")");
        tree.lastSway = Math.sin(t * 1.7) * 2.4 * rest;
        place();
      }
      function place() {
        const x = xOf(K.clamp(k, 0, n() - 1));
        tree.setAttribute("transform", "translate(" + x.toFixed(1) + "," + (yOf(x) + 1).toFixed(1) + ") rotate(" + (tree.lastSway || 0).toFixed(2) + ")");
      }
      const wake = life(svg, 8, weather);
      function paint() {
        const T = TAFELN[tafel], kk = K.clamp(k, 0, n() - 1), i = Math.round(kk), r = T.zeilen[i];
        const x = xOf(kk), u = (x - X0) / (X1 - X0);
        place();
        trees.forEach((q, j) => { const o = K.clamp(1 - Math.abs(kk - j), 0, 1); q.setAttribute("opacity", o.toFixed(3)); q.setAttribute("visibility", o < 0.02 ? "hidden" : "visible"); q.setAttribute("transform", "scale(" + (0.8 + 0.2 * o).toFixed(3) + ")"); });
        sun.setAttribute("transform", "translate(" + (24 + u * 312).toFixed(1) + "," + (112 - Math.sin(Math.PI * (0.08 + u * 0.86)) * 84).toFixed(1) + ")");
        done.setAttribute("stroke-dasharray", (done.len * u).toFixed(1) + " " + done.len * 2);
        dots.forEach((q, j) => q.setAttribute("fill", j <= i ? "var(--sb-gold)" : "var(--card-solid)"));
        // the sky of the season, blended while the slider or the film glides
        const i0 = Math.floor(kk), f = kk - i0, z0 = T.jahr[T.zeilen[i0].z], z1 = T.jahr[T.zeilen[Math.min(n() - 1, i0 + 1)].z];
        skies.forEach((d, z) => { const o = z === z0 ? 1 : z === z1 ? f : 0; d.style.opacity = o; d.style.zIndex = z === z1 && z1 !== z0 ? 0 : -1; d.style.visibility = o < 0.01 ? "hidden" : "visible"; });
        labels.forEach((l) => l.el.setAttribute("class", "ku-ph" + (l.z === r.z ? " on" : "")));
        if (slider) slider.set(i);
        if (shown === tafel + i) return;
        const fresh = shown !== "";
        shown = tafel + i;
        if (calm() || !window.requestAnimationFrame) weather(0, 0); else { weather(0, 1); wake(); }
        ep.innerHTML = "<span>" + LW.esc(T.phasen[r.z]) + " · </span>" + LW.esc(r.t);
        rows.innerHTML = "";
        T.kulturen.forEach((c, j) => {
          const cut = c.indexOf(", ");
          const name = LW.el("div", { class: "c", text: cut > 0 ? c.slice(0, cut) : c });
          if (cut > 0) name.append(LW.el("small", { text: c.slice(cut + 2) }));
          const wir = j === T.kulturen.length - 1, sign = K.svg("svg", { viewBox: "0 0 48 48", "aria-hidden": "true" });
          LW.formen.zeichne(sign, T.zeichen[j], 24, 24, 44, wir ? "var(--accent)" : "var(--label-2)");
          const text = LW.el("div", { text: r.e[j] });
          if (fresh) { text.className = "ku-neu"; text.style.animationDelay = j * 55 + "ms"; }
          rows.append(LW.el("div", { class: "ku-row" + (wir ? " wir" : "") }, [sign, name, text]));
        });
      }
      build();
      return {
        check(goal) {
          const s = { k: Math.round(k) };
          let ok = false;
          try { ok = !!LW.expr(goal.when || "0")(s); } catch (e) { ok = false; }
          if (ok) return { correct: true };
          for (const h of goal.hints || []) { try { if (LW.expr(h.when)(s)) return { correct: false, detail: h.text }; } catch (e) { /* ignore */ } }
          return { correct: false, detail: goal.message || null };
        },
        solve(goal) { if (goal && goal.solve && goal.solve.k != null) { k = goal.solve.k; paint(); } },
        getVar: (v) => (v === "k" ? k : NaN),
        setVar(name, v) { if (name === "k") { k = v; paint(); } },
        act(name, v) { if (name === "tafel" && TAFELN[v]) { tafel = v; if (seg) seg.set(v); k = K.clamp(k, 0, n() - 1); build(); } },
        lock() { locked = true; if (slider) slider.disable(true); },
      };
    },
  });

  // ---------------------------------------------------------------- the space of a culture
  const RAUM = [
    { n: "Antike", u: "der stoffliche Einzelkörper", md: "Wirklich ist, was begrenzt, nah und greifbar dasteht: die Statue, der Tempel, den man mit einem Blick umfasst, die Polis. Der leere Raum dazwischen zählt nicht." },
    { n: "Ägypten", u: "der Weg", md: "Alles liegt an einer Richtung: Die Tempelachse führt durch immer engere Räume zur Kammer. Tiefe ist erstarrte Zeit, das Leben ein Gang zum Totengericht." },
    { n: "Arabische Kultur", u: "die Welthöhle", md: "Die Welt ist ein umschlossener Raum, in den Licht von oben einfällt. Kuppel, Goldgrund und Mosaik lösen die Wand auf; Geist und Finsternis ringen darin miteinander." },
    { n: "Abendland", u: "der unendliche Raum", md: "Alles drängt über die Grenze hinaus: der gotische Dom, die Perspektive, die Fuge, das Fernrohr, die Funktion. Der Körper ist nur ein Punkt im Raum." },
    { n: "Russland", u: "die endlose Ebene", md: "Eine Kultur, die Spengler erst erwartet: kein Aufwärts, kein Vordringen, sondern Ausbreitung bis zum Horizont, in der das Ich im »Wir« aufgeht." },
  ];

  /** Draws space number s into g and returns tick(t, rest), which moves it. Everything ends where it began. */
  function draw(g, s, defs, id) {
    const F = LW.formen, mixed = (c, pc) => "color-mix(in srgb," + c + " " + pc + "%,var(--card-solid))";
    const P = (d, a, to) => K.svg("path", Object.assign({ d, fill: "none", "stroke-linecap": "round", "stroke-linejoin": "round" }, a), to || g);
    const figur = (x, y, h, pose, col, to) => {
      const f = K.svg("g", { transform: "translate(" + x + "," + y + ") scale(" + h / 100 + ")" }, to || g), q = F.figurPfade(F.mixPose(pose, pose, 0)), line = "color-mix(in srgb," + col + " 60%,#1a1206)";
      P(q.armL, { stroke: mixed(col, 70), "stroke-width": 7 }, f); P(q.robe, { fill: mixed(col, 62), stroke: line, "stroke-width": 2 }, f); P(q.armR, { stroke: mixed(col, 70), "stroke-width": 7 }, f);
      K.svg("circle", { cx: q.kopf[0], cy: q.kopf[1], r: 9.6, fill: mixed(col, 26), stroke: line, "stroke-width": 2 }, f);
      return f;
    };
    const ease = (t, d) => 1 - Math.pow(1 - Math.min(1, t / d), 3);

    if (s === 0) {
      // a temple in full daylight: closed, whole, seen with one glance; the sun crosses, the shadow turns round the body
      const stein = gradient(defs, id + "s", [[0, "#fffaf0"], [1, "#e7d3ac"]]), saeule = gradient(defs, id + "c", [[0, "#cdb485"], [0.32, "#fff9ec"], [1, "#b99b66"]], { x1: 0, y1: 0, x2: 1, y2: 0 });
      const glow = gradient(defs, id + "g", [[0, "#ffd873", 0.95], [0.4, "#ffd873", 0.35], [1, "#ffd873", 0]], null, true);
      const sun = K.svg("circle", { cx: 74, cy: 44, r: 60, fill: glow }, g), disc = K.svg("circle", { cx: 74, cy: 44, r: 10, fill: "#fff3cf" }, g);
      K.svg("rect", { x: 0, y: 150, width: 360, height: 26, fill: "#5aa9d6", opacity: 0.55 }, g);
      P("M0,168 Q90,156 180,166 T360,162 V230 H0 Z", { fill: "#d9c08a" });
      const shade = K.svg("path", { fill: "#3b2a10", opacity: 0.26 }, g);
      const st = { stroke: "#7a5c2e", "stroke-width": 1.4 };
      P("M66,194 H294 V204 H66 Z M74,185 H286 V194 H74 Z M82,176 H278 V185 H82 Z", Object.assign({ fill: stein }, st));
      K.svg("rect", { x: 92, y: 88, width: 176, height: 88, fill: "#6d4f2a", opacity: 0.55 }, g);
      F.zeichne(g, "statue", 180, 142, 66, "#b57a12");
      for (let i = 0; i < 6; i++) {
        const x = 92 + i * 32.6;
        P("M" + x + ",96 H" + (x + 13) + " L" + (x + 14.6) + ",176 H" + (x - 1.6) + " Z", Object.assign({ fill: saeule }, st));
        P("M" + (x - 4) + ",88 H" + (x + 17) + " L" + (x + 13) + ",96 H" + x + " Z", Object.assign({ fill: stein }, st));
        [4, 6.5, 9].forEach((q) => P("M" + (x + q) + ",99 V173", { stroke: "#7a5c2e", "stroke-width": 0.6, "stroke-opacity": 0.55 }));
      }
      P("M80,76 H280 V88 H80 Z M74,76 L180,34 L286,76 Z", Object.assign({ fill: stein }, st));
      P("M100,70 L180,40 L260,70 Z", { fill: "#c9793f", "fill-opacity": 0.4 });
      F.zeichne(g, "sonne", 180, 60, 18, "#b57a12");
      figur(318, 206, 44, "steht", "#3f6ea8"); figur(338, 208, 41, "zeigt", "#b5533c").setAttribute("transform", "translate(340,208) scale(-.41,.41)");
      const contour = P("M56,212 V92 L180,20 L304,92 V212 Z", { stroke: "#b57a12", "stroke-width": 1.8, "stroke-dasharray": "3 7" });
      return (t, rest) => {
        const q = 0.5 - 0.5 * Math.cos((ease(t, 7.5) * Math.PI) * 2), x = 74 + q * 212, y = 44 - Math.sin(q * Math.PI) * 14;
        [sun, disc].forEach((c) => { c.setAttribute("cx", x.toFixed(1)); c.setAttribute("cy", y.toFixed(1)); });
        const dx = (180 - x) * 0.62;
        shade.setAttribute("d", "M66,204 H294 L" + (286 + dx).toFixed(1) + ",222 H" + (74 + dx).toFixed(1) + " Z");
        contour.setAttribute("stroke-opacity", (0.75 + 0.25 * Math.sin(t * 2.2) * rest).toFixed(2));
      };
    }
    if (s === 1) {
      // one axis: the visitor walks through gate after gate, each lower and darker, towards the chamber
      const vx = 180, vy = 112, R = 0.66, n = 7;
      const glow = gradient(defs, id + "g", [[0, "#ffd873", 1], [0.4, "#ffb84d", 0.5], [1, "#ffb84d", 0]], null, true);
      K.svg("rect", { x: 0, y: 0, width: 360, height: 230, fill: "#c98a3f", opacity: 0.18 }, g);
      const gates = [];
      for (let i = 0; i < n; i++) {
        const q = K.svg("g", null, g);
        P("M-250,-160 H250 V110 H-250 Z M-104,-60 V110 H104 V-60 Z", { fill: "color-mix(in srgb,#e9bd78 " + 100 + "%,#3a2008)", "fill-rule": "evenodd", stroke: "#6d3f12", "stroke-width": 2 }, q);
        P("M-104,-60 H104 V-78 H-104 Z", { fill: "#d08a35", stroke: "#6d3f12", "stroke-width": 2 }, q);
        K.svg("circle", { cx: 0, cy: -69, r: 7, fill: "#ffdf8f", stroke: "#6d3f12", "stroke-width": 1.6 }, q);
        P("M-10,-69 Q-30,-79 -48,-68 M10,-69 Q30,-79 48,-68", { stroke: "#6d3f12", "stroke-width": 2.4 }, q);
        [-1, 1].forEach((d) => {
          const c = K.svg("g", { transform: "translate(" + d * 152 + ",0)" }, q);
          P("M-19,110 L-15,-36 Q-26,-52 -20,-62 H20 Q26,-52 15,-36 L19,110 Z", { fill: "#f0cd92", stroke: "#6d3f12", "stroke-width": 2 }, c);
          for (let r = 0; r < 5; r++) F.zeichne(c, ["auge", "vogel", "sonne", "herz", "weizen"][(r + i) % 5], 0, -18 + r * 24, 16, "#8a4d14");
        });
        const dark = K.svg("rect", { x: -250, y: -160, width: 500, height: 270, fill: "#241204" }, q);
        gates.unshift({ q, dark, i });
      }
      gates.sort((a, b) => b.i - a.i).forEach((o) => g.append(o.q));
      const chamber = K.svg("g", null); g.insertBefore(chamber, gates[0].q);
      K.svg("rect", { x: 130, y: 70, width: 100, height: 84, fill: "#241204" }, chamber);
      const light = K.svg("circle", { cx: vx, cy: vy + 1, r: 30, fill: glow }, g);
      F.zeichne(g, "statue", vx, vy + 1, 13, "#ffd873");
      const floor = P("M150,230 L176,121 H184 L210,230 Z", { fill: "#ffdf9c", opacity: 0.42 });
      const man = figur(180, 214, 58, "steht", "#7a3f1a");
      const place = (ph) => gates.forEach((o) => {
        const e = o.i - ph, f = Math.pow(R, e) * 1.42;
        o.q.setAttribute("transform", "translate(" + vx + "," + vy + ") scale(" + f.toFixed(4) + ")");
        o.dark.setAttribute("opacity", Math.max(0, Math.min(0.72, 0.15 * e)).toFixed(3));
        o.q.setAttribute("opacity", K.clamp((n - 1 - e) * 1.2, 0, 1).toFixed(2));
      });
      place(0);
      return (t, rest) => {
        const run = ease(t, 7) * 3, ph = run % 1; // three gates further, then the same picture again
        place(run >= 2.999 ? 0 : ph);
        man.setAttribute("transform", "translate(" + (180 + Math.sin(t * 6) * 1.4 * rest).toFixed(1) + "," + (214 - Math.abs(Math.sin(t * 6)) * 2 * rest).toFixed(1) + ") scale(.58)");
        light.setAttribute("r", (30 + Math.sin(t * 3) * 3 * rest).toFixed(1));
        floor.setAttribute("opacity", (0.42 + 0.1 * Math.sin(t * 3) * rest).toFixed(2));
      };
    }
    if (s === 2) {
      // a vault that closes the world: gold ground, light falling in from above, a small praying figure
      const gold = gradient(defs, id + "k", [[0, "#ffdf8a"], [0.35, "#c98a2b"], [1, "#4a2a12"]], { cx: 0.5, cy: 0.12, r: 0.95 }, true);
      const beam = gradient(defs, id + "b", [[0, "#fff3c9", 0.95], [1, "#ffe08a", 0.05]]), glow = gradient(defs, id + "g", [[0, "#fff1bf", 1], [0.4, "#ffd873", 0.45], [1, "#ffd873", 0]], null, true);
      P("M26,212 V128 A154,116 0 0 1 334,128 V212 Z", { fill: gold, stroke: "#2a170a", "stroke-width": 2.4 });
      for (let i = 1; i < 12; i++) { const a = Math.PI * (i / 12); P("M180,14 Q" + (180 - Math.cos(a) * 92) + "," + (62 - Math.sin(a) * 30) + " " + (180 - Math.cos(a) * 152) + "," + (132 - Math.sin(a) * 14), { stroke: "#7a4a16", "stroke-width": 1, "stroke-opacity": 0.55 }); }
      const bits = [];
      for (let r = 0; r < 6; r++) for (let i = 0; i < 26; i++) {
        const a = Math.PI * (0.05 + 0.9 * (i / 25)), q = 1 - r * 0.075;
        bits.push(K.svg("rect", { x: (180 - Math.cos(a) * 146 * q - 2).toFixed(1), y: (134 - Math.sin(a) * 110 * q - 2).toFixed(1), width: 4, height: 4, rx: 0.8, fill: ["#fff0b8", "#ffcf5e", "#5fb3c4", "#d8694a", "#ffe08a"][(i * 3 + r * 7) % 5], opacity: 0.75 }, g));
      }
      for (let i = 0; i < 9; i++) { const x = 52 + i * 32; P("M" + (x - 12) + ",212 V172 A12,14 0 0 1 " + (x + 12) + ",172 V212 Z", { fill: "#2a170a", "fill-opacity": 0.72, stroke: "#e5b252", "stroke-width": 1.5 }); }
      const ray = P("M168,18 H192 L254,214 H106 Z", { fill: beam, opacity: 0.62 });
      K.svg("circle", { cx: 180, cy: 20, r: 34, fill: glow }, g); K.svg("circle", { cx: 180, cy: 20, r: 9, fill: "#fffbe9", stroke: "#e5b252", "stroke-width": 2 }, g);
      K.svg("ellipse", { cx: 180, cy: 212, rx: 78, ry: 9, fill: "#ffe08a", opacity: 0.5 }, g);
      figur(180, 214, 56, "hoch", "#c98a2b");
      const dust = []; for (let i = 0; i < 14; i++) dust.push(K.svg("circle", { r: 1.3, fill: "#fff6d8", opacity: 0 }, g));
      return (t, rest) => {
        bits.forEach((b, i) => b.setAttribute("opacity", (0.72 + 0.28 * Math.sin(t * 2.6 + i * 1.9) * rest).toFixed(2)));
        ray.setAttribute("transform", "rotate(" + (Math.sin(t * 0.8) * 2.6 * rest).toFixed(2) + " 180 18)");
        dust.forEach((c, i) => { const q = (t * 0.09 + i / 14) % 1; c.setAttribute("cx", (180 + Math.sin(i * 7.3) * 58 * q).toFixed(1)); c.setAttribute("cy", (26 + q * 176).toFixed(1)); c.setAttribute("opacity", (0.8 * rest).toFixed(2)); });
      };
    }
    if (s === 3) {
      // pointed arches rush outwards past the eye, stars stream from the depth, nothing has a last wall
      const vx = 180, vy = 104, n = 6, R = 0.62;
      const glow = gradient(defs, id + "g", [[0, "#fff", 1], [0.25, "#cfe0ff", 0.7], [1, "#7fa0ff", 0]], null, true);
      const stars = [];
      for (let i = 0; i < 70; i++) { const a = i * 2.39996, r = 16 + ((i * 53) % 100) * 2.3; stars.push({ a, r, el: K.svg("circle", { fill: "#fff" }, g) }); }
      K.svg("circle", { cx: vx, cy: vy, r: 66, fill: glow }, g);
      const arches = [];
      for (let i = 0; i < n; i++) {
        const q = K.svg("g", null, g), d = "M-124,96 V-14 Q-124,-84 0,-112 Q124,-84 124,-14 V96";
        P(d, { stroke: "#0a0e24", "stroke-width": 15, "stroke-opacity": 0.55 }, q); P(d, { stroke: "#b9c8f2", "stroke-width": 8 }, q); P(d, { stroke: "#f3f6ff", "stroke-width": 2 }, q);
        P("M-124,-14 Q-60,-20 0,-112 Q60,-20 124,-14", { stroke: "#8fa4dc", "stroke-width": 2.4 }, q);
        arches.push({ i, q });
      }
      arches.slice().reverse().forEach((o) => g.append(o.q));
      const floor = P("M20,230 L172,118 H188 L340,230 Z", { fill: "#dfe8ff", opacity: 0.2 });
      P("M96,230 L176,118 M264,230 L184,118 M180,230 V118", { stroke: "#cfe0ff", "stroke-opacity": 0.4, "stroke-width": 1 });
      figur(180, 220, 46, "hoch", "#5c78c9");
      const draw2 = (ph, far) => {
        arches.forEach((o) => { const e = o.i - ph, f = Math.pow(R, e) * 1.18; o.q.setAttribute("transform", "translate(" + vx + "," + vy + ") scale(" + f.toFixed(4) + ")"); o.q.setAttribute("opacity", (K.clamp(n - 1 - e, 0, 1) * K.clamp(1.15 - e * 0.12, 0, 1) * K.clamp(1.6 + e * 1.6, 0, 1)).toFixed(2)); });
        stars.forEach((c) => { const r = 12 + ((c.r - 12 + far) % 236); c.el.setAttribute("cx", (vx + Math.cos(c.a) * r).toFixed(1)); c.el.setAttribute("cy", (vy + Math.sin(c.a) * r * 0.8).toFixed(1)); c.el.setAttribute("r", (0.5 + r / 150).toFixed(2)); c.el.setAttribute("opacity", K.clamp(r / 90, 0.15, 0.95).toFixed(2)); });
      };
      draw2(0, 0);
      return (t, rest) => { const run = ease(t, 7.5) * 4; draw2(run >= 3.999 ? 0 : run % 1, run * 59); floor.setAttribute("opacity", (0.2 + 0.06 * Math.sin(t * 2) * rest).toFixed(2)); };
    }
    // a horizon and nothing that rises above it; people side by side, wind over the grass
    const feld = gradient(defs, id + "f", [[0, "#d8c26a"], [1, "#8f7a2e"]]), glow = gradient(defs, id + "g", [[0, "#fff1c4", 0.9], [1, "#fff1c4", 0]], null, true);
    K.svg("ellipse", { cx: 180, cy: 122, rx: 230, ry: 40, fill: glow }, g);
    const clouds = [[70, 40, 74], [210, 26, 96], [310, 58, 66]].map(([x, y, w]) => { const q = K.svg("g", null, g); F.zeichne(q, "wolke", 0, 0, w, "#8fa6b8"); return { x, y, q }; });
    K.svg("rect", { x: 0, y: 124, width: 360, height: 110, fill: feld }, g);
    P("M0,124 H360", { stroke: "#6b5a1f", "stroke-width": 1.4 });
    P("M120,230 Q176,164 172,124 H178 Q190,164 170,230 Z", { fill: "#efe0a8", opacity: 0.85 });
    const crowd = []; for (let i = 0; i < 15; i++) crowd.push(figur(26 + i * 22, 146 + (i % 2) * 2, 30, "reicht", ["#a8513a", "#4f7a9a", "#7a6a3a"][i % 3]));
    const grass = []; for (let i = 0; i < 66; i++) { const x = (i * 47) % 360, y = 158 + ((i * 29) % 70); if (Math.abs(x - 160) < 28) continue; grass.push({ x, y, el: P("", { stroke: "#5f5118", "stroke-width": 1.1 }) }); }
    return (t, rest) => {
      clouds.forEach((c, i) => c.q.setAttribute("transform", "translate(" + (c.x + Math.sin(t * 0.35 + i) * 14 * (0.2 + 0.8 * rest)).toFixed(1) + "," + c.y + ")"));
      grass.forEach((b) => { const q = Math.sin(t * 2.2 - b.x / 42) * 5 * rest + 2.5, h = 5 + (b.y - 150) * 0.16; b.el.setAttribute("d", "M" + b.x + "," + b.y + " q" + (q * 0.3).toFixed(1) + "," + (-h * 0.6).toFixed(1) + " " + q.toFixed(1) + "," + (-h).toFixed(1)); });
    };
  }

  LW.widget("ursymbol", {
    mount(host, p, ctx) {
      style();
      const nur = p.nur || [0, 1, 2, 3], W = 360, H = 224, id = "us" + ++uid;
      let s = p.s != null ? p.s : nur[0], locked = false, now = -1;
      const stage = LW.el("div", { class: "sb-stage us-stage" });
      const skies = nur.map((i) => { const d = LW.el("div", { class: "sb-sky us-sky r" + i }); stage.append(d); return d; });
      host.append(stage);
      const svg = K.root(stage, W, H, "Der Raum einer Kultur");
      svg.setAttribute("class", "sb us");
      const defs = K.svg("defs", null, svg);
      const sheets = nur.map((i) => { const g = K.svg("g", null, svg), tick = draw(g, i, defs, id + "r" + i); tick(0, 0); return { i, g, tick }; });
      const wake = life(svg, 9, (t, rest) => { const q = sheets.find((x) => x.i === now); if (q) q.tick(t, rest); });
      const seg = p.wahl === false ? null : K.segmented(host, nur.map((i) => ({ id: i, label: RAUM[i].n.replace("Arabische Kultur", "Arabien") })), s, (id) => { if (locked) { seg.set(Math.round(s)); return; } s = id; paint(); ctx.changed(); });
      const info = LW.el("div", { class: "sb-info lw-md", "aria-live": "polite" });
      host.append(info);
      function paint() {
        sheets.forEach(({ i, g }, j) => {
          const o = K.clamp(1 - Math.abs(s - i), 0, 1), z = 1 + (s - i) * 0.16;
          g.setAttribute("opacity", o.toFixed(3)); g.style.visibility = o < 0.01 ? "hidden" : "visible";
          g.setAttribute("transform", Math.abs(s - i) < 0.001 || o < 0.01 ? "" : "translate(180,112) scale(" + z.toFixed(3) + ") translate(-180,-112)");
          skies[j].style.opacity = o; skies[j].style.visibility = o < 0.01 ? "hidden" : "visible";
        });
        const c = Math.round(s), r = RAUM[c];
        if (seg) seg.set(c);
        if (c === now) return;
        now = c;
        svg.setAttribute("aria-label", r.n + ": " + r.u);
        info.innerHTML = LW.md("**" + r.n + ": " + r.u + ".** " + r.md);
        wake();
      }
      paint();
      return {
        getVar: (n) => (n === "s" ? s : NaN),
        setVar(n, v) { if (n === "s") { s = v; paint(); } },
        act() {},
        lock() { locked = true; },
      };
    },
  });
})();
