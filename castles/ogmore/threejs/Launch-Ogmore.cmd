@echo off
setlocal
set "EDGE=%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe"
if not exist "%EDGE%" set "EDGE=%ProgramFiles%\Microsoft\Edge\Application\msedge.exe"
if not exist "%EDGE%" set "EDGE=%LOCALAPPDATA%\Microsoft\Edge\Application\msedge.exe"
if not exist "%EDGE%" (
  start "" "%~dp0Ogmore.html"
  exit /b
)
set "SITE=%~dp0"
start "" "%EDGE%" "--user-data-dir=%LOCALAPPDATA%\CastlesInTheirPrime\OgmoreEdge" --no-first-run --no-default-browser-check --enable-gpu --use-angle=d3d11 --force_high_performance_gpu --new-window "file:///%SITE:\=/%Ogmore.html?stats=1#offices"
endlocal
