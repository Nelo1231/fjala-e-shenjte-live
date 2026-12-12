@echo off
rem Fjala e Shenjte: ikonat e reja (ikonat_e_reja) -> Sinaksari -> GitHub Pages
cd /d "C:\Desktop\Fjala e shenjt*"
chcp 65001 >nul
py -X utf8 tools\auto_sinkronizo.py
echo.
echo Shenimet: dist\auto_sinkronizo.log
pause
