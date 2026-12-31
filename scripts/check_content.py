"""Checks content/ before it reaches the phones: JSON syntax, course outlines, lesson files and the step rules
the runtime relies on. Mirrors the validator of the browser test page (content/runtime/dev.html), minus the
formula rendering, which only the browser can do.

Exit code 1 with a list of problems if anything is off.
"""
import importlib.util
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent / "content"
TYPES = {"text", "widget", "choice", "multi", "truefalse", "numeric", "cloze", "order", "match", "sort", "reveal", "summary", "anim", "gen",
         "spot", "proof", "estimate", "timeline", "quadrant", "rubric", "grade", "note", "essay", "gang"}
# the parts of a lesson (step key "teil"); the runtime puts a heading where the part changes
TEIL_ORDER = ["film", "begriff", "satz", "beweis", "typen", "blatt"]
TEILE = set(TEIL_ORDER)
EXAM_FORMATS = {"abitur", "uni", "tmua", "tara"}
# question types that can be asked about a vault note (step type "note", key "check"); all checked by the app
CHECK_TYPES = {"choice", "multi", "truefalse", "numeric", "cloze", "order", "match", "sort", "spot", "estimate", "timeline", "quadrant"}
EMOJI = re.compile("[\U0001F300-\U0001FAFF☀-➿]")
ALLOWED_SYMBOLS = re.compile("[✓←-⇿]")  # check mark and arrows are fine
NUMBER = re.compile(r"^\s*[-−]?\d+([.,]\d+)?\s*(/\s*\d+([.,]\d+)?)?\s*$")

problems: list[str] = []


def problem(where: str, text: str) -> None:
    problems.append(f"{where}: {text}")


def load(path: Path):
    try:
        return json.loads(path.read_text(encoding="utf-8"))
    except Exception as e:  # noqa: BLE001 - report every kind of parse error
        problem(str(path.relative_to(ROOT)), f"kein gültiges JSON ({e})")
        return None


def text_fields(step: dict):
    for key in ("md", "more", "explain", "hint", "wrong", "solution", "after", "prompt"):
        if isinstance(step.get(key), str):
            yield key, step[key]
    # a vault note as a learning task: section titles, text blocks and captions
    for i, sec in enumerate(step.get("sections") or []):
        if isinstance(sec, dict):
            if isinstance(sec.get("title"), str):
                yield f"Abschnitt {i + 1} Titel", sec["title"]
            for k, b in enumerate(sec.get("blocks") or []):
                for key in ("md", "caption"):
                    if isinstance(b, dict) and isinstance(b.get(key), str):
                        yield f"Abschnitt {i + 1} Block {k + 1} {key}", b[key]
    # the question about a note, the check questions of a written task (one or a list)
    checks = step.get("check")
    for n, chk in enumerate(checks if isinstance(checks, list) else [checks]):
        if isinstance(chk, dict):
            for key, value in text_fields(chk):
                yield (f"Frage {n + 1} {key}" if isinstance(checks, list) else f"Frage {key}"), value
    for i, o in enumerate(step.get("options") or []):
        if isinstance(o, dict):
            for key in ("md", "why"):
                if isinstance(o.get(key), str):
                    yield f"option {i + 1} {key}", o[key]
    for i, it in enumerate(step.get("items") or []):
        if isinstance(it, str):
            yield f"item {i + 1}", it
        elif isinstance(it, dict) and isinstance(it.get("md"), str):
            yield f"item {i + 1}", it["md"]
    for i, p in enumerate(step.get("pairs") or []):
        if isinstance(p, list):
            for side, v in zip("LR", p):
                if isinstance(v, str):
                    yield f"pair {i + 1}{side}", v
    # summary points are texts; rubric and essay steps keep a number under "points"
    for i, t in enumerate(step.get("points") if isinstance(step.get("points"), list) else []):
        if isinstance(t, str):
            yield f"point {i + 1}", t
    for key in ("given", "claim"):
        if isinstance(step.get(key), str):
            yield key, step[key]
    # writing tasks: the statements to choose from with their model outlines, the self-check
    for i, p in enumerate(step.get("prompts") or []):
        if isinstance(p, str):
            yield f"prompt {i + 1}", p
        elif isinstance(p, dict):
            for key in ("md", "outline"):
                if isinstance(p.get(key), str):
                    yield f"prompt {i + 1} {key}", p[key]
    for i, c in enumerate(step.get("criteria") or []):
        if isinstance(c, dict) and isinstance(c.get("md"), str):
            yield f"criterion {i + 1}", c["md"]
    for list_key in ("lines", "steps", "distractors"):
        for i, it in enumerate(step.get(list_key) or []):
            if isinstance(it, str):
                yield f"{list_key} {i + 1}", it
            elif isinstance(it, dict):
                for key in ("md", "why"):
                    if isinstance(it.get(key), str):
                        yield f"{list_key} {i + 1} {key}", it[key]
    # a guided proof: title, premises, goal, the moves with their choices, scene captions and the paper criteria
    if isinstance(step.get("titel"), str):
        yield "titel", step["titel"]
    for i, h in enumerate(step.get("haben") if isinstance(step.get("haben"), list) else []):
        if isinstance(h, str):
            yield f"haben {i + 1}", h
    wollen = step.get("wollen")
    if isinstance(wollen, str):
        yield "wollen", wollen
    elif isinstance(wollen, dict):
        for key in ("md", "entpackt"):
            if isinstance(wollen.get(key), str):
                yield f"wollen {key}", wollen[key]
    scenes = [("szene", step.get("szene"))]
    for i, z in enumerate(step.get("zuege") if isinstance(step.get("zuege"), list) else []):
        if not isinstance(z, dict):
            continue
        for key in ("frage", "zeile", "grund", "falsch"):
            if isinstance(z.get(key), str):
                yield f"Zug {i + 1} {key}", z[key]
        for k, w in enumerate(z.get("wahl") or []):
            if isinstance(w, dict):
                for key in ("md", "warum"):
                    if isinstance(w.get(key), str):
                        yield f"Zug {i + 1} Wahl {k + 1} {key}", w[key]
        scenes.append((f"Zug {i + 1} szene", z.get("szene")))
    for name, sc in scenes:
        if isinstance(sc, dict) and isinstance(sc.get("caption"), str):
            yield f"{name} caption", sc["caption"]
    rein = step.get("reinschrift")
    if isinstance(rein, dict):
        if isinstance(rein.get("hinweis"), str):
            yield "reinschrift hinweis", rein["hinweis"]
        for i, c in enumerate(rein.get("kriterien") or []):
            if isinstance(c, str):
                yield f"Kriterium {i + 1}", c


def number(value) -> bool:
    return isinstance(value, (int, float)) and not isinstance(value, bool)


def is_number(value) -> bool:
    if isinstance(value, (int, float)) and not isinstance(value, bool):
        return True
    return isinstance(value, str) and bool(NUMBER.match(value))


GENERATORS: set[str] = set()
GANG_IDS: dict[str, str] = {}


