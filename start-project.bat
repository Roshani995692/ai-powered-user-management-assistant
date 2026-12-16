@echo off
title AI Assistant Project
cd /d "%~dp0"

echo Starting User Service...
start "User Service - 3001" cmd /k node services\user-service\index.js

echo Starting AI Service...
start "AI Service - 3002" cmd /k node services\ai-service\index.js

echo Starting Chat Service...
start "Chat Service - 3003" cmd /k node services\chat-service\index.js

timeout /t 5 /nobreak >nul

echo Starting API Gateway...
start "API Gateway - 3000" cmd /k node gateway\index.js

timeout /t 3 /nobreak >nul

start "" "http://localhost:3000/index.html"

echo Startup commands completed.
pause