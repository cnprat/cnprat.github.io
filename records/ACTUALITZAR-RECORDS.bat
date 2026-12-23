@echo off
rem Genera dades\records.js a partir de records\Records CN Prat.xlsx (vegeu COM-ACTUALITZAR.md)
set PY=python
where py >nul 2>nul && set PY=py
%PY% -c "import openpyxl" 2>nul || %PY% -m pip install --quiet openpyxl
echo Que has canviat? (sortira al registre de canvis; Intro per deixar-ho en blanc)
set NOTA=
set /p NOTA=^>
%PY% "%~dp0importar_excel.py" --nota "%NOTA%"
echo.
echo Obre records.html per comprovar-ho i, si tot va be, fes commit i push.
pause