def check_gang(where: str, s: dict, widgets: set[str]) -> None:
    """A guided proof: Haben, Ziel, moves (a choice with exactly one right move, or a tap in the figure), paper criteria."""
    zuege = s.get("zuege")
    if not isinstance(zuege, list) or not zuege:
        problem(where, "zuege fehlen")
        zuege = []
    if not isinstance(s.get("haben"), list) or not s["haben"]:
        problem(where, "haben fehlt (Liste der Voraussetzungen)")
    wollen = s.get("wollen")
    if not (isinstance(wollen, str) and wollen.strip()) and not (isinstance(wollen, dict) and isinstance(wollen.get("md"), str) and wollen["md"].strip()):
        problem(where, "wollen fehlt (das Ziel als Text oder als {md, entpackt})")
    scene = s.get("szene")
    if scene is not None and (not isinstance(scene, dict) or scene.get("widget") not in widgets):
        problem(where, f"szene: Widget {scene.get('widget') if isinstance(scene, dict) else scene!r} gibt es in der Runtime nicht")
    for i, z in enumerate(zuege):
        zw = f"{where} Zug {i + 1}"
        if not isinstance(z, dict):
            problem(zw, "kein Objekt")
            continue
        for key in ("frage", "zeile"):
            if not isinstance(z.get(key), str) or not z[key].strip():
                problem(zw, f"{key} fehlt")
        if z.get("tippen") is not None:
            tap = z["tippen"]
            if not isinstance(scene, dict):
                problem(zw, "tippen braucht eine szene mit Widget")
            if not isinstance(tap, dict) or not isinstance(tap.get("ziel"), list) or not tap["ziel"]:
                problem(zw, "tippen braucht ziel (die richtigen Markierungen)")
            if z.get("wahl"):
                problem(zw, "ein Zug hat entweder wahl oder tippen")
        else:
            wahl = z.get("wahl") if isinstance(z.get("wahl"), list) else []
            if len(wahl) < 2:
                problem(zw, "wahl braucht mindestens zwei Züge")
            right = sum(1 for w in wahl if isinstance(w, dict) and w.get("richtig"))
            if right != 1:
                problem(zw, f"braucht genau einen richtigen Zug, hat {right}")
            for k, w in enumerate(wahl):
                if not isinstance(w, dict) or not isinstance(w.get("md"), str) or not w["md"].strip():
                    problem(zw, f"Wahl {k + 1} ohne md")
                elif not w.get("richtig") and not w.get("warum"):
                    problem(zw, f"Wahl {k + 1}: ein falscher Zug braucht warum")
        sc = z.get("szene")
        if sc is not None and not isinstance(sc, dict):
            problem(zw, "szene muss ein Objekt sein")
        elif isinstance(sc, dict) and (sc.get("set") or sc.get("to") or sc.get("do")) and not isinstance(scene, dict):
            problem(zw, "szene ändert Größen, aber der Schritt hat keine szene mit Widget")
    rein = s.get("reinschrift")
    if rein is not None and not isinstance(rein, dict):
        problem(where, "reinschrift muss ein Objekt sein")
    elif isinstance(rein, dict):
        order = rein.get("reihenfolge")
        if order is not None and (not isinstance(order, list) or sorted(order) != list(range(1, len(zuege) + 1))):
            problem(where, f"reinschrift.reihenfolge muss die Zeilen 1 bis {len(zuege)} je einmal enthalten")
        if not all(isinstance(c, str) and c.strip() for c in rein.get("kriterien") or []):
            problem(where, "reinschrift.kriterien sind Texte")
    if s.get("durchgang") not in (None, 1, 2, 3):
        problem(where, "durchgang ist 1 (Wahl), 2 (Frage) oder 3 (Papier)")


NETZ_ARTEN = ("grundlage", "begriff", "satz", "blatt")


def check_netz(cid: str, cdir: Path, course: dict, listed: set) -> None:
    """The course map (Satz-Netz): nodes with statements, lessons and what they build on, no cycles, every guided
    proof of the course on a node, every "stuetzt" a node, and netz.json up to date with the proofs (tools/netz.py)."""
    name = course.get("netz")
    if name is None:
        return
    where = f"courses/{cid}/{name}"
    if name != "netz.json" or not (cdir / name).is_file():
        problem(f"courses/{cid}/course.json", f"netz: {name!r} gibt es nicht (erwartet netz.json im Kursordner)")
        return
    netz = load(cdir / name)
    if not isinstance(netz, dict):
        return
    nodes = netz.get("knoten") if isinstance(netz.get("knoten"), list) else []
    if not nodes:
        problem(where, "knoten fehlen")
    # chapter of every lesson, in course order
    chapter_rank = {ref.get("id"): i for i, ch in enumerate(course.get("chapters", [])) for ref in ch.get("lessons", [])}
    ids: dict[str, dict] = {}
    for n in nodes:
        nid = n.get("id") if isinstance(n, dict) else None
        if not isinstance(nid, str) or not re.fullmatch(r"[a-z0-9-]+", nid) or nid in ids:
            problem(where, f"Knoten ohne gültige id oder doppelt: {nid!r}")
            continue
        ids[nid] = n
    for nid, n in ids.items():
        nw = f"{where} Knoten {nid}"
        if n.get("art") not in NETZ_ARTEN:
            problem(nw, "art ist " + ", ".join(NETZ_ARTEN))
        if not isinstance(n.get("titel"), str) or not n["titel"].strip():
            problem(nw, "titel fehlt")
        md = n.get("md")
        if not isinstance(md, str) or not md.strip():
            problem(nw, "md fehlt (die Aussage in eigenen Worten)")
        elif len(re.findall(r"(?<!\\)\$", md)) % 2:
            problem(nw, "md: $ nicht paarweise")
        # the lesson places the node in a chapter of the map (runtime/netz.js shows one chapter at a time)
        if not isinstance(n.get("lektion"), str) or n["lektion"] not in listed:
            problem(nw, f"lektion {n.get('lektion')!r} gibt es in diesem Kurs nicht (jeder Knoten braucht eine)")
        if n.get("skript") is not None and not (isinstance(n["skript"], str) and n["skript"].strip()):
            problem(nw, "skript ist die Nummer im Skript (»Satz 9.21«) oder fehlt")
        for dep in n.get("auf") or []:
            if dep not in ids:
                problem(nw, f"auf: Knoten {dep} gibt es nicht")
            elif chapter_rank.get(ids[dep].get("lektion"), -1) > chapter_rank.get(n.get("lektion"), -1):
                problem(nw, f"auf: {dep} gehört zu einem späteren Kapitel; das Netz folgt der Lernreihenfolge")
        for g in n.get("gaenge") or []:
            if not isinstance(g, dict) or g.get("id") not in GANG_IDS:
                problem(nw, f"gaenge: geführten Beweis {g.get('id') if isinstance(g, dict) else g!r} gibt es nicht")
    state: dict[str, int] = {}

    def visit(nid: str, trail: list[str]) -> None:
        if state.get(nid) == 2:
            return
        if state.get(nid) == 1:
            problem(where, "Kreis im Satz-Netz: " + " -> ".join(trail + [nid]))
            return
        state[nid] = 1
        for dep in ids[nid].get("auf") or []:
            if dep in ids:
                visit(dep, trail + [nid])
        state[nid] = 2

    for nid in ids:
        visit(nid, [])
    # the proofs of the course: every node and every support they name belongs to the map
    spec = importlib.util.spec_from_file_location("lw_netz", ROOT.parent / "tools" / "netz.py")
    tool = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(tool)
    gangs = tool.gangs_of(cdir)
    for g in gangs:
        if g["knoten"] not in ids:
            problem(f"courses/{cid}/lessons/{g['lektion']}.json", f"gang {g['id']}: knoten {g['knoten']} fehlt im Satz-Netz")
        for s in g["stuetzt"]:
            if s not in ids:
                problem(f"courses/{cid}/lessons/{g['lektion']}.json", f"gang {g['id']}: stuetzt {s} ist kein Knoten des Satz-Netzes")
    if tool.dump(tool.filled(netz, gangs)) != (cdir / name).read_text(encoding="utf-8"):
        problem(where, f"veraltet gegenüber den geführten Beweisen: py -X utf8 tools/netz.py {cid}")


