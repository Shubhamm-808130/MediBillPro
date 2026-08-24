@echo off
title MediBill Pro - Clean & Pack Console
echo ===================================================
echo [1/3] Closing any active MediBill or Electron processes...
echo ===================================================
taskkill /f /im electron.exe /im "MediBill Pro.exe" /im node.exe 2>nul

echo.
echo ===================================================
echo [2/3] Cleaning temporary build folders...
echo ===================================================
if exist dist-electron (
    echo Deleting dist-electron folder...
    rmdir /s /q dist-electron
)
if exist dist (
    echo Deleting dist folder...
    rmdir /s /q dist
)

echo.
echo ===================================================
echo [3/3] Running Rebuild and Packaging...
echo ===================================================
call npm run build
if %ERRORLEVEL% NEQ 0 (
    echo Frontend build failed!
    pause
    exit /b %ERRORLEVEL%
)

call npm run electron-pack
if %ERRORLEVEL% NEQ 0 (
    echo.
    echo Packaging failed with EPERM/Rename error!
    echo.
    echo PLEASE TRY THESE 2 STEPS:
    echo 1. Open Windows Settings -^> Virus ^& threat protection -^> Manage Settings
    echo    and temporarily turn OFF "Real-time protection".
    echo 2. Close any open Windows Explorer windows showing the project files.
    echo.
    echo After doing the above, press any key to try packaging again...
    pause
    call npm run electron-pack
)

echo ===================================================
echo MediBill Pro Packaged Successfully!
echo ===================================================
pause
