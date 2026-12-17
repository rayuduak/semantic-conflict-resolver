@echo off
setlocal

set "ROOT=%~dp0"
cd /d "%ROOT%"

set "PY=%ROOT%.venv\Scripts\python.exe"

echo ========================================
echo  Ericsson SMO Resolver - Starting up
echo ========================================
echo.

if not exist "%PY%" (
    echo Project venv not found. Creating it at .venv ...
    python -m venv "%ROOT%.venv"
    if errorlevel 1 (
        echo.
        echo ERROR: Could not create the virtual environment.
        echo Make sure Python is installed and on your PATH.
        pause
        exit /b 1
    )
    echo Installing backend dependencies ...
    "%PY%" -m pip install --upgrade pip
    "%PY%" -m pip install -r "%ROOT%backend\requirements.txt"
    if errorlevel 1 (
        echo.
        echo ERROR: Dependency installation failed.
        pause
        exit /b 1
    )
)

if not exist "%ROOT%frontend\node_modules" (
    echo Frontend dependencies not found. Running npm install ...
    pushd "%ROOT%frontend"
    call npm install
    popd
)

echo [1/2] Starting backend (FastAPI on http://localhost:8000) ...
start "SMO Backend" cmd /k "cd /d "%ROOT%" && "%PY%" -m uvicorn backend.main:app --reload --port 8000"

echo Waiting 5 seconds for the backend to come up ...
timeout /t 5 /nobreak >nul

echo [2/2] Starting frontend (Vite on http://localhost:5173) ...
start "SMO Frontend" cmd /k "cd /d "%ROOT%frontend" && npm run dev"

echo.
echo Both services are launching in separate windows.
echo   Backend : http://localhost:8000
echo   Frontend: http://localhost:5173
echo.
echo Close those windows to stop the servers.

endlocal
