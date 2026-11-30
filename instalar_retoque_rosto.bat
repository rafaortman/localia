@echo off
chcp 65001 >nul
title Instalar retoque do rosto (Impact Pack)
echo Feche o localia antes de continuar. O ComfyUI precisa estar fechado.
pause
set CU=C:\Users\rafao\AppData\Local\Comfy-Desktop\ComfyUI-Installs\ComfyUI\ComfyUI
set PY=%CU%\.venv\Scripts\python.exe
if not exist "%PY%" (echo ERRO: nao achei o Python do ComfyUI em %PY% & pause & exit /b 1)

echo.
echo [1/4] Baixando os nos (Impact Pack e Subpack)...
cd /d "%CU%\custom_nodes"
if not exist ComfyUI-Impact-Pack git clone https://github.com/ltdrdata/ComfyUI-Impact-Pack
if not exist ComfyUI-Impact-Subpack git clone https://github.com/ltdrdata/ComfyUI-Impact-Subpack
if not exist ComfyUI-Impact-Pack\requirements.txt (echo ERRO: o download do Impact Pack falhou & pause & exit /b 1)
if not exist ComfyUI-Impact-Subpack\requirements.txt (echo ERRO: o download do Subpack falhou & pause & exit /b 1)

echo.
echo [2/4] Conferindo o pip do ComfyUI...
"%PY%" -m pip --version >nul 2>&1 || "%PY%" -m ensurepip --upgrade

echo.
echo [3/4] Instalando as dependencias (pode levar alguns minutos)...
"%PY%" -m pip install -r ComfyUI-Impact-Pack\requirements.txt
"%PY%" -m pip install -r ComfyUI-Impact-Subpack\requirements.txt

echo.
echo [4/4] Baixando o detector de rosto (face_yolov8m.pt)...
if not exist "%CU%\models\ultralytics\bbox" mkdir "%CU%\models\ultralytics\bbox"
if not exist "%CU%\models\ultralytics\segm" mkdir "%CU%\models\ultralytics\segm"
if not exist "%CU%\models\ultralytics\bbox\face_yolov8m.pt" curl -L -o "%CU%\models\ultralytics\bbox\face_yolov8m.pt" https://huggingface.co/Bingsu/adetailer/resolve/main/face_yolov8m.pt

echo.
"%PY%" -c "import ultralytics, cv2; print('Dependencias OK: ultralytics', ultralytics.__version__)"
for %%F in ("%CU%\models\ultralytics\bbox\face_yolov8m.pt") do echo Detector: %%~zF bytes
echo.
echo ===== FIM ===== Pode abrir o localia.
pause
