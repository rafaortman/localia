@echo off
chcp 65001 >nul
title localia - commit e push
cd /d C:\dev\localia
git rm -r -q --cached --ignore-unmatch fbb treino/workspace treino/workspace_zimage treino/cache treino/cache_zimage >nul 2>&1
git add -A
echo Arquivos que vao no commit:
git status --short
echo.
git commit -q -F commit_msg.txt
if errorlevel 1 (echo ERRO no commit & pause & exit /b 1)
git push origin main
if errorlevel 1 (echo ERRO no push & pause & exit /b 1)
del commit_msg.txt
echo.
git log -1 --oneline
echo ===== FIM =====
pause
