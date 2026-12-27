@echo off
cd /d "%~dp0"
title SpeakMate
"runtime\python.exe" -B -u server.py
pause
