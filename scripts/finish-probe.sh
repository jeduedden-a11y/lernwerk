#!/bin/bash
# Finish probe: starts the demo build in the simulator with -LWProbe YES. The app then plays rounds at test pace, a
# lesson, a training round, an exam, a daily mix, a review and a puzzle to their end and closes each one, twice
# (FinishProbe in App/Model/DemoData.swift). A crash on the way leaves a crash report; both go into the output folder.
# It runs on the oldest iOS 26 of the machine: that is where faults of the first versions show.
# After it the crash log is checked: the app crashes on purpose, the next start has to name the place.
#   scripts/finish-probe.sh <Lernwerk.app> [out] [seconds]
set -uo pipefail
APP="$1"
OUT="${2:-shots}"
LIMIT="${3:-600}"
BUNDLE_ID="$(/usr/libexec/PlistBuddy -c 'Print :CFBundleIdentifier' "$APP/Info.plist")"
REPORTS="$HOME/Library/Logs/DiagnosticReports"
mkdir -p "$OUT"

limit() {
  local seconds="$1"
  shift
  perl -e 'alarm shift; exec @ARGV' "$seconds" "$@"
}

UDID="$(python3 scripts/pick-simulator.py oldest 2> >(tee "$OUT/simulator.txt" >&2))" || exit 0
limit 60 xcrun simctl boot "$UDID" 2>/dev/null || true
limit 900 xcrun simctl bootstatus "$UDID" -b >/dev/null || { echo "warning: simulator did not boot"; exit 0; }
limit 300 xcrun simctl install "$UDID" "$APP" || exit 0
sleep 15
touch /tmp/probe-start
ERR=/tmp/probe-stderr.txt
rm -f "$ERR"
ARGS=(-LWDemo YES -LWProbe YES -AppleLanguages "(de)" -AppleLocale de_DE)
# the process of a simulator app runs on the Mac itself: its number tells for certain whether it still lives
# (asking launchctl inside the simulator can time out on a slow runner and then looks like a crash)
start() { limit 120 xcrun simctl launch "$@" "$UDID" "$BUNDLE_ID" "${ARGS[@]}" 2>&1 | tee -a "$OUT/start.txt" | sed -n "s/^$BUNDLE_ID: \([0-9][0-9]*\)$/\1/p" | tail -1; }
PID="$(start --stderr="$ERR")"
[ -n "$PID" ] || PID="$(start)"
if [ -z "$PID" ]; then
  { echo "Abschluss-Probe: nicht gestartet"; cat "$OUT/start.txt"; } | tee "$OUT/probe.txt"
  exit 1
fi
rm -f "$OUT/start.txt"
DATA="$(limit 60 xcrun simctl get_app_container "$UDID" "$BUNDLE_ID" data)"
LOG="$DATA/Documents/probe.txt"

result="Zeit abgelaufen"
BEGIN=$SECONDS
while [ $((SECONDS - BEGIN)) -lt "$LIMIT" ]; do
  sleep 5
  if grep -q '^ENDE' "$LOG" 2>/dev/null; then result="durchgelaufen"; break; fi
  if ! kill -0 "$PID" 2>/dev/null; then result="ABGESTÜRZT"; break; fi
done
{
  echo "Abschluss-Probe: $result nach $((SECONDS - BEGIN)) s, $(cat "$OUT/simulator.txt" 2>/dev/null)"
  cat "$LOG" 2>/dev/null
} | tee "$OUT/probe.txt"
if [ "$result" = "ABGESTÜRZT" ]; then
  # the report takes a while; the reason of a Swift trap also stands in the error output
  for _ in 1 2 3 4 5 6 7 8 9 10 11 12; do
    find "$REPORTS" -name 'Lernwerk*' -newer /tmp/probe-start 2>/dev/null | grep -q . && break
    sleep 5
  done
  {
    echo "--- Fehlerausgabe"
    tail -40 "$ERR" 2>/dev/null
    echo "--- Systemprotokoll"
    limit 90 xcrun simctl spawn "$UDID" log show --last 3m --style compact \
      --predicate 'process == "Lernwerk" AND (messageType == error OR messageType == fault)' 2>/dev/null | tail -60
  } | tee -a "$OUT/probe.txt"
fi
find "$REPORTS" -name 'Lernwerk*' -newer /tmp/probe-start -exec cp {} "$OUT/" \; 2>/dev/null
# the first summary and the test cards, photographed by the app itself
for name in abschluss ueben; do
  cp "$DATA/Documents/bild-$name.png" "$OUT/probe-$name.png" 2>/dev/null || echo "kein Bild: $name"
done
ls "$OUT" | grep -i '\.ips$' || echo "kein Absturzbericht"
rm -f "$OUT/simulator.txt"
limit 30 xcrun simctl terminate "$UDID" "$BUNDLE_ID" >/dev/null 2>&1 || true

# the crash log: one run that crashes, one that reads what the first one left
STORE="$DATA/Library/Application Support/Lernwerk"
# a slow runner takes its time for each start: wait for the process to be gone, then for the log
rm -f "$STORE/absturz.txt"
sleep 3
CRASHED="$(limit 120 xcrun simctl launch "$UDID" "$BUNDLE_ID" -LWDemo YES -LWCrashLog YES -LWCrashTest YES 2>&1 | sed -n "s/^$BUNDLE_ID: \([0-9][0-9]*\)$/\1/p" | tail -1)"
ended="nicht gestartet"
if [ -n "$CRASHED" ]; then
  ended="läuft noch nach 120 s"
  for _ in $(seq 60); do
    kill -0 "$CRASHED" 2>/dev/null || { ended="beendet"; break; }
    sleep 2
  done
fi
left="$(ls -l "$STORE" 2>&1 | tail -n +2)"
limit 30 xcrun simctl terminate "$UDID" "$BUNDLE_ID" >/dev/null 2>&1 || true
limit 120 xcrun simctl launch "$UDID" "$BUNDLE_ID" -LWDemo YES -LWCrashLog YES >/dev/null 2>&1 || true
for _ in $(seq 45); do
  [ -s "$STORE/absturz.txt" ] && break
  sleep 2
done
{
  echo "--- Absturzprotokoll nach einem absichtlichen Absturz (App $ended)"
  if [ ! -s "$STORE/absturz.txt" ]; then echo "kein Bericht; nach dem Absturz lagen hier:"; echo "$left"; fi
  # exactly one place, and the app is gone: a handler that never lets go would write the same place again and again
  places="$(grep -c "^SIG" "$STORE/absturz.txt" 2>/dev/null)"
  if [ "$ended" = "beendet" ] && [ "${places:-0}" = 1 ]; then echo "Absturzstelle festgehalten, App beendet"; else echo "FEHLER: App $ended, Absturzstellen: ${places:-0}"; fi
  head -c 6000 "$STORE/absturz.txt" 2>/dev/null
} | tee -a "$OUT/probe.txt"
limit 30 xcrun simctl terminate "$UDID" "$BUNDLE_ID" >/dev/null 2>&1 || true
if grep -q "^FEHLER: App" "$OUT/probe.txt"; then
  echo "::error::Absturzprotokoll: $(grep "^FEHLER: App" "$OUT/probe.txt")"
  [ "$result" = "durchgelaufen" ] && exit 1
fi
if [ "$result" != "durchgelaufen" ]; then
  echo "::error::Abschluss-Probe: $result nach »$(tail -1 "$LOG" 2>/dev/null)«"
  exit 1
fi
