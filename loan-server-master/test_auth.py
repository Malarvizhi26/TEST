#!/usr/bin/env python
import os
import django
import sys

# Setup Django
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'LoanAppBackend.settings')
sys.path.insert(0, '/c/Users/kumar/Downloads/loan_backend-master/loan_backend-master')
django.setup()

from myapp.models import CustomUser
from rest_framework.authtoken.models import Token

# Test user exists
user = CustomUser.objects.get(email='admin@example.com')
print(f"✓ User exists: {user.email} ({user.role})")

# Create or get token
token, created = Token.objects.get_or_create(user=user)
print(f"✓ Token: {token.key}")
print(f"✓ Token created: {created}")

# Test request
from rest_framework.test import APIRequestFactory
from rest_framework.test import force_authenticate
from myapp.views import admin_kpis

factory = APIRequestFactory()
request = factory.get('/api/admin/dashboard/kpis/')
force_authenticate(request, user=user)

response = admin_kpis(request)
print(f"\n✓ Response status: {response.status_code}")
print(f"✓ Response data: {response.data}")
