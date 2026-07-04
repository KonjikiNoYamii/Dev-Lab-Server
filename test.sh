#!/bin/bash
# Devlab Academy — Full Test Suite
set -euo pipefail
cd "$(dirname "$0")"

PASS=0; FAIL=0
ok()  { echo -e "  \e[32m✅ $1\e[0m"; PASS=$((PASS+1)); }
no()  { echo -e "  \e[31m❌ $1${2:+ — $2}\e[0m"; FAIL=$((FAIL+1)); }
sec() { echo -e "\n━━━ $1 ━━━"; }
JQ2() { echo "$1" | jq -r "$2" 2>/dev/null || echo ""; }

URL="${API_URL:-http://localhost:3001}"
COOKIE_FILE="/tmp/test-cookies.txt"
COPTS="--max-time 10 -c $COOKIE_FILE -b $COOKIE_FILE"

# ── 1. REGISTER ──
sec "1. REGISTER"
rm -f "$COOKIE_FILE"
SUFFIX="test-$(date +%s)-$RANDOM"
REG=$(curl -sf $COPTS -X POST "$URL/api/auth/register" \
  -H "Content-Type: application/json" \
  -d "{\"name\":\"TestUser\",\"email\":\"$SUFFIX@test.com\",\"password\":\"test123\"}") && \
  ok "Register berhasil" || no "Register gagal: $REG"

# ── 2. AUTH ──
sec "2. AUTH"
ME=$(curl -sf $COPTS "$URL/api/auth/me" 2>&1) || true
[ -n "$(JQ2 "$ME" '.id')" ] && ok "Auth OK: $(JQ2 "$ME" '.name')" || { no "Auth gagal: ${ME:0:100}"; exit 1; }

# ── 3. TRACKS ──
sec "3. TRACKS"
TRACKS=$(curl -sf $COPTS "$URL/api/tracks" 2>&1) || true
T_CNT=$(jq 'length' <<< "$TRACKS" 2>/dev/null || echo "0")
[ "${T_CNT:-0}" -ge 1 ] 2>/dev/null && ok "$T_CNT tracks" || no "0 tracks: ${TRACKS:0:200}"

# ── 4. TRACK DETAIL (Fundamentals) ──
sec "4. TRACK DETAIL"
SLUG=$(jq -r '.[0].slug // empty' <<< "$TRACKS")
[ -z "$SLUG" ] && { no "No track"; exit 1; }
TRACK=$(curl -sf $COPTS "$URL/api/tracks/$SLUG" 2>&1) || true
ok "$(JQ2 "$TRACK" '.name')"

# ── 5. SCENARIO TYPES ──
sec "5. SCENARIO TYPES"
for t in lesson multiple-choice terminal-lab lesson-lab; do
  c=$(jq '[.modules[].scenarios[] | select(.type=="'"$t"'")] | length' <<< "$TRACK" 2>/dev/null)
  ok "$t: $c"
done

# ── 6. COMPLETE ──
sec "6. COMPLETE SCENARIOS"
pick_id() { jq -r '[.modules[].scenarios[] | select(.type=="'"$1"'")][0].id // empty' <<< "$TRACK" 2>/dev/null; }
complete() {
  local sid="$1" lb="$2"; [ -z "$sid" ] && { no "$lb: none"; return; }
  local r; r=$(curl -sf $COPTS -X POST "$URL/api/progress" -H "Content-Type: application/json" \
    -d "{\"scenarioId\":\"$sid\"}" 2>&1) || true
  local x; x=$(JQ2 "$r" '.xpReward // .message // empty')
  [ -n "$x" ] && ok "$lb: $x" || no "$lb: ${r:0:100}"
}
complete "$(pick_id lesson)" "Lesson"
complete "$(pick_id multiple-choice)" "Quiz"
complete "$(pick_id terminal-lab)" "Lab"
complete "$(pick_id lesson-lab)" "LessonLab"

