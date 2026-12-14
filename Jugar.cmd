@echo off
cd /d "%~dp0"
title ORUN
node jugar.mjs --abrir
if errorlevel 1 pause
