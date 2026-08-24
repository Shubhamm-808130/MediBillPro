@echo off
title MediBill Pharmacy Manager
echo ===================================================
echo     MediBill Pharmacy Manager - Launcher Console
echo ===================================================
echo.
set PATH=%PATH%;C:\Program Files\nodejs

echo [1/3] Starting Database & API Server...
cd /d "%~dp0server"
start "MediBill Backend" /min cmd /c "node index.js"

echo [2/3] Starting UI Dashboard Console...
cd /d "%~dp0"
start "MediBill Frontend" /min cmd /c "npm run dev"

echo [3/3] Launching Web Browser...
timeout /t 4 /nobreak >nul
start http://localhost:5173

echo.
echo ===================================================
echo  MediBill is running successfully!
echo.
echo  * MINIMIZE this window to keep the app active.
echo  * PRESS ANY KEY (or close this window) to STOP.
echo ===================================================
pause >nul

echo Stopping all MediBill background servers...
taskkill /fi "WINDOWTITLE eq MediBill Backend" /f >nul 2>&1
taskkill /fi "WINDOWTITLE eq MediBill Frontend" /f >nul 2>&1
echo Services stopped cleanly.
exit
