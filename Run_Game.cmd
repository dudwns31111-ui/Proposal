@echo off
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js is not available in PATH. Install Node.js, then run this file again.
  pause
  exit /b 1
)
start "Yeosu WebGL Server" /min cmd /c "node server.mjs"
timeout /t 2 /nobreak >nul
start "" "http://127.0.0.1:4173"
echo Game server started. Keep its minimized window open while playing.
pause
