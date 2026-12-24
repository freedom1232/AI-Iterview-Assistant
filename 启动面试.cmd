@echo off
setlocal
cd /d "%~dp0"
echo OfferPilot    http://127.0.0.1:4185/
echo Keep this window open while practicing. Press Ctrl+C to stop.
if exist ".local\venv\Scripts\python.exe" (
  ".local\venv\Scripts\python.exe" -B local_server.py
) else (
  python -B local_server.py
)
if errorlevel 1 pause
