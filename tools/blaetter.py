"""Exercise sheets of the university courses: which ones are in the app, which are new, and putting their guided
proofs into the lessons. The procedure is in docs/BLAETTER.md; what is in the app is kept in docs/blaetter.json.

    py -X utf8 tools/blaetter.py neu [kurs]          new sheet PDFs in the source folders (exit 0, also when none)
    py -X utf8 tools/blaetter.py stand [kurs]        every sheet of the course and where it stands
    py -X utf8 tools/blaetter.py text <pdf> [ziel]   text of a PDF, page by page, umlauts repaired (needs pypdf)
    py -X utf8 tools/blaetter.py einsetzen <blatt.py> [--check]
    py -X utf8 tools/blaetter.py eintragen <kurs> <nr> [--pdf <datei>] [--abgabe JJJJ-MM-TT] [--stand eingearbeitet]

<blatt.py> is a Python file that defines
    G       {key: gang step}  the guided proofs of the sheet (teil "blatt", label "Blatt 9 · Aufgabe 1", knoten "b9-1")
    ZIEL    {key: lesson id}  the lesson each proof goes into
    KNOTEN  [node]            optional: the sheet's nodes for netz.json ({id, art: "blatt", titel, lektion, auf, md})
    TYPEN   [task type]       optional: new kinds of task for course.json ({id, titel, quelle, lektion, gang, gens})
    TEILE   {lesson: md}      optional: the subtitle of part 6 in that lesson
"einsetzen" puts each proof into part "blatt" of its lesson (sheets in order, before the summary), adds the nodes to
netz.json and refills it (tools/netz.py), adds the task types to their chapter in course.json. It never deletes a step
that is not one of the sheet's proofs. Run tools/check_lektion.py and scripts/check_content.py afterwards.
"""
from __future__ import annotations

import hashlib
import importlib.util
import json
import os
import re
import site
import subprocess
import sys
import tempfile
from datetime import date
from pathlib import Path

REPO = Path(__file__).resolve().parent.parent
CONTENT = REPO / "content"
REGISTER = REPO / "docs" / "blaetter.json"
ORDER = ["film", "begriff", "satz", "beweis", "typen", "blatt"]
UML = {"a": "ä", "o": "ö", "u": "ü", "A": "Ä", "O": "Ö", "U": "Ü"}


def load(p: Path):
    return json.loads(Path(p).read_text(encoding="utf-8"))