# highest level of the generated tasks of the course being checked: "levels" in course.json, 4 or 5 (Meister)
TOP_LEVEL = [4]


def check_step(where: str, s: dict, widgets: set[str]) -> None:
    t = s.get("type")
    if t not in TYPES:
        problem(where, f"unbekannter Typ {t!r}")
        return
    if s.get("teil") is not None and s.get("teil") not in TEILE:
        problem(where, f"teil {s.get('teil')!r} gibt es nicht, erlaubt sind {', '.join(sorted(TEILE))}")
    if t == "gang":
        check_gang(where, s, widgets)
    if t == "gen":
        if s.get("gen") not in GENERATORS:
            problem(where, f"Generator {s.get('gen')!r} gibt es in der Runtime nicht")
        if not isinstance(s.get("level", 1), int) or not 1 <= s.get("level", 1) <= TOP_LEVEL[0]:
            problem(where, f"level muss 1 bis {TOP_LEVEL[0]} sein")
        return
    if t == "anim":
        if s.get("widget") and s.get("widget") not in widgets:
            problem(where, f"Widget {s.get('widget')!r} gibt es in der Runtime nicht")
        timeline = s.get("timeline")
        if not isinstance(timeline, list) or not timeline:
            problem(where, "timeline fehlt")
        else:
            for i, scene in enumerate(timeline):
                if not isinstance(scene, dict) or not scene.get("caption"):
                    problem(where, f"Szene {i + 1} ohne caption")
                elif EMOJI.search(scene["caption"]) and not ALLOWED_SYMBOLS.search(scene["caption"]):
                    problem(where, f"Szene {i + 1}: Emoji gefunden")
    if t == "choice":
        n = sum(1 for o in s.get("options") or [] if isinstance(o, dict) and o.get("correct"))
        if n != 1:
            problem(where, f"braucht genau eine richtige Option, hat {n}")
    if t == "multi" and not any(isinstance(o, dict) and o.get("correct") for o in s.get("options") or []):
        problem(where, "keine richtige Option")
    if t == "truefalse" and not isinstance(s.get("answer"), bool):
        problem(where, "answer muss true oder false sein")
    if t == "numeric":
        answers = s.get("answer")
        for a in answers if isinstance(answers, list) else [answers]:
            if not is_number(a):
                problem(where, f"answer {a!r} ist keine Zahl")
    if t == "cloze":
        n = len(re.findall(r"\{\{\d+\}\}", str(s.get("md", ""))))
        blanks = s.get("blanks") or []
        if n != len(blanks):
            problem(where, f"{n} Lücken im Text, aber {len(blanks)} blanks")
    if t == "order" and len(s.get("items") or []) < 2:
        problem(where, "zu wenige items")
    if t == "match" and len(s.get("pairs") or []) < 2:
        problem(where, "zu wenige pairs")
    if t == "reveal":
        # self-assessment ("Hatte ich", "Noch unsicher") is replaced by questions the app checks
        problem(where, "reveal bewertet nur selbst; als Frage bauen (choice, numeric, cloze, ...)")
    if "goodLabel" in s or "badLabel" in s:
        problem(where, "goodLabel und badLabel gehören zur abgelösten Selbsteinschätzung")
    if t == "note":
        check = s.get("check")
        if not isinstance(check, dict):
            problem(where, "Frage zur Notiz fehlt (check)")
        elif check.get("type") not in CHECK_TYPES:
            problem(where, f"check hat den Typ {check.get('type')!r}, erlaubt sind {', '.join(sorted(CHECK_TYPES))}")
        else:
            check_step(where + " Frage", check, widgets)
        secs = s.get("sections") or []
        if not secs:
            problem(where, "sections fehlen")
        for i, sec in enumerate(secs):
            blocks = sec.get("blocks") if isinstance(sec, dict) else None
            if not blocks:
                problem(where, f"Abschnitt {i + 1} ohne blocks")
                continue
            for k, b in enumerate(blocks):
                chart = b.get("chart") if isinstance(b, dict) else None
                if isinstance(chart, dict):
                    series = chart.get("series") or []
                    if not chart.get("labels") or not series or not all(isinstance(x.get("data"), list) and x["data"] for x in series):
                        problem(where, f"Abschnitt {i + 1} Block {k + 1}: Diagramm braucht labels und series mit data")
                elif not (isinstance(b, dict) and (isinstance(b.get("md"), str) or (isinstance(b.get("image"), str) and b["image"].startswith("vault:")))):
                    problem(where, f"Abschnitt {i + 1} Block {k + 1} braucht md, image (vault:) oder chart")
    if t == "sort":
        cats = s.get("categories") or []
        for k, it in enumerate(s.get("items") or []):
            cat = it.get("cat") if isinstance(it, dict) else None
            ok = (isinstance(cat, int) and 0 <= cat < len(cats)) or (isinstance(cat, str) and cat in cats)
            if not ok:
                problem(where, f"Kategorie von Eintrag {k + 1} unbekannt")
    if t == "widget" and s.get("widget") not in widgets:
        problem(where, f"Widget {s.get('widget')!r} gibt es in der Runtime nicht")
    if t == "rubric":
        # a written task is graded by the app through questions about its core, not ticked off by the learner
        checks = s.get("check")
        checks = checks if isinstance(checks, list) else [checks] if checks is not None else []
        if not checks:
            problem(where, "Prüffrage fehlt (check): ein schriftlicher Teil wird über eine Frage zum Kern ausgewertet")
        for n, chk in enumerate(checks):
            if not isinstance(chk, dict) or chk.get("type") not in CHECK_TYPES:
                problem(where, f"Prüffrage {n + 1} hat den Typ {chk.get('type') if isinstance(chk, dict) else chk!r}, erlaubt sind {', '.join(sorted(CHECK_TYPES))}")
            else:
                check_step(f"{where} Prüffrage {n + 1}", chk, widgets)
    if t == "essay":
        if not s.get("check") and not all(isinstance(p, dict) and p.get("check") for p in s.get("prompts") or []):
            problem(where, "Prüffrage fehlt: check am Schritt oder an jeder Aussage (prompts[i].check)")
        prompts = s.get("prompts") or []
        if not prompts:
            problem(where, "prompts fehlen")
        for k, p in enumerate(prompts):
            if not (isinstance(p, str) and p) and not (isinstance(p, dict) and isinstance(p.get("md"), str) and p["md"]):
                problem(where, f"prompt {k + 1} ohne Text")
        crits = s.get("criteria") or []
        if not crits:
            problem(where, "criteria fehlen")
        if s.get("points") and crits and sum((c.get("points") or 1) for c in crits if isinstance(c, dict)) != s["points"]:
            problem(where, "Summe der criteria passt nicht zu points")
        if s.get("mode") not in (None, "essay", "plan"):
            problem(where, "mode ist essay oder plan")
    if t == "spot":
        lines = s.get("lines") or []
        answers = s.get("answer") if isinstance(s.get("answer"), list) else [s.get("answer")]
        if len(lines) < 2:
            problem(where, "zu wenige lines")
        if not answers or not all(isinstance(a, int) and not isinstance(a, bool) and 0 <= a < len(lines) for a in answers):
            problem(where, "answer muss auf vorhandene Zeilen zeigen (ab 0 gezählt)")
    if t == "proof":
        if len(s.get("steps") or []) < 2:
            problem(where, "zu wenige steps")
        for k, it in enumerate((s.get("steps") or []) + (s.get("distractors") or [])):
            if not (isinstance(it, str) or (isinstance(it, dict) and isinstance(it.get("md"), str))):
                problem(where, f"Baustein {k + 1} ohne md")
    if t == "estimate":
        lo, hi, ans = s.get("min"), s.get("max"), s.get("answer")
        if not (number(lo) and number(hi) and lo < hi):
            problem(where, "min und max fehlen oder min >= max")
        elif not number(ans) or not lo <= ans <= hi:
            problem(where, "answer fehlt oder liegt außerhalb von min bis max")
        if s.get("log") and number(lo) and lo <= 0:
            problem(where, "log braucht min > 0")
        for key in ("tolerance", "relTolerance"):
            if key in s and not (number(s[key]) and s[key] > 0):
                problem(where, f"{key} muss positiv sein")
    if t == "timeline":
        lo, hi = s.get("start"), s.get("end")
        if not (number(lo) and number(hi) and lo < hi):
            problem(where, "start und end fehlen oder start >= end")
        items = s.get("items") or []
        if len(items) < 2:
            problem(where, "zu wenige items")
        for k, it in enumerate(items):
            year = it.get("year") if isinstance(it, dict) else None
            if not number(year) or (number(lo) and number(hi) and not lo <= year <= hi):
                problem(where, f"Eintrag {k + 1}: year fehlt oder liegt außerhalb des Zeitstrahls")
    if t == "quadrant":
        if len(s.get("x") or []) != 2 or len(s.get("y") or []) != 2:
            problem(where, "x und y brauchen je zwei Beschriftungen")
        for k, it in enumerate(s.get("items") or []):
            cell = it.get("cell") if isinstance(it, dict) else None
            if not (isinstance(cell, int) and not isinstance(cell, bool) and 0 <= cell <= 3):
                problem(where, f"Eintrag {k + 1}: cell muss 0 bis 3 sein")
    for key, value in text_fields(s):
        if EMOJI.search(value) and not ALLOWED_SYMBOLS.search(value):
            problem(where, f"{key}: Emoji gefunden")
        if value.count("$$") % 2:
            problem(where, f"{key}: $$ nicht geschlossen")


