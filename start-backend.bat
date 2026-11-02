@echo off
title MediCare HMS Backend Server
color 0A
echo ========================================================
echo   Starting MediCare Hospital Management System (HMS)
echo ========================================================
echo.
cd /d "%~dp0Backend"
if not exist node_modules (
    echo Installing dependencies...
    npm install
)
echo Starting Express Server...
start "" http://localhost:5000
node server.js
pause

