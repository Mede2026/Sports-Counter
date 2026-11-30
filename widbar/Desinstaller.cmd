@echo off
rem Double-clic : retire le widget Sports Counter de WidBar.
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0install.ps1" -Uninstall
pause