def balanced(tex: str) -> bool:
    depth = 0
    for i, ch in enumerate(tex):
        if ch in "{}" and i and tex[i - 1] == "\\":
            continue
        depth += 1 if ch == "{" else -1 if ch == "}" else 0
        if depth < 0:
            return False
    return depth == 0


def check_formulas(cid: str, cdir: Path, listed: set) -> None:
    """courses/<course>/formeln.json: the formula book behind the formula panel, the cards and the training."""
    path = cdir / "formeln.json"
    if not path.is_file():
        return
    book = load(path)
    where = f"courses/{cid}/formeln.json"
    if book is None:
        return
    if book.get("course") != cid or not book.get("title"):
        problem(where, "course muss die Kurs-id sein, title fehlt")
    groups = book.get("groups") or []
    if not groups:
        problem(where, "keine Gruppen")
    ids = set()
    for g in groups:
        if not g.get("title") or not g.get("formulas"):
            problem(where, f"Gruppe ohne title oder Formeln: {g.get('title')!r}")
        for f in g.get("formulas") or []:
            fid = f.get("id")
            fwhere = f"{where} {fid}"
            if not fid or not re.fullmatch(r"[a-z0-9-]+", fid) or fid in ids:
                problem(fwhere, "id fehlt, ist doppelt oder enthält andere Zeichen als a-z, 0-9 und -")
            ids.add(fid)
            if not f.get("name") or not f.get("tex"):
                problem(fwhere, "name oder tex fehlt")
            texts = [f.get("tex", "")] + list((f.get("solve") or {}).values()) + list(f.get("wrong") or [])
            texts += [v[0] for v in f.get("vars") or [] if v]
            for t in texts:
                if not isinstance(t, str) or "$" in t or not balanced(t):
                    problem(fwhere, f"TeX ohne $ und mit geschlossenen Klammern erwartet: {t!r}")
            for v in f.get("vars") or []:
                if not isinstance(v, list) or len(v) not in (2, 3):
                    problem(fwhere, f"vars-Eintrag braucht [Symbol, Bedeutung, Einheit]: {v!r}")
            if f.get("abi") not in (None, "blatt", "merken"):
                problem(fwhere, "abi ist blatt oder merken")
            for lid in f.get("lessons") or []:
                if lid not in listed:
                    problem(fwhere, f"Lektion {lid} gibt es in diesem Kurs nicht")
            for key in ("name", "note"):
                if f.get(key) and EMOJI.search(f[key]) and not ALLOWED_SYMBOLS.search(f[key]):
                    problem(fwhere, f"{key}: Emoji gefunden")
    if len(ids) < 4:
        problem(where, "mindestens vier Formeln, sonst hat das Training keine Auswahl")


EXAM_COUNT = [0]
LAB_COUNT = [0]


def check_labs(cid: str, cdir: Path, course: dict, widgets: set[str]) -> None:
    """courses/<course>/labs/<id>.json: free labs (a lesson with the lab widget), listed in course.json under labs."""
    where = f"courses/{cid}/course.json"
    seen: set[str] = set()
    for lab in course.get("labs") or []:
        lid = lab.get("id") if isinstance(lab, dict) else None
        if not lid or not re.fullmatch(r"[a-z0-9-]+", lid) or lid in seen:
            problem(where, f"Labor-id fehlt, ist doppelt oder enthält andere Zeichen als a-z, 0-9 und -: {lid!r}")
            continue
        seen.add(lid)
        if not lab.get("title"):
            problem(where, f"Labor {lid}: title fehlt")
        for g in lab.get("tasks") or []:
            if g not in GENERATORS:
                problem(where, f"Labor {lid}: Generator {g} gibt es nicht")
        if lab.get("count") is not None and not (isinstance(lab["count"], int) and lab["count"] >= 1):
            problem(where, f"Labor {lid}: count muss eine ganze Zahl ab 1 sein")
        path = cdir / "labs" / f"{lid}.json"
        lwhere = f"courses/{cid}/labs/{lid}.json"
        if not path.is_file():
            problem(where, f"Labor {lid}: Datei {lwhere} fehlt")
            continue
        spec = load(path)
        if spec is None:
            continue
        LAB_COUNT[0] += 1
        if spec.get("id") != f"lab-{lid}":
            problem(lwhere, f"id muss lab-{lid} sein")
        if not spec.get("title"):
            problem(lwhere, "title fehlt")
        steps = spec.get("steps") or []
        if not steps:
            problem(lwhere, "keine Schritte")
        for i, s in enumerate(steps):
            check_step(f"{lwhere} Schritt {i + 1} ({s.get('type')})", s, widgets)
    folder = cdir / "labs"
    for f in folder.glob("*.json") if folder.is_dir() else []:
        if f.stem not in seen:
            problem(f"courses/{cid}/labs/{f.name}", "steht nicht unter labs in course.json")


