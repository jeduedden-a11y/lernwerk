"""Checks lessons of the university courses that are built in six parts, with guided proofs (step type "gang").

    py -X utf8 tools/check_lektion.py ana1-limsup [ana1-reihen ...]
    py -X utf8 tools/check_lektion.py --basis <ordner> --plan <ordner> --knoten <knoten.json> <lektion> ...

Runs the step rules of scripts/check_content.py on the lesson file, then the rules of the rebuild:
- the parts (film, begriff, satz, beweis, typen, blatt, each one block, the summary last), teile, summary points;
- TeX: $ in pairs, braces closed, \\left with \\right, no \\( \\);
- every gang: id in the scheme (<kurs>-s-…, <kurs>-t-…, <kurs>-bNN-…) and unique in the app, three choices with one
  right one that does not give itself away (length, the only one with a reason), concrete "warum", grund and stuetzt at
  every move, stuetzt and knoten nodes of the course map (netz.json, plus --knoten), 3 to 5 criteria;
- the comparison with the version before: no question id lost, question types unchanged, notes unchanged. The version
  before is the lesson in git HEAD, or <ordner>/<lektion>.json with --basis. A plan (--plan <ordner>/<lektion>.json
  with "abgaenge", "zugaenge" {id: von}, "neu") allows questions to move between lessons.

FEHLER must be fixed. HINWEIS lines are judgement calls: look at each and fix it or keep it on purpose.
Exit code 1 when a lesson has a FEHLER.
"""
from __future__ import annotations

import argparse
import importlib.util
import json
import re
import subprocess
import sys
from pathlib import Path

REPO = Path(__file__).resolve().parent.parent
CONTENT = REPO / "content"
QUESTION = {"choice", "multi", "truefalse", "numeric", "cloze", "order", "match", "sort", "reveal", "gen", "spot", "proof",
            "estimate", "timeline", "quadrant", "gang"}
SIGNAL = re.compile(r"\b(weil|denn|daher|deshalb|damit|sodass|so dass|nämlich)\b", re.I)
GENERIC = re.compile(r"^\s*(was|wie) (ist|lautet|kommt) (jetzt |nun )?(der|als) nächste", re.I)
GANG_ID = re.compile(r"[a-z0-9]+-(s|t|b\d\d)-[a-z0-9-]+")


def load_module(name, path):
    spec = importlib.util.spec_from_file_location(name, path)
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


cc = load_module("check_content", REPO / "scripts" / "check_content.py")
RUNTIME = CONTENT / "runtime"
WIDGETS = {m for f in (RUNTIME / "widgets").glob("*.js") for m in re.findall(r'LW\.widget\("([a-z0-9-]+)"', f.read_text(encoding="utf-8"))}
cc.GENERATORS.update(m for f in (RUNTIME / "generators").glob("*.js")
                     for m in re.findall(r'(?:\bgen|\bproofGen|LW\.generator)\("([a-z0-9-]+)"', f.read_text(encoding="utf-8")))


def plain(md: str) -> str:
    """Rough visible length: TeX commands count as one letter, $ and braces vanish."""
    t = re.sub(r"\\[a-zA-Z]+", "x", md or "")
    t = re.sub(r"[${}\\^_]", "", t)
    return re.sub(r"\s+", " ", t).strip()


def tex_problems(text: str) -> list[str]:
    out = []
    body = text.replace("\\$", "")
    if body.count("$$") % 2:
        out.append("$$ nicht geschlossen")
    single = body.replace("$$", "")
    if single.count("$") % 2:
        out.append("ungerade Zahl von $ (Formel nicht geschlossen)")
    for seg in re.findall(r"\$\$(.+?)\$\$", body, flags=re.S) + re.findall(r"\$([^$]+)\$", single):
        if not cc.balanced(seg):
            out.append(f"Klammern {{}} in der Formel nicht ausgeglichen: {seg[:60]!r}")
        if re.search(r"\\(left|right)\b", seg) and seg.count("\\left") != seg.count("\\right"):
            out.append(f"\\left und \\right nicht paarweise: {seg[:60]!r}")
    if re.search(r"(?<!\\)\\\(|\\\)", body):
        out.append("\\( \\) statt $ … $")
    return out


def find_lesson(lid: str) -> Path | None:
    hits = list(CONTENT.glob(f"courses/*/lessons/{lid}.json"))
    return hits[0] if hits else None


