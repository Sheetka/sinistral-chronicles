@echo off
rem Ticket 56 — launch the F5 review server (scripts/f5-review.js) and open the checklist dashboard.
set "ROOT=%~dp0"
start "" /b cmd /c node "%ROOT%scripts\f5-review.js"
start "" http://127.0.0.1:4173/docs/f5-checklist.html