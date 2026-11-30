@echo off
title Instalador OneTrainer
echo Instalador do OneTrainer - a janela vai ficar aberta ate o fim.
echo.
echo [1/3] Instalando Python 3.12 ao lado do 3.14 (pode pedir permissao de administrador)...
py -3.12 --version >nul 2>&1
if errorlevel 1 winget install --id Python.Python.3.12 -e --scope user --accept-package-agreements --accept-source-agreements
py -3.12 --version
if errorlevel 1 (
  echo    PYTHON 3.12 NAO FICOU DISPONIVEL
  goto fim
)
echo.
echo [2/3] Conferindo OneTrainer...
if not exist C:\dev\OneTrainer git clone https://github.com/Nerogar/OneTrainer.git C:\dev\OneTrainer
if not exist C:\dev\OneTrainer\install.bat (
  echo    FALHOU O DOWNLOAD
  goto fim
)
echo.
echo [3/3] Instalando dependencias, pode levar 15 a 30 minutos...
cd /d C:\dev\OneTrainer
call install.bat
:fim
echo.
echo ===== FIM =====
pause