def write_json(p: Path, data, text: str | None = None) -> None:
    Path(p).write_text(text if text is not None else json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8", newline="\n")


def register() -> dict:
    return load(REGISTER) if REGISTER.is_file() else {}


def expand(p: str) -> Path:
    return Path(os.path.expanduser(os.path.expandvars(p)))


def sha256(p: Path) -> str:
    return hashlib.sha256(p.read_bytes()).hexdigest()


# ------------------------------------------------------------------ neu, stand
def found_pdfs(cfg: dict) -> dict[int, Path]:
    """Sheet number -> newest PDF in the source folders whose name matches the course's pattern."""
    rx = re.compile(cfg["muster"], re.I)
    out: dict[int, Path] = {}
    for folder in cfg.get("quellen") or []:
        d = expand(folder)
        if not d.is_dir():
            continue
        for f in d.iterdir():
            m = rx.fullmatch(f.name)
            if m and f.is_file():
                nr = int(m.group(1))
                if nr not in out or f.stat().st_mtime > out[nr].stat().st_mtime:
                    out[nr] = f
    return out


def cmd_neu(args: list[str]) -> int:
    reg = register()
    kurse = [args[0]] if args else list(reg)
    any_new = False
    for kurs in kurse:
        cfg = reg.get(kurs)
        if not cfg:
            print(f"{kurs}: nicht in docs/blaetter.json")
            continue
        known = {b["nr"]: b for b in cfg.get("blaetter") or []}
        for nr, f in sorted(found_pdfs(cfg).items()):
            b = known.get(nr)
            digest = sha256(f)
            if not b or b.get("stand") in (None, "fehlt"):
                print(f"NEU {kurs} Blatt {nr}: {f}")
                any_new = True
            elif b.get("sha256") and b["sha256"] != digest and b.get("stand") == "eingearbeitet":
                print(f"GEÄNDERT {kurs} Blatt {nr}: {f} (anderer Inhalt als die eingearbeitete Fassung)")
                any_new = True
    if not any_new:
        print("keine neuen Blätter")
    return 0


def cmd_stand(args: list[str]) -> int:
    reg = register()
    for kurs in [args[0]] if args else list(reg):
        cfg = reg.get(kurs) or {}
        print(f"{kurs}:")
        for b in sorted(cfg.get("blaetter") or [], key=lambda x: x["nr"]):
            extra = f", {len(b.get('gaenge') or [])} Beweise in {', '.join(b.get('lektionen') or [])}" if b.get("gaenge") else ""
            due = f", Abgabe {b['abgabe']}" if b.get("abgabe") else ""
            print(f"  Blatt {b['nr']:2d}: {b.get('stand', '?')}{due}{extra}")
    return 0


# ------------------------------------------------------------------ text
def cmd_text(args: list[str]) -> int:
    if not args:
        print(__doc__)
        return 2
    sys.path.append(site.getusersitepackages())
    try:
        from pypdf import PdfReader
    except ImportError:
        print("pypdf fehlt: py -m pip install --user pypdf")
        return 1
    pdf = Path(args[0])
    dst = Path(args[1]) if len(args) > 1 else Path(tempfile.gettempdir()) / "lernwerk-blaetter" / (pdf.stem + ".txt")
    dst.parent.mkdir(parents=True, exist_ok=True)
    parts = []
    for i, page in enumerate(PdfReader(str(pdf)).pages, 1):
        try:
            t = page.extract_text() or ""
        except Exception as e:  # a broken page must not stop the rest
            t = f"[Seite nicht lesbar: {e}]"
        parts.append(f"\n=== Seite {i} ===\n{t}")
    text = "".join(parts)
    text = re.sub(r"¨\s?([aouAOU])", lambda m: UML[m.group(1)], text)
    text = re.sub(r"([aouAOU])\s?¨", lambda m: UML[m.group(1)], text)
    dst.write_text(text, encoding="utf-8")
    print(f"{pdf.name}: {len(parts)} Seiten -> {dst}")
    print("Formeln sind im Text oft zerlegt: die Aufgaben im PDF selbst nachlesen.")
    return 0


# ------------------------------------------------------------------ einsetzen
def sheet_of(step: dict) -> int:
    m = re.match(r"Blatt (\d+)", step.get("label") or "")
    return int(m.group(1)) if m else 99


def dump_course(course: dict) -> str:
    """course.json in its hand-made layout: one line per exam, lab, lesson, task type and practice topic."""
    j = lambda v: json.dumps(v, ensure_ascii=False)  # noqa: E731
    spaced = lambda v: "{ " + j(v)[1:-1] + " }"  # noqa: E731
    out = []
    for k, v in course.items():
        if k in ("exams", "labs"):
            out.append(f"  {j(k)}: [\n" + ",\n".join("    " + j(x) for x in v) + "\n  ]")
        elif k == "practice":
            out.append(f"  {j(k)}: [\n" + ",\n".join("    " + spaced(x) for x in v) + "\n  ]")
        elif k == "chapters":
            chs = []
            for ch in v:
                head = ", ".join(f"{j(a)}: {j(b)}" for a, b in ch.items() if a not in ("lessons", "aufgabentypen"))
                parts = [f"      {head}"]
                parts.append('      "lessons": [\n' + ",\n".join("        " + spaced(x) for x in ch["lessons"]) + "\n      ]")
                if "aufgabentypen" in ch:
                    parts.append('      "aufgabentypen": [\n' + ",\n".join("        " + spaced(x) for x in ch["aufgabentypen"]) + "\n      ]")
                chs.append("    {\n" + ",\n".join(parts) + "\n    }")
            out.append(f"  {j(k)}: [\n" + ",\n".join(chs) + "\n  ]")
        else:
            out.append(f"  {j(k)}: {j(v)}")
    return "{\n" + ",\n".join(out) + "\n}\n"


def lesson_path(lid: str) -> Path | None:
    hits = list(CONTENT.glob(f"courses/*/lessons/{lid}.json"))
    return hits[0] if hits else None


def cmd_einsetzen(args: list[str]) -> int:
    if not args:
        print(__doc__)
        return 2
    check = "--check" in args
    spec = importlib.util.spec_from_file_location("blatt", args[0])
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    G, ZIEL = mod.G, mod.ZIEL
    KNOTEN, TYPEN, TEILE = getattr(mod, "KNOTEN", []), getattr(mod, "TYPEN", []), getattr(mod, "TEILE", {})
    bad = 0
    for key in G:
        if key not in ZIEL:
            print(f"FEHLER: {key} hat kein ZIEL")
            bad += 1
    by_lesson: dict[str, list[str]] = {}
    for key, lid in ZIEL.items():
        by_lesson.setdefault(lid, []).append(key)
    course_dirs = set()
    for lid, keys in by_lesson.items():
        path = lesson_path(lid)
        if not path:
            print(f"FEHLER {lid}: Lektion fehlt")
            bad += 1
            continue
        course_dirs.add(path.parent.parent)
        lesson = load(path)
        ids = {G[k]["id"] for k in keys}
        steps = [s for s in lesson["steps"] if s.get("id") not in ids]
        summary = [s for s in steps if s.get("type") == "summary"]
        rest = [s for s in steps if s.get("type") != "summary"]
        before = [s for s in rest if s.get("teil") != "blatt"]
        blatt = sorted([s for s in rest if s.get("teil") == "blatt"] + [G[k] for k in keys], key=sheet_of)
        for s in summary:
            s["teil"] = "blatt"
        new = before + blatt + summary
        seen = [ORDER.index(s["teil"]) for s in new if s.get("teil") in ORDER]
        if seen != sorted(seen):
            print(f"FEHLER {lid}: Teile nicht in Reihenfolge; die Lektion ist noch nicht in Teilen gebaut")
            bad += 1
            continue
        sheets = sorted({sheet_of(s) for s in blatt} - {99})
        title = ("Übungsblatt " + str(sheets[0])) if len(sheets) == 1 else "Übungsblätter " + ", ".join(map(str, sheets[:-1])) + " und " + str(sheets[-1])
        teile = lesson.setdefault("teile", {})
        old = teile.get("blatt")
        old_md = (old.get("md") if isinstance(old, dict) else old) or ""
        add = TEILE.get(lid) or ""
        md = (old_md + " " + add).strip() if add and add not in old_md else old_md or add or "Aufgaben des Übungsblatts, Zug für Zug bewiesen."
        teile["blatt"] = {"titel": title, "md": md}
        lesson["steps"] = new
        print(f"{lid}: {len(keys)} Beweise eingesetzt, Teil blatt mit {len(blatt)} Schritten ({title})")
        if not check:
            write_json(path, lesson)
    for cdir in sorted(course_dirs):
        netz_path = cdir / "netz.json"
        if KNOTEN and netz_path.is_file():
            netz = load(netz_path)
            have = {n["id"]: i for i, n in enumerate(netz["knoten"])}
            for n in KNOTEN:
                node = {k: n[k] for k in ("id", "art", "titel", "skript", "lektion", "auf", "md") if k in n}
                node.setdefault("auf", [])
                if n["id"] in have:
                    netz["knoten"][have[n["id"]]].update(node)
                else:
                    netz["knoten"].append(node)
            print(f"{cdir.name}/netz.json: {len(KNOTEN)} Knoten des Blatts")
            if not check:
                write_json(netz_path, netz)
        if TYPEN:
            course = load(cdir / "course.json")
            chapter = {ref["id"]: ch for ch in course["chapters"] for ref in ch["lessons"]}
            for t in TYPEN:
                ch = chapter.get(t.get("lektion"))
                if not ch:
                    print(f"FEHLER: Aufgabentyp {t.get('id')}: Lektion {t.get('lektion')} gibt es nicht")
                    bad += 1
                    continue
                lst = ch.setdefault("aufgabentypen", [])
                entry = {k: t.get(k) for k in ("id", "titel", "quelle", "lektion", "gang", "gens")}
                for i, x in enumerate(lst):
                    if x.get("id") == entry["id"]:
                        lst[i] = entry
                        break
                else:
                    lst.append(entry)
            print(f"{cdir.name}/course.json: {len(TYPEN)} Aufgabentypen")
            if not check:
                write_json(cdir / "course.json", None, dump_course(course))
        if not check and (cdir / "netz.json").is_file():
            r = subprocess.run([sys.executable, "-X", "utf8", str(REPO / "tools" / "netz.py"), cdir.name], capture_output=True, text=True, encoding="utf-8")
            print((r.stdout or r.stderr).strip())
    return 1 if bad else 0


# ------------------------------------------------------------------ eintragen
def cmd_eintragen(args: list[str]) -> int:
    if len(args) < 2:
        print(__doc__)
        return 2
    kurs, nr = args[0], int(args[1])
    opt = {args[i]: args[i + 1] for i in range(2, len(args) - 1) if args[i].startswith("--")}
    reg = register()
    cfg = reg.get(kurs)
    if not cfg:
        print(f"{kurs}: nicht in docs/blaetter.json")
        return 1
    prefix = f"{cfg['praefix']}-b{nr:02d}-"
    gaenge, lektionen = [], []
    for f in sorted((CONTENT / "courses" / kurs / "lessons").glob("*.json")):
        for s in load(f).get("steps") or []:
            if s.get("type") == "gang" and str(s.get("id", "")).startswith(prefix):
                gaenge.append(s["id"])
                if f.stem not in lektionen:
                    lektionen.append(f.stem)
    blaetter = cfg.setdefault("blaetter", [])
    b = next((x for x in blaetter if x["nr"] == nr), None)
    if b is None:
        b = {"nr": nr}
        blaetter.append(b)
    pdf = Path(opt["--pdf"]) if opt.get("--pdf") else found_pdfs(cfg).get(nr)
    if pdf and pdf.is_file():
        b["datei"] = pdf.name
        b["sha256"] = sha256(pdf)
    if opt.get("--abgabe"):
        b["abgabe"] = opt["--abgabe"]
    b["stand"] = opt.get("--stand") or ("eingearbeitet" if gaenge else b.get("stand", "fehlt"))
    if gaenge:
        b["am"] = date.today().isoformat()
    b["gaenge"] = gaenge
    b["lektionen"] = lektionen
    blaetter.sort(key=lambda x: x["nr"])
    write_json(REGISTER, reg)
    print(f"{kurs} Blatt {nr}: {b['stand']}, {len(gaenge)} Beweise in {', '.join(lektionen) or '-'}")
    return 0


def main(argv: list[str]) -> int:
    if not argv:
        print(__doc__)
        return 2
    cmd = {"neu": cmd_neu, "stand": cmd_stand, "text": cmd_text, "einsetzen": cmd_einsetzen, "eintragen": cmd_eintragen}.get(argv[0])
    if not cmd:
        print(__doc__)
        return 2
    return cmd(argv[1:])


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    sys.exit(main(sys.argv[1:]))
