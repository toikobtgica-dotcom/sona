@echo off
setlocal
chcp 65001 >nul
set "SONA_SERVER=%~dp0server.cjs"
if not exist "%SONA_SERVER%" set "SONA_SERVER=%~dp0..\..\sona-campus-mvp\server.cjs"
if not exist "%SONA_SERVER%" set "SONA_SERVER=%~dp0sona-campus-mvp\server.cjs"
if not exist "%SONA_SERVER%" (
  echo Khong tim thay may chu SONA. Hay giai nen goi ma nguon va mo tep nay trong sona-campus-mvp.
  pause
  exit /b 1
)
set "SONA_NODE="
for /f "delims=" %%N in ('where.exe node.exe 2^>nul') do if not defined SONA_NODE set "SONA_NODE=%%N"
if not defined SONA_NODE if exist "%ProgramFiles%\nodejs\node.exe" set "SONA_NODE=%ProgramFiles%\nodejs\node.exe"
if not defined SONA_NODE for /f "delims=" %%P in ('powershell.exe -NoProfile -NonInteractive -Command "$pkg=Get-AppxPackage -Name 'OpenAI.CodexPrimaryRuntime*' -ErrorAction SilentlyContinue; if($pkg){@($pkg)[0].InstallLocation}" 2^>nul') do if exist "%%P\dependencies\node\bin\node.exe" set "SONA_NODE=%%P\dependencies\node\bin\node.exe"
if not defined SONA_NODE (
  echo Can Node.js 20 tro len de chay SONA Campus.
  pause
  exit /b 1
)
title SONA Campus
if /I "%~1"=="--showcase" (
  title SONA Campus Demo
  if /I "%~2"=="--no-open" (
    "%SONA_NODE%" "%SONA_SERVER%" --showcase
  ) else (
    "%SONA_NODE%" "%SONA_SERVER%" --showcase --open
  )
) else if /I "%~1"=="--no-open" (
  "%SONA_NODE%" "%SONA_SERVER%"
) else (
  "%SONA_NODE%" "%SONA_SERVER%" --open
)
if errorlevel 1 pause
