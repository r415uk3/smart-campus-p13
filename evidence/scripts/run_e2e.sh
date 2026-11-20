cd /home/claude/sc
LLM_MODE=$1 node node_modules/vite/bin/vite.js --port $2 --strictPort >/tmp/vite_$1.log 2>&1 &
PID=$!; for i in $(seq 1 40); do curl -s localhost:$2 >/dev/null && break; sleep 0.25; done
curl -s -m 10 -X POST localhost:$2/api/explain -H 'content-type: application/json' -d '{"start":"10:30","end":"11:30","blocked":false}' > /tmp/probe_$1.json
python3 /home/claude/e2e.py $1 $2 evidence/screens-after "$3"
kill $PID; wait $PID 2>/dev/null
