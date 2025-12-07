@echo off
echo ========================================
echo   Earning Platform Backend Server
echo ========================================
echo.
echo Installing dependencies...
call npm install
echo.
echo Starting server...
echo Server will be available at: http://localhost:3000
echo.
echo Press Ctrl+C to stop the server
echo.
call npm start
