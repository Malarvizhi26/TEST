@echo off
echo Testing Django Setup...
echo.

cd /d "%~dp0"

echo Checking Django installation...
python -c "import django; print('Django version:', django.get_version())"
if %errorlevel% neq 0 (
    echo Installing Django...
    pip install django djangorestframework django-cors-headers
)

echo.
echo Testing Django configuration...
python manage.py check
if %errorlevel% neq 0 (
    echo Django configuration has errors!
    pause
    exit /b 1
)

echo.
echo Django setup is correct!
echo You can now run start_server.bat to start the server.
pause