def check_exams(cid: str, cdir: Path, course: dict, listed: set, widgets: set[str]) -> None:
    """courses/<course>/exams/<id>.json: exams from files, listed in course.json under exams."""
    where = f"courses/{cid}/course.json"
    entries = course.get("exams") or []
    seen: set[str] = set()
    lessons: dict[str, dict] = {}
    for entry in entries:
        eid = entry.get("id") if isinstance(entry, dict) else None
        if not eid or not re.fullmatch(r"[a-z0-9-]+", eid) or eid in seen:
            problem(where, f"Klausur-id fehlt, ist doppelt oder enthält andere Zeichen als a-z, 0-9 und -: {eid!r}")
            continue
        seen.add(eid)
        if not entry.get("title") or entry.get("format") not in EXAM_FORMATS or not isinstance(entry.get("minutes"), int) or entry["minutes"] < 1:
            problem(where, f"Klausur {eid}: title, format ({', '.join(sorted(EXAM_FORMATS))}) und minutes sind Pflicht")
        if entry.get("levels") not in (None, True, False):
            problem(where, f"Klausur {eid}: levels ist true oder false")
        path = cdir / "exams" / f"{eid}.json"
        ewhere = f"courses/{cid}/exams/{eid}.json"
        if not path.is_file():
            problem(where, f"Klausur {eid}: Datei {ewhere} fehlt")
            continue
        spec = load(path)
        if spec is None:
            continue
        EXAM_COUNT[0] += 1
        if spec.get("id") != eid:
            problem(ewhere, f"id {spec.get('id')!r} passt nicht zum Dateinamen")
        if spec.get("format") != entry.get("format"):
            problem(ewhere, f"format {spec.get('format')!r} weicht von course.json ab ({entry.get('format')!r})")
        if not spec.get("title"):
            problem(ewhere, "title fehlt")
        parts = spec.get("parts") or [{"steps": spec.get("steps") or []}]
        part_minutes = sum(p.get("minutes") or 0 for p in parts)
        minutes = spec.get("minutes") or part_minutes
        if minutes != entry.get("minutes"):
            problem(ewhere, f"{minutes} Minuten, in course.json stehen {entry.get('minutes')}")
        if spec.get("minutes") and part_minutes > spec["minutes"]:
            problem(ewhere, "die Teile dauern zusammen länger als die Klausur")
        questions = 0
        for pi, part in enumerate(parts):
            pwhere = f"{ewhere} Teil {part.get('id') or pi + 1}"
            steps = part.get("steps") or []
            if not steps:
                problem(pwhere, "keine Aufgaben")
            for k, raw in enumerate(steps):
                swhere = f"{pwhere} Aufgabe {k + 1} ({raw.get('type')})"
                if raw.get("points") is not None and not (number(raw["points"]) and raw["points"] > 0):
                    problem(swhere, "points muss positiv sein")
                if raw.get("type") == "ref":
                    lid, sid = raw.get("lesson"), raw.get("step")
                    if lid not in listed:
                        problem(swhere, f"Lektion {lid!r} gibt es in diesem Kurs nicht")
                        continue
                    if lid not in lessons:
                        lessons[lid] = load(cdir / "lessons" / f"{lid}.json") or {}
                    found = next((s for i, s in enumerate(lessons[lid].get("steps") or []) if (s.get("id") or f"s{i + 1}") == sid), None)
                    if found is None:
                        problem(swhere, f"Schritt {sid!r} fehlt in {lid}")
                        continue
                    if found.get("type") == "gang":
                        problem(swhere, "ein geführter Beweis (gang) gehört nicht in eine Klausur: dort wird nichts geführt")
                    if found.get("type") != "text":
                        questions += 1
                    continue
                if raw.get("type") == "gang":
                    problem(swhere, "ein geführter Beweis (gang) gehört nicht in eine Klausur: dort wird nichts geführt")
                if raw.get("type") != "text":
                    questions += 1
                check_step(swhere, raw, widgets)
                # "oder": other question types for the same place, one is drawn in every attempt
                other = raw.get("oder")
                if other is not None and (raw.get("type") != "gen" or not isinstance(other, list) or not other):
                    problem(swhere, "oder ist eine Liste von Generatoren und steht nur bei type gen")
                for alt in other if isinstance(other, list) else []:
                    if not isinstance(alt, dict) or alt.get("gen") not in GENERATORS:
                        problem(swhere, f"oder: Generator {alt.get('gen') if isinstance(alt, dict) else alt!r} gibt es in der Runtime nicht")
                for tid in [raw.get("topicId")] + [a.get("topicId") for a in other or [] if isinstance(a, dict)]:
                    if tid is not None and course.get("practice") and tid not in {t.get("id") for t in course["practice"]}:
                        problem(swhere, f"Trainingsthema {tid} gibt es nicht")
                if entry.get("levels") and raw.get("type") not in ("gen", "text"):
                    problem(swhere, "levels in course.json: dann müssen alle Fragen aus Generatoren kommen")
        if not questions:
            problem(ewhere, "keine Aufgaben")
    folder = cdir / "exams"
    for f in folder.glob("*.json") if folder.is_dir() else []:
        if f.stem not in seen:
            problem(f"courses/{cid}/exams/{f.name}", "steht nicht unter exams in course.json")


PUZZLE_COUNT = [0]
PUZZLE_ID = re.compile(r"[a-z0-9-]+")


def check_blanks(where: str, blanks) -> None:
    """Puzzle gaps are typed answers: each gap names its solution first, because the app shows accept[0] when revealing."""
    if not isinstance(blanks, list) or not blanks:
        problem(where, "cloze braucht blanks")
        return
    for k, b in enumerate(blanks):
        accept = b.get("accept") if isinstance(b, dict) else None
        if not isinstance(accept, list) or not accept:
            problem(where, f"Lücke {k} braucht accept mit der Lösung zuerst")
            continue
        if b.get("numeric"):
            if not all(is_number(a) for a in accept):
                problem(where, f"Lücke {k}: accept muss aus Zahlen bestehen")
        elif not all(isinstance(a, str) and a.strip() for a in accept):
            problem(where, f"Lücke {k}: accept braucht Text")
        rx = b.get("regex")
        if rx is not None:
            try:
                pattern = re.compile(rx, re.I)
            except (re.error, TypeError) as e:
                problem(where, f"Lücke {k}: regex ungültig ({e})")
                continue
            for a in accept:
                if not pattern.search(str(a).strip()):
                    problem(where, f"Lücke {k}: regex passt nicht auf {a!r}")


