@echo off
setlocal
if exist "%~dp0tmp\branchfold-node.txt" set /p "BRANCHFOLD_NODE="<"%~dp0tmp\branchfold-node.txt"
if defined BRANCHFOLD_NODE if not exist "%BRANCHFOLD_NODE%" set "BRANCHFOLD_NODE="
if not defined BRANCHFOLD_NODE (
  where node >nul 2>nul && set "BRANCHFOLD_NODE=node"
)
if not defined BRANCHFOLD_NODE if exist "%ProgramFiles%\nodejs\node.exe" set "BRANCHFOLD_NODE=%ProgramFiles%\nodejs\node.exe"
if not defined BRANCHFOLD_NODE if exist "%LOCALAPPDATA%\Programs\nodejs\node.exe" set "BRANCHFOLD_NODE=%LOCALAPPDATA%\Programs\nodejs\node.exe"
if not defined BRANCHFOLD_NODE (
  for /f "usebackq delims=" %%I in (`powershell -NoProfile -NonInteractive -Command "$p = @(Get-ChildItem -Path \"$env:APPDATA\nvm\*\node.exe\",\"$env:LOCALAPPDATA\fnm_multishells\*\node.exe\",\"$env:ProgramFiles\WindowsApps\OpenAI.Codex*\dependencies\node\bin\node.exe\" -ErrorAction SilentlyContinue | Sort-Object LastWriteTime -Descending | Select-Object -First 1 -ExpandProperty FullName); if ($p) { $p }"`) do set "BRANCHFOLD_NODE=%%I"
)
if not defined BRANCHFOLD_NODE (
  echo Branchfold requires Node.js 20 or later. Please install Node.js from https://nodejs.org/ and run Setup-Branchfold.cmd again.
  pause
  exit /b 1
)
"%BRANCHFOLD_NODE%" "%~dp0scripts\setup.mjs" %*
echo.
pause
