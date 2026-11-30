@echo off
chcp 65001 >nul
title Instalar face swap (ReActor)
echo Feche o localia e espere uns 4 minutos antes de continuar (o ComfyUI precisa estar fechado).
pause
set CU=C:\Users\rafao\AppData\Local\Comfy-Desktop\ComfyUI-Installs\ComfyUI\ComfyUI
set PY=%CU%\.venv\Scripts\python.exe
if not exist "%PY%" (echo ERRO: nao achei o Python do ComfyUI em %PY% & pause & exit /b 1)

echo.
echo [1/3] Baixando o no ReActor...
cd /d "%CU%\custom_nodes"
if not exist ComfyUI-ReActor git clone https://github.com/Gourieff/ComfyUI-ReActor
if not exist ComfyUI-ReActor\install.py (echo ERRO: o download do ReActor falhou & pause & exit /b 1)

echo.
echo [2/3] Instalando dependencias e o modelo de troca (inswapper_128, ~550 MB)...
cd /d "%CU%\custom_nodes\ComfyUI-ReActor"
"%PY%" install.py
if errorlevel 1 (echo ERRO na instalacao do ReActor & pause & exit /b 1)

echo.
echo [3/3] Baixando o restaurador de rosto (GFPGAN 1.4, ~350 MB)...
if not exist "%CU%\models\facerestore_models" mkdir "%CU%\models\facerestore_models"
if not exist "%CU%\models\facerestore_models\GFPGANv1.4.pth" curl -L -o "%CU%\models\facerestore_models\GFPGANv1.4.pth" https://huggingface.co/datasets/Gourieff/ReActor/resolve/main/models/facerestore_models/GFPGANv1.4.pth

echo.
for %%F in ("%CU%\models\insightface\inswapper_128.onnx") do echo Modelo de troca: %%~zF bytes
for %%F in ("%CU%\models\facerestore_models\GFPGANv1.4.pth") do echo Restaurador: %%~zF bytes
echo.
echo ===== FIM ===== Pode abrir o localia.
pause
