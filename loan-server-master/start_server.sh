#!/bin/bash

echo "Starting Django Loan Management Server..."
echo

# Change to script directory
cd "$(dirname "$0")"

echo "Checking Python installation..."
if ! command -v python3 &> /dev/null; then
    echo "Python3 is not installed or not in PATH"
    exit 1
fi

python3 --version

echo
echo "Installing/Updating dependencies..."
pip3 install -r requirements.txt

echo
echo "Running migrations..."
python3 manage.py makemigrations
python3 manage.py migrate

echo
echo "Creating sample data..."
python3 manage.py create_sample_data

echo
echo "Starting Django development server on http://localhost:8000"
echo "Backend API will be available at http://localhost:8000/api/"
echo "Admin panel available at http://localhost:8000/admin/"
echo
echo "Default login credentials:"
echo "Username: admin"
echo "Password: admin123"
echo
echo "Press Ctrl+C to stop the server"
echo

python3 manage.py runserver 0.0.0.0:8000