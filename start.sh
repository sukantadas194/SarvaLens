#!/bin/sh
# Starts SarvaLens on Mac and Linux.
cd "$(dirname "$0")" || exit 1
[ -f .env ] || { cp .env.example .env && chmod 600 .env; }
[ -d .venv ] || python3 -m venv .venv || exit 1
[ -f .venv/ready ] || { .venv/bin/python -m pip install -q -r requirements.txt && touch .venv/ready; } || exit 1
exec .venv/bin/python app.py
