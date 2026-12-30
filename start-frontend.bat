@echo off
title MAZE CRAFT — Frontend Static Server (Port 5500)
echo ========================================================
echo   MAZE CRAFT : Starting Frontend Server (Port 5500)
echo ========================================================
echo.

REM Use JDK 21 built-in jwebserver (zero Python / Node.js needed!)
set "JWS=jwebserver"
if exist "C:\Program Files\Java\jdk-21.0.11\bin\jwebserver.exe" (
    set "JWS=C:\Program Files\Java\jdk-21.0.11\bin\jwebserver.exe"
)

echo Opening http://127.0.0.1:5500/index.html in your browser...
start "" "http://127.0.0.1:5500/index.html"
echo.
echo Serving folder: %~dp0frontend
echo Keep this window open while using MAZE CRAFT.
echo Press Ctrl+C to stop the server.
echo.
"%JWS%" -b 127.0.0.1 -p 5500 -d "%~dp0frontend"
pause
