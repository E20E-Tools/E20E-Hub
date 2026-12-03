#!/usr/bin/env bash
# Regenerates the code diagrams in diagrams/ (shown in admin Settings → Architecture & diagrams).
#
#   scripts/diagrams/generate.sh            # writes into diagrams/
#   OUT_DIR=/tmp/d scripts/diagrams/generate.sh   # writes elsewhere (to compare first)
#
# Needs: graphify (pip/uv package "graphifyy"), trailmark, curl, python3. Same commands as the
# committed files: graphify AST-only on src/ without tests, trailmark complexity >= 25, and
# kroki.io for the .puml/.dbml/.mmd sources. Network: kroki.io (diagram sources only; they are
# committed to this repository anyway) and unpkg.com is referenced by the graph page itself.
# Run from anywhere; paths are relative to the repository root.
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
SRC_DIR="$ROOT/diagrams"
OUT_DIR="${OUT_DIR:-$SRC_DIR}"
KROKI="${KROKI_URL:-https://kroki.io}"
WORK="$(mktemp -d)"
IGNORE="$ROOT/src/.graphifyignore"
cleanup() {
  rm -rf "$WORK"
  [[ -n "${CREATED_IGNORE:-}" ]] && rm -f "$IGNORE"
  return 0
}
trap cleanup EXIT
mkdir -p "$OUT_DIR"

log() { printf '[diagrams] %s\n' "$*"; }

# 1. Code graph (graphify, AST only, tests excluded) -----------------------------------------
log "code graph (graphify)"
if [[ ! -e "$IGNORE" ]]; then
  CREATED_IGNORE=1
  cat >"$IGNORE" <<'EOF'
test/
**/test/
*.test.ts
*.test.tsx
*.spec.ts
*.spec.tsx
routeTree.gen.ts
EOF
fi
# The output folder is named "src" so the report title reads "Graph Report - src".
mkdir -p "$WORK/src"
{
  graphify extract "$ROOT/src" --code-only --out "$WORK/src" &&
    # extract writes graph.json; cluster-only adds GRAPH_REPORT.md and graph.html. Community
    # names need an LLM, so CI keeps the numbered names (--no-label).
    graphify cluster-only "$WORK/src" --no-label
} >"$WORK/graphify.log" 2>&1 || {
  cat "$WORK/graphify.log"
  exit 1
}
GOUT="$WORK/src/graphify-out"
[[ -f "$GOUT/graph.html" && -f "$GOUT/GRAPH_REPORT.md" ]] || {
  log "graphify produced no graph.html/GRAPH_REPORT.md"
  ls -la "$GOUT" || true
  exit 1
}
cp "$GOUT/graph.html" "$OUT_DIR/code-graph.html"
cp "$GOUT/GRAPH_REPORT.md" "$OUT_DIR/code-graph-report.md"
graphify cycles --graph "$GOUT/graph.json" >"$WORK/cycles.txt" 2>&1 || true
log "import cycles: $(head -n 1 "$WORK/cycles.txt")"

# 2. Complexity hotspots (trailmark) ----------------------------------------------------------
log "complexity hotspots (trailmark)"
trailmark diagram --target "$ROOT/src" --language auto --type complexity --threshold 25 \
  >"$WORK/hotspots.mmd"
# Mermaid renderers differ on rgba(); use the same solid colours as the committed file.
"${PYTHON:-python3}" - "$WORK/hotspots.mmd" "$OUT_DIR/complexity-hotspots.mmd" <<'PY'
import re, sys
src, dst = sys.argv[1], sys.argv[2]
fixed = {
    "low": "classDef low fill:#d4edda,stroke:#28a745,color:#28a745",
    "medium": "classDef medium fill:#fff3cd,stroke:#e6a817,color:#e6a817",
    "high": "classDef high fill:#f8d7da,stroke:#dc3545,color:#dc3545",
}
out = []
for line in open(src, encoding="utf-8").read().splitlines():
    # "$lambda@78_11" labels: "$" and "@" upset some Mermaid renderers.
    line = re.sub(r"\$lambda@(\d+)_(\d+)", r"lambda_\1_\2", line)
    m = re.match(r"^(\s*)classDef (low|medium|high)\b", line)
    out.append(m.group(1) + fixed[m.group(2)] if m else line)
text = "\n".join(out).strip() + "\n"
if not text.startswith(("flowchart", "graph")):
    sys.exit("trailmark output is not a Mermaid flowchart")
open(dst, "w", encoding="utf-8", newline="\n").write(text)
PY

# 3. Render the diagram sources with kroki.io --------------------------------------------------
render() { # <kind> <source> <format> <target>
  local status
  status="$(curl -sS -o "$WORK/render.out" -w '%{http_code}' --max-time 120 \
    -H 'Content-Type: text/plain' --data-binary "@$2" "$KROKI/$1/$3")"
  if [[ "$status" != "200" ]]; then
    log "kroki $1/$3 failed for $(basename "$2") (HTTP $status)"
    head -c 500 "$WORK/render.out" || true
    exit 1
  fi
  mv "$WORK/render.out" "$4"
}
log "rendering with $KROKI"
render c4plantuml "$SRC_DIR/system-architecture.puml" svg "$OUT_DIR/system-architecture.svg"
render c4plantuml "$SRC_DIR/system-architecture.puml" png "$OUT_DIR/system-architecture.png"
render plantuml "$SRC_DIR/request-flow.puml" svg "$OUT_DIR/request-flow.svg"
render plantuml "$SRC_DIR/request-flow.puml" png "$OUT_DIR/request-flow.png"
render dbml "$SRC_DIR/database-schema.dbml" svg "$OUT_DIR/database-schema.svg"
render mermaid "$OUT_DIR/complexity-hotspots.mmd" svg "$OUT_DIR/complexity-hotspots.svg"

log "done: $OUT_DIR"