def other_gang_ids(skip: str) -> dict[str, str]:
    ids = {}
    for f in CONTENT.glob("courses/*/lessons/*.json"):
        if f.stem == skip or f.name.startswith("dev"):
            continue
        try:
            lesson = json.loads(f.read_text(encoding="utf-8"))
        except Exception:  # a file someone is writing right now
            continue
        for s in lesson.get("steps") or []:
            if s.get("type") == "gang" and s.get("id"):
                ids[s["id"]] = f.stem
    return ids


def map_nodes(course_dir: Path, extra: Path | None) -> set[str]:
    ids = set()
    netz = course_dir / "netz.json"
    if netz.is_file():
        ids |= {n.get("id") for n in json.loads(netz.read_text(encoding="utf-8")).get("knoten") or []}
    if extra and extra.is_file():
        data = json.loads(extra.read_text(encoding="utf-8"))
        ids |= {n.get("id") for n in (data.get("knoten") if isinstance(data, dict) else data) or []}
    return ids


def before(path: Path, lid: str, basis: str | None) -> dict | None:
    """The lesson as it was: in git HEAD, or in the folder given with --basis."""
    if basis and basis != "git":
        f = Path(basis) / f"{lid}.json"
        return json.loads(f.read_text(encoding="utf-8")) if f.is_file() else None
    rel = path.relative_to(REPO).as_posix()
    r = subprocess.run(["git", "-C", str(REPO), "show", f"HEAD:{rel}"], capture_output=True)
    if r.returncode:
        return None
    return json.loads(r.stdout.decode("utf-8"))


