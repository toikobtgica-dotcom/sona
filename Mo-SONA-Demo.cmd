@echo off
setlocal
set "SONA_PORT=4174"
if /I "%~1"=="--stop" (
  powershell.exe -NoProfile -NonInteractive -Command "$port=4174; $listener=Get-NetTCPConnection -LocalAddress 127.0.0.1 -LocalPort $port -State Listen -ErrorAction SilentlyContinue; if (!$listener) {exit 0}; $process=Get-CimInstance Win32_Process -Filter ('ProcessId='+$listener.OwningProcess); if ($process.Name -eq 'node.exe' -and $process.CommandLine -match 'server\.cjs\W+--showcase(\s|$)') {Stop-Process -Id $listener.OwningProcess -ErrorAction Stop} else {Write-Error 'Port 4174 is in use by a different process'; exit 1}"
  exit /b
)
powershell.exe -NoProfile -NonInteractive -Command "try {$demo=Invoke-RestMethod -Uri 'http://127.0.0.1:4174/api/showcase' -TimeoutSec 1; if ($demo.roles.id -contains 'IS01') {exit 0}} catch {} ; exit 1"
if not errorlevel 1 (
  if /I not "%~1"=="--no-open" start "" "http://127.0.0.1:4174/"
  exit /b 0
)
call "%~dp0Mo-SONA-Campus.cmd" --showcase %1
