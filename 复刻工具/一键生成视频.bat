@echo off
chcp 65001 >nul
title Video Maker
cd /d "%~dp0"
for /d %%D in (*) do if exist "%%D\make.js" cd /d "%~dp0%%D"
if not exist make.js goto nofile
where node >nul 2>nul
if errorlevel 1 goto nonode
if exist node_modules\.ok goto run
echo First run: installing, please wait 1-3 minutes...
call npm install --omit=dev --no-audit --no-fund
if not errorlevel 1 goto installed
echo Retrying with China mirror...
call npm install --omit=dev --no-audit --no-fund --no-package-lock --registry=https://registry.npmmirror.com
if errorlevel 1 goto failed
:installed
echo ok> node_modules\.ok
:run
node make.js %1
if errorlevel 1 goto failed
echo.
echo DONE. The video is in the output folder and should open now.
pause
exit /b 0
:nonode
echo Node.js is not installed. Opening the download page...
echo Install the LTS version (click Next all the way), then double-click this file again.
start "" https://nodejs.org/
pause
exit /b 1
:nofile
echo Program folder not found. Please Pull again in GitHub Desktop.
pause
exit /b 1
:failed
echo.
echo FAILED. Please take a screenshot of this window and send it to the AI.
pause
exit /b 1
