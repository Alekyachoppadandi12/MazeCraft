@echo off
title MAZE CRAFT — Java Spring Boot Backend
echo ========================================================
echo   MAZE CRAFT : Starting Spring Boot REST API (Port 8080)
echo ========================================================
echo.

REM Configure JAVA_HOME automatically if not already set
if not defined JAVA_HOME (
    if exist "C:\Program Files\Java\jdk-21.0.11\bin\java.exe" (
        set "JAVA_HOME=C:\Program Files\Java\jdk-21.0.11"
    ) else if exist "C:\Program Files\Java\latest\bin\java.exe" (
        set "JAVA_HOME=C:\Program Files\Java\latest"
    )
)

if defined JAVA_HOME (
    set "PATH=%JAVA_HOME%\bin;%PATH%"
    echo Using JAVA_HOME: %JAVA_HOME%
) else (
    echo Using system Java from PATH
)

REM Find Maven (global mvn or portable local Maven)
where mvn >nul 2>nul
if %ERRORLEVEL% EQU 0 (
    set "MVN_CMD=mvn"
) else if exist "%~dp0..\.tools\apache-maven-3.9.9\bin\mvn.cmd" (
    set "MVN_CMD=%~dp0..\.tools\apache-maven-3.9.9\bin\mvn.cmd"
) else (
    echo [ERROR] Maven was not found! Please install Apache Maven or check README.md.
    pause
    exit /b 1
)

echo Using Maven: %MVN_CMD%
echo.
cd /d "%~dp0backend"
call "%MVN_CMD%" spring-boot:run
pause
