@echo off
cd /d "%~dp0"
where npm >nul 2>nul || (echo Falta Node.js: https://nodejs.org & pause & exit /b)
if not exist node_modules call npm install
call npx vite --open
pause