def check_puzzles(widgets: set[str]) -> None:
    """The puzzle area: content/puzzles/index.json names the categories and one file per tier (1 to 5). Every puzzle,
    Meister included, has one answer and its hints; there are no puzzles in parts."""
    pdir = ROOT / "puzzles"
    if not pdir.is_dir():
        return
    index = load(pdir / "index.json") if (pdir / "index.json").is_file() else None
    if not isinstance(index, dict):
        problem("puzzles/index.json", "fehlt oder ist kein Objekt")
        return
    cats = set()
    for c in index.get("categories") or []:
        if not isinstance(c, dict) or not c.get("id") or not c.get("title") or not c.get("symbol"):
            problem("puzzles/index.json", f"Kategorie braucht id, title und symbol: {c!r}")
            continue
        if c["id"] in cats:
            problem("puzzles/index.json", f"Kategorie {c['id']} doppelt")
        cats.add(c["id"])
    files = index.get("files") or []
    if not files:
        problem("puzzles/index.json", "files fehlt")
    seen: dict[str, str] = {}
    tiers = set()
    for rel in files:
        path = ROOT / str(rel)
        if not str(rel).startswith("puzzles/") or not path.is_file():
            problem("puzzles/index.json", f"Datei {rel} fehlt")
            continue
        data = load(path)
        if not isinstance(data, dict):
            continue
        tier = data.get("tier")
        if not isinstance(tier, int) or not 1 <= tier <= 5:
            problem(rel, "tier muss 1 bis 5 sein")
        elif tier in tiers:
            problem(rel, f"Stufe {tier} gibt es schon in einer anderen Datei")
        tiers.add(tier)
        for i, p in enumerate(data.get("puzzles") or []):
            pid = p.get("id") if isinstance(p, dict) else None
            where = f"{rel} Rätsel {i + 1} ({pid})"
            if not isinstance(pid, str) or not PUZZLE_ID.fullmatch(pid):
                problem(where, "id fehlt oder enthält andere Zeichen als a-z, 0-9 und -")
                continue
            if pid in seen:
                problem(where, f"id gibt es schon in {seen[pid]}")
            seen[pid] = rel
            PUZZLE_COUNT[0] += 1
            if p.get("tier") != tier:
                problem(where, f"tier {p.get('tier')!r} passt nicht zur Datei")
            if p.get("category") not in cats:
                problem(where, f"Kategorie {p.get('category')!r} steht nicht im Index")
            for key in ("title", "md", "solution"):
                if not isinstance(p.get(key), str) or not p[key].strip():
                    problem(where, f"{key} fehlt")
            if "parts" in p:
                problem(where, "Rätsel in Teilen gibt es nicht: eine Antwort, dazu Tipps und Lösung")
            hints = p.get("hints")
            if not isinstance(hints, list) or not hints or not all(isinstance(h, str) and h.strip() for h in hints):
                problem(where, "hints braucht mindestens einen Tipp")
            texts = [p.get("title"), p.get("teaser"), p.get("solution"), p.get("more"), p.get("md")] + (hints if isinstance(hints, list) else [])
            answer = p.get("answer")
            if not isinstance(answer, dict) or answer.get("type") not in ("numeric", "cloze", "choice", "multi", "truefalse"):
                problem(where, "answer braucht type numeric, cloze, choice, multi oder truefalse")
            else:
                check_step(where, dict(answer, md=p.get("md", "")), widgets)
                if answer.get("type") == "cloze":
                    check_blanks(where, answer.get("blanks"))
            for t in texts:
                if isinstance(t, str):
                    if EMOJI.search(t) and not ALLOWED_SYMBOLS.search(t):
                        problem(where, "Emoji gefunden")
                    if t.count("$$") % 2:
                        problem(where, "$$ nicht geschlossen")
    for f in pdir.glob("*.json"):
        if f.name != "index.json" and f"puzzles/{f.name}" not in files:
            problem(f"puzzles/{f.name}", "steht nicht in puzzles/index.json")


def check_essays() -> None:
    """The essay workshop: content/essays/index.json with criteria, parts, formats and topics (LernwerkCore EssayIndex)."""
    path = ROOT / "essays" / "index.json"
    if not path.is_file():
        return
    data = load(path)
    if not isinstance(data, dict):
        return
    where = "essays/index.json"
    ids: dict[str, set[str]] = {}
    fields = {
        "criteria": ("id", "title", "about"),
        "parts": ("id", "title", "symbol", "criteria", "tips"),
        "formats": ("id", "title", "lang", "symbol", "minutes", "words", "task", "about"),
        "prompts": ("id", "format", "lang", "area", "title", "text", "thesis", "think", "terms"),
    }
    for kind, keys in fields.items():
        ids[kind] = set()
        for entry in data.get(kind) or []:
            eid = str(entry.get("id"))
            # the bridge accepts only these names in an event
            if not re.fullmatch(r"[a-z0-9-]{1,60}", eid) or eid in ids[kind]:
                problem(where, f"{kind}: id {eid!r} doppelt oder mit anderen Zeichen als a-z, 0-9 und -")
            ids[kind].add(eid)
            for key in keys:
                if not entry.get(key):
                    problem(where, f"{eid}: {key} fehlt")
            if EMOJI.search(json.dumps(entry, ensure_ascii=False)):
                problem(where, f"{eid}: Emoji gefunden")
        if not ids[kind]:
            problem(where, f"{kind} fehlt")
    for part in data.get("parts") or []:
        for c in part.get("criteria") or []:
            if c not in ids["criteria"]:
                problem(where, f"{part.get('id')}: Kriterium {c} gibt es nicht")
    for p in data.get("prompts") or []:
        if p.get("format") not in ids["formats"]:
            problem(where, f"{p.get('id')}: Format {p.get('format')} gibt es nicht")
        if p.get("lang") not in ("de", "en"):
            problem(where, f"{p.get('id')}: lang muss de oder en sein")


