@echo off
setlocal EnableDelayedExpansion
REM Actualiza los resultados del CN Prat: descarga lo nuevo de la temporada en curso y regenera JSON/CSV.
REM Pon este fichero en la misma carpeta que descargar_pdfs_fcn.py y procesar_cnprat.py.
cd /d "%~dp0"
chcp 65001 >nul

set SEM=
if exist semillas.txt set SEM=--semillas semillas.txt

echo === 1/3 Descargando resultados nuevos (temporada actual) ===
python descargar_pdfs_fcn.py --solo-temporada-actual --filtrar-prat %SEM%
if errorlevel 1 echo (La descarga ha dado un error; se procesa lo que haya.)

echo.
echo === 2/3 Procesando PDFs y Lenex ===
python procesar_cnprat.py
if errorlevel 1 goto error

echo.
echo === 3/3 Preparando la web (web_publicar) ===
python publicar_web.py
if errorlevel 1 goto error

REM La web de marcas se publica con la web del club (GitHub Pages).
echo Para publicarla: commit y push del repositorio de la web (cnprat/cnprat.github.io).

echo.
type salida\novedades.txt
echo.
pause
exit /b 0

:error
echo Ha habido un error al procesar. Copia el mensaje y pasalo para revisarlo.
pause
exit /b 1
