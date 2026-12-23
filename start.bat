@echo off
cd /d "%~dp0"
title SarvaLens engine
if not exist .env copy /y .env.example .env >nul
if not exist .venv\Scripts\python.exe (
  echo First run: setting up. This takes a minute or two...
  py -3 -m venv .venv 2>nul || python -m venv .venv || (echo Python 3.10 or later is needed. Get it from python.org. & pause & exit /b 1)
)
if not exist .venv\ready (
  .venv\Scripts\python -m pip install -q -r requirements.txt || (echo Setup failed. Check your internet connection. & pause & exit /b 1)
  echo ok> .venv\ready
)
.venv\Scripts\python app.py
pause