def main() -> int:
    runtime = ROOT / "runtime"
    widget_files = sorted((runtime / "widgets").glob("*.js"))
    widgets = {m for f in widget_files for m in re.findall(r'LW\.widget\("([a-z0-9-]+)"', f.read_text(encoding="utf-8"))}
    generator_files = sorted((runtime / "generators").glob("*.js")) if (runtime / "generators").is_dir() else []
    GENERATORS.update(m for f in generator_files for m in re.findall(r'(?:\bgen|\bproofGen|LW\.generator)\("([a-z0-9-]+)"', f.read_text(encoding="utf-8")))
    widget_files = widget_files + generator_files

    info = load(runtime / "runtime.json") or {}
    index_html = (runtime / "index.html").read_text(encoding="utf-8")
    for script in info.get("scripts", []):
        if not (runtime / script).is_file():
            problem("runtime/runtime.json", f"Skript {script} fehlt")
        if f'src="{script}"' not in index_html:
            problem("runtime/index.html", f"lädt {script} nicht")
    for f in widget_files:
        rel = f"{f.parent.name}/{f.name}"
        if rel not in info.get("scripts", []):
            problem("runtime/runtime.json", f"{rel} fehlt in scripts")
    if not isinstance(info.get("minShell"), int):
        problem("runtime/runtime.json", "minShell fehlt")
    # every stylesheet of the runtime (the vendor folder aside) is linked by the page the app loads
    for css in sorted(runtime.glob("*.css")):
        if f'href="{css.name}"' not in index_html:
            problem("runtime/index.html", f"bindet {css.name} nicht ein")

    for path in ROOT.rglob("*.json"):
        if path.name.startswith("dev"):
            continue
        load(path)

    index = load(ROOT / "courses" / "index.json") or {}
    seen_lessons: dict[str, str] = {}
    lesson_count = 0
    for cid in index.get("courses", []):
        cdir = ROOT / "courses" / cid
        course = load(cdir / "course.json") if (cdir / "course.json").is_file() else None
        if course is None:
            problem(f"courses/{cid}", "course.json fehlt")
            continue
        where = f"courses/{cid}/course.json"
        if course.get("id") != cid:
            problem(where, f"id {course.get('id')!r} passt nicht zum Ordner")
        if not re.fullmatch(r"#[0-9A-Fa-f]{6}", str(course.get("color", ""))):
            problem(where, "color muss #RRGGBB sein")
        if not course.get("symbol"):
            problem(where, "symbol fehlt")
        if course.get("levels") not in (None, 4, 5):
            problem(where, "levels ist 4 oder 5 (mit Meister)")
        TOP_LEVEL[0] = 5 if course.get("levels") == 5 else 4
        listed = set()
        for ch in course.get("chapters", []):
            for ref in ch.get("lessons", []):
                lid = ref.get("id")
                if not lid or not ref.get("title"):
                    problem(where, f"Lektion ohne id oder title in Kapitel {ch.get('id')}")
                    continue
                if lid in seen_lessons:
                    problem(where, f"Lektions-id {lid} gibt es schon in {seen_lessons[lid]}")
                seen_lessons[lid] = cid
                listed.add(lid)
                if lid.startswith("dev"):
                    problem(where, f"Lektions-id {lid} beginnt mit dev, die App würde sie nicht laden")
                lpath = cdir / "lessons" / f"{lid}.json"
                if ref.get("status") == "soon":
                    continue
                if not lpath.is_file():
                    problem(where, f"Lektion {lid} ist fertig markiert, aber {lpath.name} fehlt")
                    continue
                lesson = load(lpath)
                if lesson is None:
                    continue
                lesson_count += 1
                lwhere = f"courses/{cid}/lessons/{lid}.json"
                if lesson.get("id") != lid:
                    problem(lwhere, f"id {lesson.get('id')!r} passt nicht zum Dateinamen")
                if not lesson.get("title"):
                    problem(lwhere, "title fehlt")
                steps = lesson.get("steps") or []
                if not steps:
                    problem(lwhere, "keine Schritte")
                teile = lesson.get("teile")
                if teile is not None:
                    if not isinstance(teile, dict):
                        problem(lwhere, "teile muss ein Objekt sein: {teil: Text oder {titel, md}}")
                    else:
                        for key, val in teile.items():
                            if key not in TEILE:
                                problem(lwhere, f"teile: {key!r} gibt es nicht")
                            if not (isinstance(val, str) and val.strip()) and not (isinstance(val, dict) and (val.get("titel") or val.get("md"))):
                                problem(lwhere, f"teile.{key}: Text oder {{titel, md}} erwartet")
                ids = set()
                for i, s in enumerate(steps):
                    sid = s.get("id") or f"s{i + 1}"
                    swhere = f"{lwhere} Schritt {i + 1} ({s.get('type')})"
                    if sid in ids:
                        problem(swhere, f"doppelte id {sid}")
                    ids.add(sid)
                    # the runtime keeps the state of a guided proof under its id, so that id is unique in the whole app
                    if s.get("type") == "gang":
                        if not isinstance(s.get("id"), str) or not re.fullmatch(r"[a-z0-9-]+", s["id"]):
                            problem(swhere, "ein gang braucht eine id aus a-z, 0-9 und - (etwa ana1-b07-1)")
                        elif s["id"] in GANG_IDS:
                            problem(swhere, f"gang-id {s['id']} gibt es schon in {GANG_IDS[s['id']]}")
                        else:
                            GANG_IDS[s["id"]] = lwhere
                    check_step(swhere, s, widgets)
                    # TMUA asks like the real test: one answer out of eight (A to H)
                    chk = s.get("check") if s.get("type") == "note" else None
                    if cid == "tmua" and isinstance(chk, dict) and (chk.get("type") != "choice" or len(chk.get("options") or []) != 8):
                        problem(swhere, "TMUA-Frage zur Notiz braucht eine Auswahl mit 8 Optionen")
                # a lesson in parts runs through them in the fixed order, each part once; a step without "teil" stays
                # in the part before it (runtime teilRuns)
                runs, cur = [], None
                for s in steps:
                    cur = s.get("teil") or cur
                    if cur and (not runs or runs[-1] != cur):
                        runs.append(cur)
                known = [r for r in runs if r in TEIL_ORDER]
                if known and (known != sorted(known, key=TEIL_ORDER.index) or len(set(known)) != len(known)):
                    problem(lwhere, "Teile in falscher Reihenfolge oder doppelt: " + " → ".join(runs)
                            + " (Reihenfolge: " + ", ".join(TEIL_ORDER) + ")")
                for link in lesson.get("vault") or []:
                    if not str(link.get("path", "")).endswith(".md") or not link.get("title"):
                        problem(lwhere, f"vault-Link unvollständig: {link}")
        for f in (cdir / "lessons").glob("*.json") if (cdir / "lessons").is_dir() else []:
            if f.stem not in listed:
                problem(f"courses/{cid}/lessons/{f.name}", "steht in keinem Kapitel von course.json")
        # questions that moved into another lesson when a lesson was split: "moved": {step id: new lesson id};
        # the new lesson has the step under the same id, and the app moves the card (StepMoves in ContentModel.swift)
        swift = ROOT.parent / "Packages" / "LernwerkCore" / "Sources" / "LernwerkCore" / "ContentModel.swift"
        step_moves = dict(re.findall(r'"([a-z0-9-]+#[^"]+)":\s*"([a-z0-9-]+#[^"]+)"', swift.read_text(encoding="utf-8"))) if swift.is_file() else None
        for lid in sorted(listed):
            lf = cdir / "lessons" / f"{lid}.json"
            lesson = load(lf) if lf.is_file() else None
            moved = (lesson or {}).get("moved")
            if moved is None:
                continue
            lwhere = f"courses/{cid}/lessons/{lid}.json"
            if not isinstance(moved, dict):
                problem(lwhere, "moved muss ein Objekt sein: {schritt-id: neue Lektion}")
                continue
            own = {s.get("id") or f"s{i + 1}" for i, s in enumerate(lesson.get("steps") or [])}
            for sid, to in moved.items():
                target = load(cdir / "lessons" / f"{to}.json") if to in listed and (cdir / "lessons" / f"{to}.json").is_file() else None
                if sid in own:
                    problem(lwhere, f"moved: {sid} steht noch in dieser Lektion")
                if not target:
                    problem(lwhere, f"moved: {sid} -> {to}: Lektion gibt es in diesem Kurs nicht")
                elif sid not in {s.get("id") or f"s{i + 1}" for i, s in enumerate(target.get("steps") or [])}:
                    problem(lwhere, f"moved: {sid} fehlt in {to}")
                if step_moves is not None and step_moves.get(f"{lid}#{sid}") != f"{to}#{sid}":
                    problem(lwhere, f"moved: {lid}#{sid} -> {to}#{sid} fehlt in StepMoves (ContentModel.swift)")
        topic_ids = set()
        for topic in course.get("practice") or []:
            tid = topic.get("id")
            if not tid or tid in topic_ids:
                problem(where, f"Trainingsthema ohne id oder doppelt: {tid!r}")
            topic_ids.add(tid)
            if not topic.get("title"):
                problem(where, f"Trainingsthema {tid} ohne title")
            if topic.get("after") and topic["after"] not in listed:
                problem(where, f"Trainingsthema {tid}: Lektion {topic['after']} gibt es nicht")
            gens = topic.get("gens") or []
            if not gens:
                problem(where, f"Trainingsthema {tid} ohne gens")
            for g in gens:
                if g not in GENERATORS:
                    problem(where, f"Trainingsthema {tid}: Generator {g} gibt es nicht")
            if topic.get("chapter") and topic["chapter"] not in {ch.get("id") for ch in course.get("chapters", [])}:
                problem(where, f"Trainingsthema {tid}: Kapitel {topic['chapter']} gibt es nicht")
        type_ids = set()
        for ch in course.get("chapters", []):
            for key in ("from", "to"):
                if ch.get(key) is not None and not re.fullmatch(r"\d{4}-\d{2}-\d{2}", str(ch[key])):
                    problem(where, f"Kapitel {ch.get('id')}: {key} muss JJJJ-MM-TT sein")
            # the kinds of task of a chapter (Aufgabentypen): where each is learnt, its guided proof and its generators
            own = {ref.get("id") for ref in ch.get("lessons", [])}
            for t in ch.get("aufgabentypen") or []:
                tw = f"Kapitel {ch.get('id')}: Aufgabentyp {t.get('id')!r}"
                if not isinstance(t.get("id"), str) or not re.fullmatch(r"[a-z0-9-]+", t["id"]) or t["id"] in type_ids:
                    problem(where, f"{tw}: id fehlt, ist ungültig oder doppelt")
                type_ids.add(t.get("id"))
                if not t.get("titel"):
                    problem(where, f"{tw}: titel fehlt")
                if t.get("lektion") not in own:
                    problem(where, f"{tw}: lektion {t.get('lektion')} gehört nicht zu diesem Kapitel")
                elif t.get("gang"):
                    lf = cdir / "lessons" / f"{t['lektion']}.json"
                    lesson = load(lf) if lf.is_file() else None
                    if not any(s.get("id") == t["gang"] and s.get("type") == "gang" for s in (lesson or {}).get("steps") or []):
                        problem(where, f"{tw}: gang {t['gang']} steht nicht in {t['lektion']}")
                for g in t.get("gens") or []:
                    if g not in GENERATORS:
                        problem(where, f"{tw}: Generator {g} gibt es nicht")
                if not isinstance(t.get("quelle") or [], list):
                    problem(where, f"{tw}: quelle ist eine Liste (»Skript 9.21«, »Blatt 8.3«)")
            if ch.get("from") and ch.get("to") and ch["from"] > ch["to"]:
                problem(where, f"Kapitel {ch.get('id')}: from liegt nach to")
        for paper in course.get("papers") or []:
            pid = paper.get("id")
            if not pid or not paper.get("title") or not isinstance(paper.get("minutes"), int) or not isinstance(paper.get("count"), int):
                problem(where, f"Paper {pid!r}: id, title, minutes und count sind Pflicht")
            for tp in paper.get("topics") or []:
                if tp not in topic_ids:
                    problem(where, f"Paper {pid}: Trainingsthema {tp} gibt es nicht")
            if not paper.get("topics"):
                problem(where, f"Paper {pid}: keine Themen")
            if paper.get("format") not in (None, "tmua", "tara"):
                problem(where, f"Paper {pid}: format ist tmua oder tara")
            if paper.get("profile") not in (None, "test"):
                problem(where, f"Paper {pid}: profile ist test oder fehlt")
            if not isinstance(paper.get("level", 3), int) or not 1 <= paper.get("level", 3) <= TOP_LEVEL[0]:
                problem(where, f"Paper {pid}: level 1 bis {TOP_LEVEL[0]}")
        drill = course.get("drill")
        if drill is not None:
            if not isinstance(drill, dict) or not isinstance(drill.get("count"), int) or drill["count"] < 1 or not isinstance(drill.get("minutes"), int) or drill["minutes"] < 1:
                problem(where, "drill braucht count und minutes (ganze Zahlen ab 1)")
            elif drill.get("format") not in (None, "tmua", "tara") or not 1 <= drill.get("level", 3) <= TOP_LEVEL[0]:
                problem(where, f"drill: format ist tmua oder tara, level 1 bis {TOP_LEVEL[0]}")
            if not topic_ids:
                problem(where, "drill braucht Trainingsthemen")
            for tp in (drill.get("topics") or []) if isinstance(drill, dict) else []:
                if tp not in topic_ids:
                    problem(where, f"drill: Trainingsthema {tp} gibt es nicht")
            master = drill.get("meister") if isinstance(drill, dict) else None
            if master is not None:
                # harder round next to the daily one; what it leaves out it takes from drill
                if not isinstance(master, dict) or any(not isinstance(master.get(k, 1), int) or master.get(k, 1) < 1 for k in ("count", "minutes")):
                    problem(where, "drill.meister: count und minutes sind ganze Zahlen ab 1")
                elif not isinstance(master.get("level", 4), int) or not 1 <= master.get("level", 4) <= TOP_LEVEL[0]:
                    problem(where, f"drill.meister: level 1 bis {TOP_LEVEL[0]}")
                elif (master.get("title") or "Meisterrunde") == drill.get("title", "Tagesrunde"):
                    problem(where, "drill.meister braucht einen anderen title als drill, sonst zählen beide Runden zusammen")
                for tp in (master.get("topics") or []) if isinstance(master, dict) else []:
                    if tp not in topic_ids:
                        problem(where, f"drill.meister: Trainingsthema {tp} gibt es nicht")
        if course.get("testDate") is not None and not re.fullmatch(r"\d{4}-\d{2}-\d{2}", str(course["testDate"])):
            problem(where, "testDate muss JJJJ-MM-TT sein")
        check_exams(cid, cdir, course, listed, widgets)
        check_labs(cid, cdir, course, widgets)
        check_formulas(cid, cdir, listed)
        check_netz(cid, cdir, course, listed)

    # learning path: prerequisites inside the course, links to existing lessons, no cycles
    for cid in index.get("courses", []):
        path = ROOT / "courses" / cid / "course.json"
        course = load(path) if path.is_file() else None
        if not course:
            continue
        refs = {ref.get("id"): ref for ch in course.get("chapters", []) for ref in ch.get("lessons", [])}
        for lid, ref in refs.items():
            for dep in ref.get("requires") or []:
                if dep not in refs:
                    problem(f"courses/{cid}/course.json", f"{lid}: requires {dep} ist keine Lektion dieses Kurses")
            for link in ref.get("links") or []:
                if link not in seen_lessons:
                    problem(f"courses/{cid}/course.json", f"{lid}: links {link} gibt es nicht")
        state: dict[str, int] = {}

        def visit(lid: str, trail: list[str]) -> None:
            if state.get(lid) == 2:
                return
            if state.get(lid) == 1:
                problem(f"courses/{cid}/course.json", "Kreis im Lernpfad: " + " -> ".join(trail + [lid]))
                return
            state[lid] = 1
            for dep in (refs.get(lid) or {}).get("requires") or []:
                if dep in refs:
                    visit(dep, trail + [lid])
            state[lid] = 2

        for lid in refs:
            visit(lid, [])

    # subject folders: every course in exactly one, known courses only
    course_ids = index.get("courses", [])
    seen_subjects: set[str] = set()
    placed: dict[str, str] = {}
    for subject in index.get("subjects") or []:
        sid = subject.get("id")
        where = f"courses/index.json Fach {sid}"
        if not sid or sid in seen_subjects:
            problem(where, "fehlende oder doppelte id")
        seen_subjects.add(sid)
        if not subject.get("title") or not subject.get("symbol"):
            problem(where, "title oder symbol fehlt")
        if not re.fullmatch(r"#[0-9A-Fa-f]{6}", str(subject.get("color", ""))):
            problem(where, "color muss #RRGGBB sein")
        for cid in subject.get("courses", []):
            if cid not in course_ids:
                problem(where, f"Kurs {cid} steht nicht in courses")
            if cid in placed:
                problem(where, f"Kurs {cid} liegt schon im Fach {placed[cid]}")
            placed[cid] = sid
    if index.get("subjects"):
        for cid in course_ids:
            if cid not in placed:
                problem("courses/index.json", f"Kurs {cid} liegt in keinem Fach")

    check_puzzles(widgets)
    check_essays()

    if problems:
        print(f"{len(problems)} Probleme:")
        for p in problems:
            print(" -", p)
        return 1
    print(f"Inhalte in Ordnung: {len(index.get('courses', []))} Kurse, {lesson_count} Lektionen, {EXAM_COUNT[0]} Klausuren, {LAB_COUNT[0]} Labore, {PUZZLE_COUNT[0]} Rätsel, {len(widgets)} Widgets")
    return 0


if __name__ == "__main__":
    sys.exit(main())