def check(lid: str, args) -> tuple[list[str], list[str]]:
    errors, hints = [], []
    E = lambda w, t: errors.append(f"{w}: {t}")  # noqa: E731
    H = lambda w, t: hints.append(f"{w}: {t}")  # noqa: E731
    path = find_lesson(lid)
    if not path:
        E(lid, "Lektion nicht gefunden (content/courses/*/lessons/<id>.json)")
        return errors, hints
    raw = path.read_text(encoding="utf-8")
    if raw.startswith("\ufeff"):
        E(lid, "Datei beginnt mit BOM; UTF-8 ohne BOM schreiben")
    try:
        lesson = json.loads(raw)
    except Exception as e:
        E(lid, f"kein gültiges JSON: {e}")
        return errors, hints
    nodes = map_nodes(path.parent.parent, Path(args.knoten) if args.knoten else None)
    if lesson.get("id") != lid:
        E(lid, f"id {lesson.get('id')!r} passt nicht zum Dateinamen")
    for key in ("title", "subtitle", "source"):
        if not lesson.get(key):
            (E if key == "title" else H)(lid, f"{key} fehlt")
    steps = lesson.get("steps") or []
    if not steps:
        E(lid, "keine Schritte")
    cc.problems.clear()
    ids, gang_ids = set(), other_gang_ids(lid)
    for i, s in enumerate(steps):
        sid = s.get("id") or f"s{i + 1}"
        where = f"Schritt {i + 1} {sid} ({s.get('type')})"
        if sid in ids:
            E(where, "doppelte id")
        ids.add(sid)
        if s.get("type") in QUESTION and not s.get("id"):
            E(where, "Frage ohne feste id: Karten hängen an der id")
        cc.check_step(where, s, WIDGETS)
        for key, value in cc.text_fields(s):
            for p in tex_problems(value):
                E(f"{where} {key}", p)
            if re.search(r"[\U0001F300-\U0001FAFF\u2600-\u27BF]", value):
                E(f"{where} {key}", "Emoji")
        if s.get("type") == "gang":
            check_gang(where, s, E, H, gang_ids, nodes)
    for p in cc.problems:
        E("check_content", p)
    # the parts
    runs, cur = [], None
    for s in steps:
        cur = s.get("teil") or cur
        if cur and (not runs or runs[-1] != cur):
            runs.append(cur)
    if runs:
        if not steps[0].get("teil"):
            E(lid, "der erste Schritt braucht teil")
        known = [r for r in runs if r in cc.TEIL_ORDER]
        if known != sorted(known, key=cc.TEIL_ORDER.index) or len(set(known)) != len(known):
            E(lid, "Teile in falscher Reihenfolge oder doppelt: " + " → ".join(runs))
        for t in ("film", "begriff", "satz", "beweis", "typen"):
            if t not in runs:
                H(lid, f"Teil {t} fehlt")
        teile = lesson.get("teile")
        if not isinstance(teile, dict):
            E(lid, "teile fehlt (je vorhandenem Teil ein kurzer Untertitel)")
        else:
            for k in teile:
                if k not in cc.TEILE:
                    E(lid, f"teile.{k} gibt es nicht")
            for t in runs:
                if t not in teile:
                    H(lid, f"teile.{t} fehlt (Untertitel des Teils)")
    if steps and steps[-1].get("type") != "summary":
        H(lid, "die summary steht nicht am Ende")
    for s in steps:
        if s.get("type") == "summary":
            pts = s.get("points") or []
            if len(pts) > 6:
                E(f"summary {s.get('id')}", f"{len(pts)} Punkte, höchstens 6")
            seen = set()
            for p in pts:
                k = plain(p).lower()
                if k in seen:
                    E(f"summary {s.get('id')}", f"doppelter Punkt: {p[:60]}")
                seen.add(k)
        if s.get("label") in ("Leicht", "Mittel", "Schwer", "Experte"):
            H(f"{s.get('id')}", f"Label {s.get('label')!r} entfernen, die Stufe zeigt die App")
    # the version before
    plan = {}
    if args.plan:
        pf = Path(args.plan) / f"{lid}.json"
        if pf.is_file():
            plan = json.loads(pf.read_text(encoding="utf-8"))
    leaving = set(plan.get("abgaenge") or [])
    arriving = plan.get("zugaenge") or {}
    if isinstance(arriving, list):
        arriving = {z["id"]: z["von"] for z in arriving}
    old = before(path, lid, args.basis)
    now = {(s.get("id") or f"s{i + 1}"): s for i, s in enumerate(steps)}
    if old:
        for i, s in enumerate(old.get("steps") or []):
            sid = s.get("id") or f"s{i + 1}"
            if s.get("type") not in QUESTION and s.get("type") != "note":
                continue
            if sid in leaving or sid in (lesson.get("moved") or {}):
                if sid in now:
                    E(sid, "zieht laut Plan oder moved in eine andere Lektion, steht aber noch hier")
                continue
            if sid not in now:
                E(sid, f"Frage ({s.get('type')}) aus dem alten Stand fehlt; ids nie löschen oder ändern")
                continue
            n = now[sid]
            if n.get("type") != s.get("type"):
                E(sid, f"Typ geändert ({s.get('type')} -> {n.get('type')}); eine Karte behält ihren Typ")
            if s.get("type") == "note":
                a = {k: v for k, v in s.items() if k != "teil"}
                b = {k: v for k, v in n.items() if k != "teil"}
                if a != b:
                    E(sid, "note-Schritt verändert; nur teil ergänzen (Inhalt kommt aus dem Vault, tools/notizen.py)")
            if s.get("type") in ("truefalse", "numeric") and s.get("answer") != n.get("answer"):
                H(sid, f"answer geändert ({s.get('answer')!r} -> {n.get('answer')!r}); nur wenn die alte falsch war")
            if s.get("type") == "choice":
                oc = [o.get("md") for o in s.get("options") or [] if o.get("correct")]
                nc = [o.get("md") for o in n.get("options") or [] if o.get("correct")]
                if oc != nc:
                    H(sid, "richtige Option geändert; nur wenn sie falsch war oder die Frage zur Variante wurde")
    elif not plan.get("neu") and args.basis != "git":
        H(lid, "kein Ausgangsstand zum Vergleich")
    for sid, src in arriving.items():
        if sid not in now:
            E(sid, f"laut Plan zieht der Schritt aus {src} hierher, fehlt aber")
    return errors, hints


