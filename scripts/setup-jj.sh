#!/usr/bin/env bash
set -euo pipefail

REPO_ROOT="$(jj root)"
chmod +x "$REPO_ROOT/scripts/jj-commit-push.sh"

# Override `jj ci` (and add `jj ship`) in this repository's jj config so
# committing automatically advances `main` and pushes to GitHub.
# (Jujutsu does not allow overriding the built-in `commit` command itself,
# so `jj commit` remains available for local-only commits.)
jj config set --repo aliases.ci '["util", "exec", "--", "bash", "-c", "exec \"$(jj root)/scripts/jj-commit-push.sh\" \"$@\"", "--"]'
jj config set --repo aliases.ship '["util", "exec", "--", "bash", "-c", "exec \"$(jj root)/scripts/jj-commit-push.sh\" \"$@\"", "--"]'

echo "Configured jj repo aliases: 'jj ci' and 'jj ship' now commit, advance main, and push to origin."
