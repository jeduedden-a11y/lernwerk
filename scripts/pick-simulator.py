"""Prints the UDID of an available iPhone (or, with argument "ipad", iPad) simulator with the newest iOS runtime.
With argument "oldest" it takes the oldest runtime of the newest major version instead: faults of an early iOS 26 that a
later one no longer has only show there."""
import json
import re
import subprocess
import sys

family = "iPad" if "ipad" in sys.argv[1:] else "iPhone"
oldest = "oldest" in sys.argv[1:]
data = json.loads(subprocess.check_output(["xcrun", "simctl", "list", "devices", "available", "--json"]))
best = None
for runtime, devices in data["devices"].items():
    m = re.search(r"iOS-(\d+)-(\d+)", runtime)
    if not m:
        continue
    version = (int(m.group(1)), int(m.group(2)))
    for d in devices:
        name = d["name"]
        if not name.startswith(family):
            continue
        preferred = ("Pro" in name and "Max" not in name) if family == "iPhone" else ("Air" in name or "Pro" in name)
        rank = ((version[0], -version[1] if oldest else version[1]), preferred, name)
        if best is None or rank > best[0]:
            best = (rank, d["udid"], name, runtime)
if best is None:
    sys.exit(f"no {family} simulator found")
print(best[1])
print(f"{best[2]} on {best[3]}", file=sys.stderr)
