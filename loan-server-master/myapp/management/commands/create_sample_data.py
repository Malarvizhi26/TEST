from django.core.management.base import BaseCommand
from myapp.models import CustomUser, Customer, LoanType, Loan, LoanSchedule
from django.utils import timezone
from datetime import datetime, timedelta
import random

class Command(BaseCommand):
    help = 'Create sample data for testing'

    def handle(self, *args, **options):
        self.stdout.write('Creating sample data...')
        
        # Create admin user if not exists
        if not CustomUser.objects.filter(username='admin').exists():
            admin = CustomUser.objects.create_superuser(
                username='admin',
                email='admin@example.com',
                password='admin123',
                role='master_admin'
            )
            self.stdout.write(f'Created admin user: {admin.username}')
        
        # Create collection agents
        for i in range(3):
            if not CustomUser.objects.filter(username=f'agent{i+1}').exists():
                agent = CustomUser.objects.create_user(
                    username=f'agent{i+1}',
                    email=f'agent{i+1}@example.com',
                    password='agent123',
                    role='collection_agent'
                )
                self.stdout.write(f'Created agent: {agent.username}')
        
        # Create loan types
        loan_types_data = [
            {'name': 'Personal Loan', 'description': 'Personal loan for individual needs'},
            {'name': 'Business Loan', 'description': 'Loan for business purposes'},
            {'name': 'Home Loan', 'description': 'Loan for purchasing home'},
        ]
        
        for lt_data in loan_types_data:
            loan_type, created = LoanType.objects.get_or_create(
                name=lt_data['name'],
                defaults={'description': lt_data['description']}
            )
            if created:
                self.stdout.write(f'Created loan type: {loan_type.name}')
        
        # Create customers
        customers_data = [
            {'name': 'John Doe', 'email': 'john@example.com', 'phone': '9876543210'},
            {'name': 'Jane Smith', 'email': 'jane@example.com', 'phone': '9876543211'},
            {'name': 'Bob Johnson', 'email': 'bob@example.com', 'phone': '9876543212'},
            {'name': 'Alice Brown', 'email': 'alice@example.com', 'phone': '9876543213'},
            {'name': 'Charlie Wilson', 'email': 'charlie@example.com', 'phone': '9876543214'},
        ]
        
        for i, cust_data in enumerate(customers_data):
            customer, created = Customer.objects.get_or_create(
                email=cust_data['email'],
                defaults={
                    'customer_code': f'CUST{str(i+1).zfill(3)}',
                    'name': cust_data['name'],
                    'phone': cust_data['phone'],
                    'address': f'{i+1}23 Main Street',
                    'city': 'Mumbai',
                    'state': 'Maharashtra',
                    'pincode': '400001',
                    'aadhar_no': f'1234-5678-{str(i+1).zfill(4)}',
                    'pan_no': f'ABCDE{str(i+1).zfill(4)}F',
                    'status': 'active',
                    'kyc_status': 'verified'
                }
            )
            if created:
                self.stdout.write(f'Created customer: {customer.name}')
        
        # Create loans
        customers = Customer.objects.all()
        loan_types = LoanType.objects.all()
        admin_user = CustomUser.objects.filter(role='master_admin').first()
        
        for i, customer in enumerate(customers[:3]):  # Create 3 loans
            loan, created = Loan.objects.get_or_create(
                customer=customer,
                defaults={
                    'application_no': f'LOAN{str(i+1).zfill(6)}',
                    'loan_type': random.choice(loan_types),
                    'principal_amount': random.choice([50000, 100000, 200000, 300000]),
                    'tenure': random.choice([12, 24, 36, 48]),
                    'due_amount': 5000,
                    'interest_percentage': random.choice([10.5, 12.0, 14.5]),
                    'repayment_mode': 'monthly',
                    'loan_status': random.choice(['active', 'pending', 'approved']),
                    'purpose': 'Personal use',
                    'created_by': admin_user.id if admin_user else 1
                }
            )
            if created:
                self.stdout.write(f'Created loan: {loan.application_no}')
                
                # Create loan schedules for active loans
                if loan.loan_status == 'active':
                    for month in range(1, loan.tenure + 1):
                        due_date = timezone.now().date() + timedelta(days=30 * month)
                        schedule, created = LoanSchedule.objects.get_or_create(
                            loan=loan,
                            installment_no=month,
                            defaults={
                                'due_date': due_date,
                                'total_due': loan.due_amount,
                                'principal_amount': loan.due_amount * 0.8,
                                'interest_amount': loan.due_amount * 0.2,
                                'outstanding_balance': loan.principal_amount - (loan.due_amount * month),
                                'status': random.choice(['pending', 'paid', 'overdue']) if month <= 6 else 'pending'
                            }
                        )
        
        self.stdout.write(self.style.SUCCESS('Sample data created successfully!'))