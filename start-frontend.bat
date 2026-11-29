@echo off
echo ==========================================================
echo Demarrage du Front-end SafeRoute PRO (MS4 SoS Service)
echo URL : http://localhost:5173
echo ==========================================================
cd /d "%~dp0frontend"
if not exist "node_modules" (
  echo Installation des dependances npm...
  call npm install
)
call npm run dev
pause
