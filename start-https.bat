@echo off
title FlexiScan Offline Inventory - HTTPS Mode
color 0B
echo ==========================================================
echo          F L E X I S C A N   I N V E N T O R Y
echo                 H T T P S   M O D E
echo ==========================================================
echo.
echo [1/3] Configuring Environment...
set USE_HTTPS=true
set NODE_ENV=production

echo [2/3] Building Application Assets...
call npm run build

echo [3/3] Launching Secure Web Server on Port 3000...
echo.
echo ----------------------------------------------------------
echo  Web Application: https://localhost:3000
echo ----------------------------------------------------------
echo.
call npm start
pause
