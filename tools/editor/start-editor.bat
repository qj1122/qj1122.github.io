@echo off
setlocal
cd /d "%~dp0..\.."
title Blog Editor - close this window to stop

set "NODE_EXE="
for %%P in (node.exe) do if not "%%~$PATH:P"=="" set "NODE_EXE=%%~$PATH:P"
if not defined NODE_EXE if exist "C:\Users\25903\.workbuddy\binaries\node\versions\22.23.4-6\node.exe" set "NODE_EXE=C:\Users\25903\.workbuddy\binaries\node\versions\22.23.4-6\node.exe"
if not defined NODE_EXE for /d %%D in ("C:\Users\25903\.workbuddy\binaries\node\versions\*") do if exist "%%D\node.exe" set "NODE_EXE=%%D\node.exe"
if not defined NODE_EXE (
  echo [ERROR] Node.js not found. Open WorkBuddy once and retry.
  pause
  exit /b 1
)

echo Starting blog editor...
echo URL: http://127.0.0.1:4100/editor
"%NODE_EXE%" tools\editor\server.mjs
if errorlevel 1 pause
