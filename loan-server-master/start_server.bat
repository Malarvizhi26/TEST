@echo off
echo Starting Django Loan Management Server...
echo.

cd /d "%~dp0"

echo Checking Python installation...
python --version
if %errorlevel% neq 0 (
    echo Python is not installed or not in PATH
    pause
    exit /b 1
)

echo.
echo Installing/Updating dependencies...
pip install -r requirements.txt

echo.
echo Running migrations...
python manage.py makemigrations
python manage.py migrate

echo.
echo Creating sample data...
python manage.py create_sample_data

echo.
echo Starting Django development server on http://localhost:8000
echo Backend API will be available at http://localhost:8000/api/
echo Admin panel available at http://localhost:8000/admin/
echo.
echo Default login credentials:
echo Username: admin
echo Password: admin123
echo.
echo Press Ctrl+C to stop the server
echo.
python manage.py runserver 0.0.0.0:8000

pause