def check_gang(where, s, E, H, others, nodes):
    gid = s.get("id", "")
    if gid in others:
        E(where, f"gang-id {gid} gibt es schon in {others[gid]}")
    if not GANG_ID.fullmatch(gid):
        H(where, "gang-ids heißen <kurs>-s-… (Satz), <kurs>-t-… (Aufgabentyp) oder <kurs>-bNN-… (Blatt NN)")
    if s.get("teil") not in ("beweis", "typen", "blatt"):
        E(where, "teil eines gang ist beweis, typen oder blatt")
    if not s.get("titel"):
        E(where, "titel fehlt")
    elif len(s["titel"].split()) > 6:
        H(where, f"titel mit {len(s['titel'].split())} Wörtern, gedacht sind 2 bis 5")
    kn = s.get("knoten")
    if kn is not None and nodes and kn not in nodes:
        E(where, f"knoten {kn} steht nicht im Satz-Netz")
    if s.get("teil") in ("beweis", "blatt") and not kn:
        H(where, "ein Satz-Beweis oder eine Blattaufgabe braucht knoten")
    zuege = s.get("zuege") or []
    if not 3 <= len(zuege) <= 9:
        H(where, f"{len(zuege)} Züge; gedacht sind 4 bis 8")
    for i, z in enumerate(zuege):
        zw = f"{where} Zug {i + 1}"
        if not isinstance(z, dict):
            continue
        if not z.get("grund"):
            E(zw, "grund fehlt")
        if not isinstance(z.get("stuetzt"), list):
            E(zw, "stuetzt fehlt (Liste, auch leer)")
        else:
            for k in z["stuetzt"]:
                if nodes and k not in nodes:
                    E(zw, f"stuetzt: {k} steht nicht im Satz-Netz")
        if GENERIC.search(z.get("frage") or ""):
            H(zw, "frage ist allgemein (»Was ist der nächste Schritt?«); eine echte Entscheidung benennen")
        wahl = z.get("wahl")
        if z.get("tippen") is not None or not isinstance(wahl, list):
            continue
        if len(wahl) != 3:
            H(zw, f"{len(wahl)} Optionen, vorgesehen sind genau drei")
        right = [w for w in wahl if isinstance(w, dict) and w.get("richtig")]
        wrong = [w for w in wahl if isinstance(w, dict) and not w.get("richtig")]
        if len(right) == 1 and wrong:
            lr = len(plain(right[0].get("md", "")))
            lw = [len(plain(w.get("md", ""))) for w in wrong]
            if lr > 1.3 * max(lw) and lr - max(lw) > 12:
                H(zw, f"richtige Option ist deutlich die längste ({lr} gegen höchstens {max(lw)} Zeichen); verrät sich")
            if lr * 1.9 < min(lw) and min(lw) - lr > 15:
                H(zw, f"richtige Option ist deutlich die kürzeste ({lr} gegen mindestens {min(lw)} Zeichen)")
            if SIGNAL.search(plain(right[0].get("md", ""))) and not any(SIGNAL.search(plain(w.get("md", ""))) for w in wrong):
                H(zw, "nur die richtige Option begründet sich (weil, denn …); verrät sich")
        for w in wrong:
            if w.get("warum") and len(plain(w["warum"])) < 25:
                H(zw, f"warum sehr kurz: {w['warum'][:50]!r}; sagen, was genau schiefgeht")
        for w in wahl:
            if isinstance(w, dict) and "$$" in (w.get("md") or ""):
                E(zw, "$$ in einer Option; nur $ … $")
    rein = s.get("reinschrift") or {}
    kr = rein.get("kriterien") or []
    if not 3 <= len(kr) <= 5:
        H(where, f"{len(kr)} Kriterien; vorgesehen sind 3 bis 5 prüfbare Punkte")
    order = rein.get("reihenfolge")
    if order and order == list(range(1, len(zuege) + 1)):
        H(where, "reinschrift.reihenfolge ist die Zugfolge; dann weglassen")
    elif order and not rein.get("hinweis"):
        H(where, "reinschrift.reihenfolge ohne hinweis (warum die Reihenfolge auf Papier anders ist)")
    if not isinstance(s.get("wollen"), dict):
        H(where, "wollen als {md, entpackt} schreiben")


def main(argv: list[str]) -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("lektionen", nargs="*")
    ap.add_argument("--basis", default="git", help="git (Stand in HEAD, Vorgabe) oder ein Ordner mit <lektion>.json")
    ap.add_argument("--plan", help="Ordner mit <lektion>.json (abgaenge, zugaenge, neu)")
    ap.add_argument("--knoten", help="weitere Knoten (Liste oder {knoten: [...]}) neben netz.json")
    args = ap.parse_args(argv)
    if not args.lektionen:
        print(__doc__)
        return 2
    bad = 0
    for lid in args.lektionen:
        errors, hints = check(lid, args)
        print(f"== {lid}: {len(errors)} Fehler, {len(hints)} Hinweise")
        for e in errors:
            print("  FEHLER ", e)
        for h in hints:
            print("  HINWEIS", h)
        bad += bool(errors)
    return 1 if bad else 0


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    sys.exit(main(sys.argv[1:]))
