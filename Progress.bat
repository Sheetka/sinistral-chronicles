@echo off
setlocal
rem Regenerate + display the stable progress report (tools\progress\).
rem Run from anywhere: %~dp0 resolves to this .bat's folder (repo root).
cd /d "%~dp0"
chcp 65001 >nul

where node >nul 2>nul
if errorlevel 1 (
  echo.
  echo ERROR: node was not found on PATH.
  echo Install Node.js or run this from a shell where "node" works.
  echo.
  pause
  exit /b 1
)

node scripts\gen-progress.js --quiet
if errorlevel 1 (
  echo.
  echo ERROR: scripts\gen-progress.js failed - see the output above.
  echo.
  pause
  exit /b 1
)

type tools\progress\progress.txt
echo.
start "" "%~dp0tools\progress\progress.html"
pause
endlocal