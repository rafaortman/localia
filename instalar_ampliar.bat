@echo off
chcp 65001 >nul
title Instalar ampliacao (Ultimate SD Upscale)
echo Feche o localia e espere uns 4 minutos antes de continuar (o ComfyUI precisa estar fechado).
pause
set CU=C:\Users\rafao\AppData\Local\Comfy-Desktop\ComfyUI-Installs\ComfyUI\ComfyUI
if not exist "%CU%\custom_nodes" (echo ERRO: nao achei o ComfyUI em %CU% & pause & exit /b 1)

echo.
echo [1/2] Baixando o no Ultimate SD Upscale...
cd /d "%CU%\custom_nodes"
if not exist ComfyUI_UltimateSDUpscale git clone --recursive https://github.com/ssitu/ComfyUI_UltimateSDUpscale
cd ComfyUI_UltimateSDUpscale
git submodule update --init --recursive
if not exist repositories\ultimate_sd_upscale\scripts (echo ERRO: o download do submodulo falhou & pause & exit /b 1)

echo.
echo [2/2] Baixando o modelo de ampliacao (4x-UltraSharp, ~65 MB)...
if not exist "%CU%\models\upscale_models" mkdir "%CU%\models\upscale_models"
if not exist "%CU%\models\upscale_models\4x-UltraSharp.pth" curl -L -o "%CU%\models\upscale_models\4x-UltraSharp.pth" https://huggingface.co/lokCX/4x-Ultrasharp/resolve/main/4x-UltraSharp.pth
for %%F in ("%CU%\models\upscale_models\4x-UltraSharp.pth") do echo Modelo: %%~zF bytes

echo.
echo ===== FIM ===== Pode abrir o localia.
pause
