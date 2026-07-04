#!/usr/bin/env bash
# API test script — test lab exec flow
# Usage: bash scripts/test-api.sh
set -euo pipefail

BASE="http://localhost:3001"
COOKIE_JAR=$(mktemp)
PASS=0
FAIL=0

cleanup() { rm -f "$COOKIE_JAR"; }
trap cleanup EXIT

# Random test user
EMAIL="test-$(date +%s)@devlab.local"
PASSWORD="test123"

api() {
  local method="$1" path="$2"
  shift 2
  local data=""
  if [ $# -gt 0 ]; then data="$1"; shift; fi
  curl -s -X "$method" -b "$COOKIE_JAR" -c "$COOKIE_JAR" \
    -H "Content-Type: application/json" \
    ${data:+-d "$data"} \
    "$BASE$path" \
    "$@"
}

test_ok() {
  local label="$1" expected="$2"
  shift 2
  local out
  out=$("$@")
  if echo "$out" | grep -q "$expected"; then
    echo "  ✓ $label"
    PASS=$((PASS+1))
  else
    echo "  ✗ $label"
    echo "    Expected: $expected"
    echo "    Got: ${out:0:200}"
    FAIL=$((FAIL+1))
  fi
}

echo ""
echo "=== REGISTER ==="
REG=$(api POST "/api/auth/register" "{\"email\":\"$EMAIL\",\"password\":\"$PASSWORD\",\"name\":\"Test User\"}")
echo "  Register: $(echo "$REG" | head -c 100)"
test_ok "register success" '"success"' echo "$REG"

echo ""
echo "=== LOGIN ==="
LOGIN=$(api POST "/api/auth/login" "{\"email\":\"$EMAIL\",\"password\":\"$PASSWORD\"}")
test_ok "login success" '"success"' echo "$LOGIN"

echo ""
echo "=== LIST TRACKS ==="
TRACKS=$(api GET "/api/tracks")
test_ok "tracks loaded" '"slug"' echo "$TRACKS"

echo ""
echo "=== FIND LABS ==="

find_and_test_lab() {
  local track_slug="$1" want_real="$2"
  local TRACK_DATA
  TRACK_DATA=$(api GET "/api/tracks/$track_slug")
  # Get all lab scenario IDs first, then check config via /api/scenarios/:id
  local LAB_IDS
  LAB_IDS=$(echo "$TRACK_DATA" | python3 -c "
import sys,json
data=json.load(sys.stdin)
for m in data.get('modules',[]):
    for s in m.get('scenarios',[]):
        if s.get('type','') in ('terminal-lab','lesson-lab'):
            print(s['id'])
" 2>/dev/null || echo "")

  for sid in $LAB_IDS; do
    local SCENARIO_DATA
    SCENARIO_DATA=$(api GET "/api/scenarios/$sid")
    local IS_REAL
    IS_REAL=$(echo "$SCENARIO_DATA" | python3 -c "
import sys,json
d=json.load(sys.stdin)
cfg=d.get('config',{})
print(str(cfg.get('real',False)).lower())
" 2>/dev/null || echo "false")
    if [ "$IS_REAL" = "$want_real" ]; then
      echo "$sid"
      return 0
    fi
  done
  echo ""
}

test_lab() {
  local SCENARIO_ID="$1"
  echo "  Testing lab: $SCENARIO_ID"

  local LAB
  LAB=$(api GET "/api/lab/$SCENARIO_ID")
  test_ok "lab loaded" '"terminalLab"' echo "$LAB"

  local IS_REAL
  IS_REAL=$(echo "$LAB" | python3 -c "import sys,json; print(json.load(sys.stdin).get('isReal',False))" 2>/dev/null)

  echo "  --- Exec Tests (isReal=$IS_REAL) ---"

  local EXEC
  EXEC=$(api POST "/api/lab/$SCENARIO_ID/exec" '{"command":"echo hello world"}')
  test_ok "exec echo" '"output"' echo "$EXEC"

  EXEC=$(api POST "/api/lab/$SCENARIO_ID/exec" '{"command":"rm -rf /"}')
  test_ok "dangerous blocked" 'Error' echo "$EXEC"

  EXEC=$(api POST "/api/lab/$SCENARIO_ID/exec" '{"command":"ls -la"}')
  test_ok "exec ls" '"output"' echo "$EXEC"
}

# Test simulated lab
SIM_ID=$(find_and_test_lab "devops" false)
if [ -n "$SIM_ID" ]; then
  echo ""
  echo "=== SIMULATED LAB ==="
  test_lab "$SIM_ID"
else
  echo "  - No simulated lab found in devops track"
fi

# Test real mode lab
REAL_ID=$(find_and_test_lab "security" true)
if [ -n "$REAL_ID" ]; then
  echo ""
  echo "=== REAL MODE LAB ==="
  # Need to reset the lab first for clean state
  api POST "/api/lab/$REAL_ID/reset" > /dev/null
  test_lab "$REAL_ID"

  echo ""
  echo "=== REAL MODE SPECIFIC ==="
  R1=$(api POST "/api/lab/$REAL_ID/exec" '{"command":"whoami"}')
  test_ok "exec whoami" '"output"' echo "$R1"

  R2=$(api POST "/api/lab/$REAL_ID/exec" '{"command":"iptables -L -n -v 2>/dev/null"}')
  test_ok "exec iptables" '"output"' echo "$R2"

  R3=$(api POST "/api/lab/$REAL_ID/exec" '{"command":"ss -tuln"}')
  test_ok "exec ss" '"output"' echo "$R3"

  R4=$(api POST "/api/lab/$REAL_ID/exec" '{"command":"cat /etc/passwd"}')
  test_ok "exec cat" '"output"' echo "$R4"
else
  echo "  - No real mode lab found in security track"
fi

TOTAL=$((PASS+FAIL))
echo ""
echo "=== HASIL: $PASS/$TOTAL lulus, $FAIL gagal ==="
echo ""
exit $FAIL
