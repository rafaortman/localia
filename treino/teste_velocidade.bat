@echo off
title Teste de velocidade - fbb SDXL
cd /d C:\dev\localia\fbb
if not exist 1050108.txt (
  echo Extraindo legendas...
  tar -xf legendas_fbb.zip
)
cd /d C:\dev\OneTrainer
call venv\Scripts\activate.bat
set HF_HUB_DISABLE_SYMLINKS=1
set HF_HUB_DISABLE_SYMLINKS_WARNING=1
echo.
echo TESTE: deixe rodar ate aparecer a barra de passos (ex: 12/3600) por 2-3 minutos,
echo anote os segundos por passo (s/it) e feche a janela.
echo.
python scripts\train.py --preset-path "training_presets\SDXL\#sdxl 1.0 LoRA.json" --config-path C:\dev\localia\treino\fbb_sdxl.json
echo.
echo ===== FIM =====
pause
