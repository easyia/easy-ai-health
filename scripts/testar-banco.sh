#!/usr/bin/env bash
# Sobe um PostgreSQL temporário, aplica as migrações e o seed e roda os testes de acesso.
# Uso: scripts/testar-banco.sh   (precisa de PostgreSQL 15+ instalado: initdb, pg_ctl, psql)
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
PGBIN="${PGBIN:-$(dirname "$(command -v pg_ctl 2>/dev/null || ls /usr/lib/postgresql/*/bin/pg_ctl | tail -1)")}"
DATA="$(mktemp -d)"
PORT="${PGPORT_TESTE:-54329}"
SOCK="$DATA"
RUN_AS=""
if [ "$(id -u)" = "0" ]; then
  chown -R postgres "$DATA"
  RUN_AS="sudo -u postgres"
fi

cleanup() { $RUN_AS "$PGBIN/pg_ctl" -D "$DATA/db" -m immediate stop >/dev/null 2>&1 || true; rm -rf "$DATA"; }
trap cleanup EXIT

$RUN_AS "$PGBIN/initdb" -D "$DATA/db" -U postgres -A trust >/dev/null
$RUN_AS "$PGBIN/pg_ctl" -D "$DATA/db" -o "-p $PORT -k $SOCK -c listen_addresses=''" -l "$DATA/log" -w start >/dev/null

PSQL=(psql -h "$SOCK" -p "$PORT" -U postgres -d postgres -v ON_ERROR_STOP=1 -q)
"${PSQL[@]}" -f "$ROOT/supabase/tests/00_supabase_local.sql"
for f in "$ROOT"/supabase/migrations/*.sql; do
  echo "migração: $(basename "$f")"
  "${PSQL[@]}" -f "$f"
done
echo "seed"
"${PSQL[@]}" -f "$ROOT/supabase/seed.sql"
for f in "$ROOT"/supabase/tests/[1-9]*_test.sql; do
  echo "teste: $(basename "$f")"
  "${PSQL[@]}" -f "$f"
done
