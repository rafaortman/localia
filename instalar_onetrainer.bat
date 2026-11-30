@echo off
title Instalador OneTrainer
echo Instalador do OneTrainer - a janela vai ficar aberta ate o fim.
echo.
cd /d C:\dev
echo [1/4] Git:
where git
if errorlevel 1 echo    GIT NAO ENCONTRADO
echo.
echo [2/4] Python:
python --version
py -0p
echo.
echo [3/4] Baixando OneTrainer...
if not exist C:\dev\OneTrainer git clone https://github.com/Nerogar/OneTrainer.git C:\dev\OneTrainer
if not exist C:\dev\OneTrainer\install.bat (
  echo    FALHOU O DOWNLOAD
  goto fim
)
echo.
echo [4/4] Instalando dependencias, pode levar 15 a 30 minutos...
cd /d C:\dev\OneTrainer
call install.bat
:fim
echo.
echo ===== FIM =====
pause
