@echo off
echo.
echo ===================================================
echo    ZKAudit -- Privacy-Preserving DeFi Audit
echo ===================================================
echo.

echo Installing backend dependencies...
cd backend
call npm install
cd ..

echo Installing frontend dependencies...
cd frontend
call npm install
cd ..

echo.
echo Starting backend on http://localhost:4000...
start "ZKAudit Backend" cmd /k "cd backend && node src/index.js"

timeout /t 2 /nobreak >nul

echo Starting frontend on http://localhost:3000...
echo.
echo ===================================================
echo   Frontend: http://localhost:3000
echo   Backend:  http://localhost:4000
echo ===================================================
echo.

cd frontend
call npm run dev
