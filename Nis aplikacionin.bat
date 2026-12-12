@echo off
chcp 65001 >nul
title Fjala e Shenjte
cd /d "%~dp0"
echo.
echo   Fjala e Shenjte po niset...
echo   Mos e mbyll kete dritare sa kohe perdor aplikacionin.
echo.
start "" "http://localhost:8765/"
py -m http.server 8765 --bind 127.0.0.1 || python -m http.server 8765 --bind 127.0.0.1
pause
