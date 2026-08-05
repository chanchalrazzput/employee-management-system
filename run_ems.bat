@echo off
echo ============================================================
echo      Starting Employee Management System (Full Stack)
echo ============================================================
echo.
cd /d "%~dp0"
apache-maven-3.9.8\bin\mvn.cmd exec:java -Dexec.mainClass="com.ems.main.Main"
echo.
echo Application stopped.
pause