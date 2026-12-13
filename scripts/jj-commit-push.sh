#!/usr/bin/env bash
set -euo pipefail

# Commit the working-copy change, advance `main`, push to GitHub,
# and wait for the GitHub Pages deployment workflow to finish live.
jj commit "$@"
jj bookmark set main -r @-
jj git push --bookmark main

if command -v gh >/dev/null 2>&1; then
  SHA="$(jj --no-pager log -r main --no-graph -T 'commit_id')"
  echo "Waiting for GitHub Pages deploy for ${SHA:0:8}..."

  RUN_ID=""
  for _ in $(seq 1 15); do
    RUN_ID="$(gh run list --workflow deploy.yml --commit "$SHA" --limit 1 --json databaseId --jq '.[0].databaseId // empty' 2>/dev/null || true)"
    if [ -n "$RUN_ID" ]; then
      break
    fi
    sleep 2
  done

  if [ -n "$RUN_ID" ]; then
    gh run watch "$RUN_ID" --exit-status --compact
    echo "Live at https://r4nt.github.io/citty/ (${SHA:0:8})"
  else
    echo "Pushed ${SHA:0:8}, but could not locate GitHub Actions run yet."
  fi
fi
