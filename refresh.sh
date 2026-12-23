#!/usr/bin/env bash
# Refresh the data, and on a weekday keep doing it. See .github/workflows/refresh.yml.
set -u
git config user.name "Public Purse bot"
git config user.email "41898282+github-actions[bot]@users.noreply.github.com"
STARTED=$(date +%s); HANDOVER=${HANDOVER:-18000}; fails=0
uk() { TZ=Europe/London date +"$1"; }
open_hours() { [ "$(uk %u)" -le 5 ] && [ "$((10#$(uk %H)))" -ge 3 ] && [ "$((10#$(uk %H)))" -lt 20 ]; }

once() {
  git pull --rebase --quiet || { git rebase --abort 2>/dev/null; return 1; }
  timeout 900 python3 build_data.py || { git checkout -q -- data; return 1; }
  git add data/
  git diff --cached --quiet && return 0
  git commit -qm "Refresh data $(uk %H:%M)"
  git push -q || { git pull --rebase --quiet && git push -q; }
}

while :; do
  began=$(date +%s)
  if once; then fails=0; echo "$(uk %H:%M) refreshed"; else fails=$((fails + 1)); echo "$(uk %H:%M) failed, $fails in a row"; fi
  if ! open_hours; then [ "$fails" -eq 0 ]; exit; fi
  [ "$fails" -ge 6 ] && exit 1      # an hour of failures: stop, so GitHub emails the owner
  if [ $(($(date +%s) - STARTED)) -gt "$HANDOVER" ]; then
    echo "handing over to a fresh run"
    gh workflow run refresh.yml --ref main || gh api -X POST "repos/$GITHUB_REPOSITORY/actions/workflows/refresh.yml/dispatches" -f ref=main
    exit 0
  fi
  gap=600; [ "$((10#$(uk %H)))" -lt 7 ] && gap=3600
  left=$((gap - ($(date +%s) - began))); [ "$left" -gt 0 ] && sleep "$left"
done
