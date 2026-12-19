@echo off
setlocal
if exist "%~dp0tmp\branchfold-node.txt" set /p "BRANCHFOLD_NODE="<"%~dp0tmp\branchfold-node.txt"
if not defined BRANCHFOLD_NODE set "BRANCHFOLD_NODE=node"
"%BRANCHFOLD_NODE%" "%~dp0plugins\branchfold\server.mjs" --local --open --codex --antigravity
if errorlevel 1 pause
