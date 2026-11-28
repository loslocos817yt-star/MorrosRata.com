#!/bin/bash
set -e

REPO_DIR="$(pwd)"
REMOTE_URL="https://github.com/loslocos817yt-star/MorrosRata.com.git"
MSG="${1:-Actualizacion completa de NiñosRata.com con estilos y assets}"

git config --global --add safe.directory "$REPO_DIR"

if [ ! -d "$REPO_DIR/.git" ]; then
    git init
fi

git add .

if ! git diff --cached --quiet; then
    git commit -m "$MSG"
else
    echo "Sin cambios nuevos para commitear."
fi

git branch -M main

if git remote get-url origin >/dev/null 2>&1; then
    git remote set-url origin "$REMOTE_URL"
else
    git remote add origin "$REMOTE_URL"
fi

git push -u origin main
echo "¡Proceso finalizado con éxito!"
