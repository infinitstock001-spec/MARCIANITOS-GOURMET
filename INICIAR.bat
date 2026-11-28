@echo off
cd /d "%~dp0"
echo Iniciando Marcianitos Gourmet...
start "Servidor Marcianitos" /B node server.js
timeout /t 2 >nul
start "" http://localhost:3000/
start "" http://localhost:3000/admin.html
echo.
echo Tienda:  http://localhost:3000/
echo Panel:   http://localhost:3000/admin.html
echo PIN:     marcianitos  (cambialo en server.js o con ADMIN_PIN)
echo.
echo Cerrá esta ventana para detener el aviso. El servidor sigue corriendo.
pause
