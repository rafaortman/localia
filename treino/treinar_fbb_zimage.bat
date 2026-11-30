@echo off
title Treino fbb Z-Image - nao feche esta janela
cd /d C:\dev\localia\fbb
if not exist 1050108.txt tar -xf legendas_fbb.zip
cd /d C:\dev\OneTrainer
call venv\Scripts\activate.bat
set HF_HUB_DISABLE_SYMLINKS=1
set HF_HUB_DISABLE_SYMLINKS_WARNING=1
set CFG=C:\dev\localia\treino\fbb_zimage.json
findstr /c:"COMFY_LORA" modules\util\enum\ModelFormat.py >nul || set CFG=C:\dev\localia\treino\fbb_zimage_diffusers.json
echo Config: %CFG% > C:\dev\localia\treino\treino_zimage.log
python scripts\train.py --preset-path "training_presets\Z-Image\#z-image DeTurbo LoRA 8GB.json" --config-path %CFG% >> C:\dev\localia\treino\treino_zimage.log 2>&1
echo ===== FIM ===== >> C:\dev\localia\treino\treino_zimage.log
