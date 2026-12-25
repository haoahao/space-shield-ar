@echo off
chcp 65001 >nul
cd /d "%~dp0"
set PYTHONUTF8=1
where py >nul 2>nul && py -3 -c "1" >nul 2>nul && (py -3 serve.py & goto end)
if exist "%USERPROFILE%\miniconda3\python.exe" ("%USERPROFILE%\miniconda3\python.exe" serve.py & goto end)
python serve.py
:end
pause
