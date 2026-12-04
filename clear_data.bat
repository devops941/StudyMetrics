@echo off
setlocal
echo ============================================
echo   StudyMetrics - Full Data Cleanup Script
echo ============================================
echo.

cd /d "%~dp0backend"
if errorlevel 1 (
    echo [ERROR] Could not navigate to backend directory.
    exit /b 1
)

if exist "venv\Scripts\python.exe" (
    set "PYTHON_CMD=venv\Scripts\python.exe"
) else (
    set "PYTHON_CMD=python"
)

echo Running database and uploaded files cleanup...
%PYTHON_CMD% clear_db.py
if errorlevel 1 (
    echo.
    echo [ERROR] Data cleanup failed. Check MongoDB connection or Python environment.
    exit /b 1
)

echo.
echo [SUCCESS] All MongoDB records and uploaded files have been cleared!
endlocal