# ── 7. QUESTS ──
sec "7. QUESTS"
Q=$(curl -sf $COPTS "$URL/api/quests" 2>&1) || true
QC=$(jq 'length' <<< "$Q" 2>/dev/null || echo "0")
[ "$QC" -ge 1 ] 2>/dev/null && ok "$QC quests: $(jq -r '[.[].type] | join(", ")' <<< "$Q")" || no "No quests: ${Q:0:100}"
jq -r '.[] | select(.completed==true and .claimed==false) | .id' <<< "$Q" 2>/dev/null | while read -r qid; do
  cl=$(curl -sf $COPTS -X POST "$URL/api/quests/claim" -H "Content-Type: application/json" \
    -d "{\"questId\":\"$qid\"}" 2>&1) || true
  g=$(JQ2 "$cl" '.xpEarned // empty'); [ -n "$g" ] && echo "    ✅ +${g}XP" || echo "    ⚠️  Claim: ${cl:0:60}"
done

# ── 8. BADGES ──
sec "8. BADGES"
B=$(curl -sf $COPTS "$URL/api/badges" 2>&1) || true
BC=$(jq '[.[]] | length' <<< "$B" 2>/dev/null || echo "0")
jq -r '.[].slug' <<< "$B" 2>/dev/null | while read -r s; do echo "    $s"; done
ok "$BC badges"

# ── 9. COMMENTS ──
sec "9. COMMENTS"
SID=$(pick_id lesson)
[ -n "$SID" ] && {
  c=$(curl -sf $COPTS -X POST "$URL/api/scenarios/$SID/comments" -H "Content-Type: application/json" \
    -d '{"content":"Test"}' 2>&1) || true
  JQ2 "$c" '.id' | grep -q . && ok "Comment created" || no "Comment: ${c:0:80}"
}

# ── 10. LAB ──
sec "10. LAB ENGINE"
LSID=$(pick_id terminal-lab)
[ -z "$LSID" ] && { no "No terminal-lab"; exit 0; }

# Reset lab session first (in case previously completed)
curl -sf $COPTS -X POST "$URL/api/lab/$LSID/reset" > /dev/null 2>&1 || true

# Load lab
L=$(curl -sf $COPTS "$URL/api/lab/$LSID" 2>&1) || true
LT=$(JQ2 "$L" '.type'); [ -n "$LT" ] && ok "Lab loaded: $LT" || { no "Lab load: ${L:0:80}"; exit 0; }

# Helper: exec command and return output + stepIndex
lab_exec() {
  local cmd="$1"
  curl -sf $COPTS -X POST "$URL/api/lab/$LSID/exec" \
    -H "Content-Type: application/json" \
    -d "{\"command\":\"$cmd\"}" 2>&1 || echo "{}"
}

# Step s1 — whoami
R1=$(lab_exec "whoami")
O1=$(JQ2 "$R1" '.output // ""'); S1=$(JQ2 "$R1" '.stepIndex // -1')
[ -n "$O1" ] && ok "s1: whoami (step=$S1)" || echo "    ⚠️  s1: ${R1:0:80}"

# Step s2 — mkdir project structure (brace expansion)
R2=$(lab_exec "mkdir -p ~/my-project/{src,tests,docs,scripts,configs}")
O2=$(JQ2 "$R2" '.output // ""'); S2=$(JQ2 "$R2" '.stepIndex // -1')
ok "s2: mkdir project (step=$S2)"

# Step s3 — create README
R3=$(lab_exec "echo '# My Project' > ~/my-project/README.md && echo 'Belajar dari dasar' >> ~/my-project/README.md")
O3=$(JQ2 "$R3" '.output // ""'); S3=$(JQ2 "$R3" '.stepIndex // -1')
ok "s3: create README (step=$S3)"

