#!/usr/bin/env bash
set -euo pipefail

# Commit the working-copy change, advance `main`, and push to GitHub
# (which automatically triggers the GitHub Pages deployment workflow).
jj commit "$@"
jj bookmark set main -r @-
jj git push --bookmark main
