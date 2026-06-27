@echo off
REM ============================================
REM  Seu Genio - Gerador de Instalador Windows
REM ============================================
echo.
echo [1/3] Instalando dependencias...
call npm install
if errorlevel 1 goto erro

echo.
echo [2/3] Compilando o app (Vite build para Electron)...
set ELECTRON=true
call npx vite build
if errorlevel 1 goto erro

echo.
echo [3/3] Gerando instalador .exe (NSIS)...
call npx electron-builder --win nsis --x64
if errorlevel 1 goto erro

echo.
echo ============================================
echo  PRONTO! Instalador gerado em: dist-electron\
echo  Arquivo: "Seu Genio - Gestor de Pedidos Setup 1.0.0.exe"
echo ============================================
pause
exit /b 0

:erro
echo.
echo ERRO durante o build. Verifique as mensagens acima.
pause
exit /b 1