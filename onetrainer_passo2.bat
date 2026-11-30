@echo off
title Instalador OneTrainer - passo 2
echo [1/2] Criando o ambiente do OneTrainer com o Python 3.12...
set PY312=
for /f "delims=" %%i in ('py -3.12 -c "import sys;print(sys.executable)"') do set "PY312=%%i"
echo    Python 3.12 em: %PY312%
if "%PY312%"=="" (
  echo    NAO ACHEI O PYTHON 3.12
  goto fim
)
cd /d C:\dev\OneTrainer
if exist venv if not exist venv\Scripts\python.exe rmdir /s /q venv
if not exist venv\Scripts\python.exe "%PY312%" -m venv venv
if not exist venv\Scripts\python.exe (
  echo    FALHOU A CRIACAO DO AMBIENTE
  goto fim
)
venv\Scripts\python.exe --version
echo.
echo [2/2] Instalando dependencias, pode levar 15 a 30 minutos...
call install.bat
:fim
echo.
echo ===== FIM =====
pause
