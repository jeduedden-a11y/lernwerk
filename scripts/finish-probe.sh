#!/bin/bash
# Finish probe: starts the demo build in the simulator with -LWProbe YES. The app then plays a lesson, a training
# round, an exam, a daily mix, a review and a puzzle to their end and closes each one, twice (FinishProbe in
# App/Model/DemoData.swift). A crash on the way leaves a crash report; both go into the output folder.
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

UDID="$(python3 scripts/pick-simulator.py)" || exit 0
limit 60 xcrun simctl boot "$UDID" 2>/dev/null || true
limit 900 xcrun simctl bootstatus "$UDID" -b >/dev/null || { echo "warning: simulator did not boot"; exit 0; }
limit 300 xcrun simctl install "$UDID" "$APP" || exit 0
sleep 15
touch /tmp/probe-start
limit 90 xcrun simctl launch "$UDID" "$BUNDLE_ID" -LWDemo YES -LWProbe YES -AppleLanguages "(de)" -AppleLocale de_DE || exit 0
DATA="$(limit 30 xcrun simctl get_app_container "$UDID" "$BUNDLE_ID" data)"
LOG="$DATA/Documents/probe.txt"

running() { limit 30 xcrun simctl spawn "$UDID" launchctl list 2>/dev/null | grep -q "$BUNDLE_ID"; }

result="Zeit abgelaufen"
for ((t = 0; t < LIMIT; t += 5)); do
  sleep 5
  if grep -q '^ENDE' "$LOG" 2>/dev/null; then result="durchgelaufen"; break; fi
  if ! running; then result="ABGESTÜRZT"; break; fi
done
sleep 8
{
  echo "Abschluss-Probe: $result"
  cat "$LOG" 2>/dev/null
} | tee "$OUT/probe.txt"
find "$REPORTS" -name 'Lernwerk*' -newer /tmp/probe-start -exec cp {} "$OUT/" \; 2>/dev/null
ls "$OUT" | grep -i '\.ips$' || echo "kein Absturzbericht"
limit 30 xcrun simctl terminate "$UDID" "$BUNDLE_ID" >/dev/null 2>&1 || true
if [ "$result" != "durchgelaufen" ]; then
  echo "::error::Abschluss-Probe: $result nach »$(tail -1 "$LOG" 2>/dev/null)«"
  exit 1
fi
