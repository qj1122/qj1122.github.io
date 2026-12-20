@echo off
cd /d "%~dp0..\.."
title Blog Editor - close this window to stop
node tools\editor\server.mjs
if errorlevel 1 pause
