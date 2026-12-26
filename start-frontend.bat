@echo off
echo ==========================================================
echo Demarrage du Front-end SafeRoute PRO (MS4 SoS Service)
echo Espace Citoyen (User) : http://localhost:5173
echo Espace Admin          : http://localhost:5173/admin
echo ==========================================================
cd /d "%~dp0frontend-sos"
if not exist "node_modules" (
  echo Installation des dependances npm...
  call npm install
)
call npm run dev
pause