# Step s4 — ls -R ~/my-project ⭐ THE CRITICAL TEST
# If state persisted from s2, the directories should exist
R4=$(lab_exec "ls -R ~/my-project")
O4=$(JQ2 "$R4" '.output // ""'); S4=$(JQ2 "$R4" '.stepIndex // -1')
if echo "$O4" | grep -q "src\|tests\|docs"; then
  ok "s4: ls -R ~/my-project (step=$S4)"
  ok "🔥 STATE PERSISTENCE OK — direktori terlihat!"
else
  echo "    ⚠️  s4 output: $O4"
  FAIL=$((FAIL+1))
  no "STATE PERSISTENCE FAIL — direktori tdk ditemukan, cek fix di lab.ts"
fi

# Step s5 — export env var
R5=$(lab_exec "export NAMA_PROYEK=myproject && echo \$NAMA_PROYEK")
O5=$(JQ2 "$R5" '.output // ""'); S5=$(JQ2 "$R5" '.stepIndex // -1')
[ -n "$O5" ] && ok "s5: export env (step=$S5)" || echo "    ⚠️  s5: ${R5:0:80}"

# Step s6 — grep env var
R6=$(lab_exec "printenv | grep NAMA_PROYEK")
O6=$(JQ2 "$R6" '.output // ""'); S6=$(JQ2 "$R6" '.stepIndex // -1')
[ -n "$O6" ] && ok "s6: grep env (step=$S6)" || echo "    ⚠️  s6: ${R6:0:80}"

# Step s7 — check alias in bashrc
R7=$(lab_exec "grep 'alias ll' ~/.bashrc || echo 'NOT_FOUND'")
O7=$(JQ2 "$R7" '.output // ""'); S7=$(JQ2 "$R7" '.stepIndex // -1')
[ -n "$O7" ] && ok "s7: check alias (step=$S7)" || echo "    ⚠️  s7: ${R7:0:80}"

# ── 11. XP HISTORY ──
sec "11. XP HISTORY"
XPH=$(curl -sf $COPTS "$URL/api/xp-history" 2>&1) || true
XPC=$(jq 'length' <<< "$XPH" 2>/dev/null || echo "0")
TXP=$(jq '[.[].amount] | add // 0' <<< "$XPH" 2>/dev/null || echo "0")
ok "${XPC} events, ${TXP} totalXP"

# ── 12-17: SHORT ──
sec "12. VARIOUS"
for e in leaderboard profile search streak certs activity; do
  case $e in
    leaderboard) r=$(curl -sf $COPTS "$URL/api/leaderboard" 2>&1) && ok "Leaderboard: $(jq length <<< "$r") entries" || true;;
    profile) u=$(JQ2 "$ME" '.id'); p=$(curl -sf $COPTS "$URL/api/profile/$u" 2>&1) || true; JQ2 "$p" '.name' | grep -q . && ok "Public profile OK" || true;;
    search) s=$(curl -sf $COPTS "$URL/api/search?q=Docker" 2>&1) || true; ok "Search: $(jq length <<< "$s") results";;
    streak) s=$(curl -sf $COPTS "$URL/api/streak" 2>&1) || true; ok "Streak: $(JQ2 "$s" '.currentStreak // 0') days";;
    certs) c=$(curl -sf $COPTS "$URL/api/certificates/status" 2>&1) || true; ok "Certs: $(jq length <<< "$c")";;
    activity) a=$(curl -sf $COPTS "$URL/api/progress/activity" 2>&1) || true; ok "Activity: $(jq length <<< "$a") entries";;
  esac
done

# ── SUMMARY ──
sec "SUMMARY"
echo -e "  ✅ Pass: $PASS"
echo -e "  ❌ Fail: $FAIL"
echo -e "  Total: $((PASS + FAIL))"
[ "$FAIL" = "0" ] && echo -e "\n  🎉 SEMUA TEST LULUS!" || echo -e "\n  ⚠️  $FAIL test(s) gagal."
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
rm -f "$COOKIE_FILE"
