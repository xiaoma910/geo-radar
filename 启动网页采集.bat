@echo off
setlocal
cd /d "%~dp0"
python -V >nul 2>&1
if not errorlevel 1 (
    python -B "%~dp0server.py" %*
) else (
    py -3 -B "%~dp0server.py" %*
)
if errorlevel 1 (
    echo Python 3.10+ is required. You can always open index.html for offline mode.
    pause
)

