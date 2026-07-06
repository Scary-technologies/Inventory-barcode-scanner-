@echo off
title FlexiScan Offline Inventory - HTTP Mode
color 0E
echo ==========================================================
echo          F L E X I S C A N   I N V E N T O R Y
echo                  H T T P S   O F F
echo ==========================================================
echo.
echo [1/3] Configuring Environment...
set USE_HTTPS=false
set NODE_ENV=production

echo [2/3] Building Application Assets...
call npm run build

echo [3/3] Launching Web Server on Port 3000...
echo.
echo ----------------------------------------------------------
echo  Web Application: http://localhost:3000
echo ----------------------------------------------------------
echo.
call npm start
pause
