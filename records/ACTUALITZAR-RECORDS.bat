@echo off
rem Genera dades\records.js a partir dels Excel de records\excel\ (vegeu COM-ACTUALITZAR.md)
python -c "import xlrd" 2>nul || python -m pip install --quiet xlrd
python "%~dp0generar_records.py"
python -c "import openpyxl" 2>nul || python -m pip install --quiet openpyxl
python "%~dp0exportar_excel.py"
echo.
echo Revisa records\revisio.txt i, si tot va be, fes commit i push.
pause
