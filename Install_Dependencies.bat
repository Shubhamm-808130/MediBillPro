@echo off
title MediBill Setup Wizard
echo ===================================================
echo     MediBill Pharmacy Manager - Setup Wizard
echo ===================================================
echo.
echo This wizard will install the necessary dependencies for MediBill.
echo Make sure you have Node.js installed before running this script.
echo.
set PATH=%PATH%;C:\Program Files\nodejs

echo [1/2] Installing Frontend dashboard dependencies...
cd /d "%~dp0"
call npm install

echo.
echo [2/2] Installing Backend database dependencies...
cd /d "%~dp0server"
call npm install

echo.
echo ===================================================
echo  Setup Completed Successfully!
echo  You can now run "Start_MediBill.bat" to start.
echo ===================================================
pause
