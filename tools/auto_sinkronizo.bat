@echo off
rem Sinkronizimi automatik i "Fjala e Shenjtë" (ikonat e reja -> Sinaksari -> GitHub Pages)
rem Me dritare (për ta parë): auto_sinkronizo.bat   ·   Në sfond: e nis Task Scheduler me pythonw.exe
cd /d "%~dp0.."
"C:\Users\MINUE\AppData\Local\Programs\Python\Python312\python.exe" -X utf8 "%~dp0auto_sinkronizo.py"
echo.
echo Shenimet: dist\auto_sinkronizo.log
pause
