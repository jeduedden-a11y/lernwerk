"""Fills the course map (courses/<course>/netz.json, the Satz-Netz) from the guided proofs of the course's lessons.

Written by hand per node: id, art (grundlage, begriff, satz, blatt), titel, skript (the number in the lecture notes,
"Satz 9.21", or none), md (the statement in own words), lektion (its chapter in course.json is the node's chapter in the
map), and for nodes without a guided proof "auf" (what the node builds on). Filled in here, from the lessons:

- "gaenge": every step of type "gang" whose "knoten" names the node, in course order, as {id, lektion, label, titel};
- "auf" of a node with proofs: exactly what their moves rely on ("stuetzt"), in order of appearance;
- "lektion" of a node that names none: the lesson of its first proof.

    py -X utf8 tools/netz.py analysis-1            writes netz.json
    py -X utf8 tools/netz.py analysis-1 --check    only says whether netz.json is up to date (exit 1 if not)

scripts/check_content.py uses the same functions, so a proof whose "stuetzt" changed reports a stale map.
"""
from __future__ import annotations

import json
import sys
from pathlib import Path

CONTENT = Path(__file__).resolve().parent.parent / "content"
ORDER = ("id", "art", "titel", "skript", "lektion", "auf", "gaenge", "md")
SHORT = ("id", "art", "titel", "skript", "lektion", "auf")


def gangs_of(cdir: Path) -> list[dict]:
    """The guided proofs of a course folder that name a node, in course order."""
    course = json.loads((cdir / "course.json").read_text(encoding="utf-8"))
    out = []
    for ch in course.get("chapters", []):
        for ref in ch.get("lessons", []):
            f = cdir / "lessons" / f"{ref.get('id')}.json"
            if ref.get("status") == "soon" or not f.is_file():
                continue
            lesson = json.loads(f.read_text(encoding="utf-8"))
            for st in lesson.get("steps") or []:
                if st.get("type") != "gang" or not st.get("knoten") or not st.get("id"):
                    continue
                stuetzt: list[str] = []
                for z in st.get("zuege") or []:
                    for s in (z.get("stuetzt") or []) if isinstance(z, dict) else []:
                        if isinstance(s, str) and s not in stuetzt:
                            stuetzt.append(s)
                out.append({"id": st["id"], "lektion": ref["id"], "label": st.get("label") or "", "titel": st.get("titel") or "",
                            "knoten": st["knoten"], "stuetzt": stuetzt})
    return out


def filled(netz: dict, gangs: list[dict]) -> dict:
    """netz.json with gaenge, auf and lektion taken from the proofs; keys of every node in a fixed order."""
    new = {k: v for k, v in netz.items() if k != "knoten"}
    nodes = []
    for n in netz.get("knoten") or []:
        n = dict(n)
        mine = [g for g in gangs if g["knoten"] == n.get("id")]
        if mine:
            n["gaenge"] = [{"id": g["id"], "lektion": g["lektion"], "label": g["label"], "titel": g["titel"]} for g in mine]
            auf: list[str] = []
            for g in mine:
                for s in g["stuetzt"]:
                    if s != n.get("id") and s not in auf:
                        auf.append(s)
            n["auf"] = auf
            if not n.get("lektion"):
                n["lektion"] = mine[0]["lektion"]
        else:
            n.pop("gaenge", None)
            n.setdefault("auf", [])
        nodes.append({k: n[k] for k in ORDER if k in n} | {k: v for k, v in n.items() if k not in ORDER})
    new["knoten"] = nodes
    return new


def dump(netz: dict) -> str:
    """One node per block, readable in a diff: the short fields on one line, every proof on its own line, then md."""
    j = lambda v: json.dumps(v, ensure_ascii=False)
    head = [f"  {j(k)}: {j(v)}" for k, v in netz.items() if k != "knoten"]
    blocks = []
    for n in netz.get("knoten") or []:
        short = ", ".join(f"{j(k)}: {j(n[k])}" for k in SHORT if k in n)
        lines = ["    { " + short]
        if n.get("gaenge"):
            lines.append('      "gaenge": [\n' + ",\n".join("        " + j(g) for g in n["gaenge"]) + "\n      ]")
        rest = {k: v for k, v in n.items() if k not in SHORT + ("gaenge",)}
        lines += [f"      {j(k)}: {j(v)}" for k, v in rest.items()]
        blocks.append(",\n".join(lines) + " }")
    return "{\n" + ",\n".join(head + ['  "knoten": [\n' + ",\n".join(blocks) + "\n  ]"]) + "\n}\n"


def main(argv: list[str]) -> int:
    if not argv or argv[0].startswith("-"):
        print(__doc__)
        return 2
    cdir = CONTENT / "courses" / argv[0]
    path = cdir / "netz.json"
    netz = json.loads(path.read_text(encoding="utf-8"))
    text = dump(filled(netz, gangs_of(cdir)))
    if "--check" in argv:
        same = text == path.read_text(encoding="utf-8")
        print("netz.json ist aktuell" if same else "netz.json ist veraltet: py -X utf8 tools/netz.py " + argv[0])
        return 0 if same else 1
    path.write_text(text, encoding="utf-8", newline="\n")
    nodes = netz.get("knoten") or []
    print(f"{path.relative_to(CONTENT.parent)}: {len(nodes)} Knoten geschrieben")
    return 0


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    sys.exit(main(sys.argv[1:]))
