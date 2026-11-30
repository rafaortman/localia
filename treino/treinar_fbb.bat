@echo off
title Treino fbb SDXL - nao feche esta janela
cd /d C:\dev\localia\fbb
if not exist 1050108.txt tar -xf legendas_fbb.zip
cd /d C:\dev\OneTrainer
call venv\Scripts\activate.bat
set HF_HUB_DISABLE_SYMLINKS=1
set HF_HUB_DISABLE_SYMLINKS_WARNING=1
python scripts\train.py --preset-path "training_presets\SDXL\#sdxl 1.0 LoRA.json" --config-path C:\dev\localia\treino\fbb_sdxl.json > C:\dev\localia\treino\treino.log 2>&1
echo ===== FIM ===== >> C:\dev\localia\treino\treino.log
