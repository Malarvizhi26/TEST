from django.core.management.base import BaseCommand
from django.utils import timezone
from datetime import timedelta
from myapp.models import CustomUser, Customer, LoanType, Loan, LoanDue, LoanSchedule
from decimal import Decimal


class Command(BaseCommand):
    help = 'Populate database with test data for loan management system'

    def handle(self, *args, **options):
        self.stdout.write(self.style.SUCCESS('Starting data insertion...'))

        # Create Master Admin
        admin_user, created = CustomUser.objects.get_or_create(
            email='admin@example.com',
            defaults={
                'username': 'admin',
                'role': 'master_admin',
                'first_name': 'Admin',
                'last_name': 'User',
                'is_staff': True,
                'is_superuser': True,
            }
        )
        if created:
            admin_user.set_password('admin123')
            admin_user.save()
            self.stdout.write(self.style.SUCCESS('✓ Created Master Admin'))
        else:
            self.stdout.write(self.style.WARNING('✓ Master Admin already exists'))

        # Create Collection Agents
        agents = []
        for i in range(1, 4):
            agent, created = CustomUser.objects.get_or_create(
                email=f'agent{i}@example.com',
                defaults={
                    'username': f'agent{i}',
                    'role': 'collection_agent',
                    'first_name': f'Agent',
                    'last_name': f'{i}',
                }
            )
            if created:
                agent.set_password('agent123')
                agent.save()
                self.stdout.write(self.style.SUCCESS(f'✓ Created Agent {i}'))
            agents.append(agent)

        # Create Loan Types
        loan_types_data = [
            {'name': 'Personal Loan', 'description': 'Loan for personal use'},
            {'name': 'Business Loan', 'description': 'Loan for business purposes'},
            {'name': 'Home Loan', 'description': 'Loan for home purchase'},
            {'name': 'Education Loan', 'description': 'Loan for education'},
        ]
        
        loan_types = []
        for lt_data in loan_types_data:
            lt, created = LoanType.objects.get_or_create(**lt_data)
            if created:
                self.stdout.write(self.style.SUCCESS(f'✓ Created Loan Type: {lt.name}'))
            loan_types.append(lt)

        # Create Customers
        customers_data = [
            {
                'customer_code': 'CUST001',
                'full_name': 'John Doe',
                'nickname': 'John',
                'phone': '9876543210',
                'email': 'john@example.com',
                'address': '123 Main St, City A',
                'aadhar_number': '123456789012',
            },
            {
                'customer_code': 'CUST002',
                'full_name': 'Jane Smith',
                'nickname': 'Jane',
                'phone': '9876543211',
                'email': 'jane@example.com',
                'address': '456 Oak Ave, City B',
                'aadhar_number': '234567890123',
            },
            {
                'customer_code': 'CUST003',
                'full_name': 'Robert Brown',
                'nickname': 'Bob',
                'phone': '9876543212',
                'email': 'robert@example.com',
                'address': '789 Pine Rd, City C',
                'aadhar_number': '345678901234',
            },
            {
                'customer_code': 'CUST004',
                'full_name': 'Emily Wilson',
                'nickname': 'Emily',
                'phone': '9876543213',
                'email': 'emily@example.com',
                'address': '321 Elm St, City D',
                'aadhar_number': '456789012345',
            },
            {
                'customer_code': 'CUST005',
                'full_name': 'Michael Johnson',
                'nickname': 'Mike',
                'phone': '9876543214',
                'email': 'michael@example.com',
                'address': '654 Maple Dr, City E',
                'aadhar_number': '567890123456',
            },
        ]

        customers = []
        for cust_data in customers_data:
            customer, created = Customer.objects.get_or_create(
                customer_code=cust_data['customer_code'],
                defaults=cust_data
            )
            if created:
                self.stdout.write(self.style.SUCCESS(f'✓ Created Customer: {customer.full_name}'))
            customers.append(customer)

        # Create Loans
        today = timezone.now().date()
        loans_data = [
            {
                'customer': customers[0],
                'loan_type': loan_types[0],
                'principal_amount': Decimal('50000.00'),
                'total_due_count': 12,
                'due_amount': Decimal('5000.00'),
                'interest_percentage': Decimal('10.00'),
                'repayment_mode': 'monthly',
                'loan_status': 'active',
                'created_by': admin_user.id,
            },
            {
                'customer': customers[1],
                'loan_type': loan_types[1],
                'principal_amount': Decimal('100000.00'),
                'total_due_count': 12,
                'due_amount': Decimal('10000.00'),
                'interest_percentage': Decimal('12.00'),
                'repayment_mode': 'monthly',
                'loan_status': 'active',
                'created_by': admin_user.id,
            },
            {
                'customer': customers[2],
                'loan_type': loan_types[2],
                'principal_amount': Decimal('75000.00'),
                'total_due_count': 12,
                'due_amount': Decimal('7500.00'),
                'interest_percentage': Decimal('11.00'),
                'repayment_mode': 'monthly',
                'loan_status': 'active',
                'created_by': admin_user.id,
            },
            {
                'customer': customers[3],
                'loan_type': loan_types[3],
                'principal_amount': Decimal('200000.00'),
                'total_due_count': 24,
                'due_amount': Decimal('10000.00'),
                'interest_percentage': Decimal('8.00'),
                'repayment_mode': 'monthly',
                'loan_status': 'active',
                'created_by': admin_user.id,
            },
            {
                'customer': customers[4],
                'loan_type': loan_types[0],
                'principal_amount': Decimal('30000.00'),
                'total_due_count': 6,
                'due_amount': Decimal('5500.00'),
                'interest_percentage': Decimal('9.00'),
                'repayment_mode': 'monthly',
                'loan_status': 'active',
                'created_by': admin_user.id,
            },
        ]

        loans = []
        for i, loan_data in enumerate(loans_data):
            loan, created = Loan.objects.get_or_create(
                customer=loan_data['customer'],
                defaults={**loan_data, 'created_at': today - timedelta(days=30*i)}
            )
            if created:
                self.stdout.write(self.style.SUCCESS(f'✓ Created Loan for {loan.customer.full_name}'))
            loans.append(loan)

        # Create Loan Schedules and Dues
        for loan in loans:
            for installment in range(1, min(7, loan.total_due_count + 1)):  # Create schedules for next 6 months
                due_date = today + timedelta(days=30*installment)
                
                schedule, created = LoanSchedule.objects.get_or_create(
                    loan=loan,
                    installment_no=installment,
                    defaults={
                        'due_date': due_date,
                        'principal_amount': loan.principal_amount / loan.total_due_count,
                        'interest_amount': (loan.principal_amount * loan.interest_percentage / 100) / loan.total_due_count,
                        'total_due': loan.due_amount,
                        'remaining_principal': loan.principal_amount - (loan.principal_amount / loan.total_due_count * installment),
                        'status': 'pending',
                        'assigned_to': agents[installment % len(agents)],
                    }
                )
                if created:
                    self.stdout.write(self.style.SUCCESS(
                        f'✓ Created Schedule {installment} for Loan {loan.loan_id}'
                    ))

                # Create Loan Due record
                due_status = 'paid' if installment <= 2 else 'pending'
                due, created = LoanDue.objects.get_or_create(
                    loan=loan,
                    due_number=installment,
                    defaults={
                        'due_date': due_date,
                        'due_amount': loan.due_amount,
                        'paid_amount': loan.due_amount if due_status == 'paid' else Decimal('0.00'),
                        'payment_method': 'cash' if due_status == 'paid' else None,
                        'payment_status': due_status,
                        'paid_at': due_date - timedelta(days=5) if due_status == 'paid' else None,
                    }
                )
                if created:
                    self.stdout.write(self.style.SUCCESS(
                        f'✓ Created Due {installment} for Loan {loan.loan_id}'
                    ))

        self.stdout.write(self.style.SUCCESS('\n✅ All test data inserted successfully!'))
        self.stdout.write(self.style.WARNING('\n📝 Test Credentials:'))
        self.stdout.write('  Admin: admin@example.com / admin123')
        self.stdout.write('  Agent 1: agent1@example.com / agent123')
        self.stdout.write('  Agent 2: agent2@example.com / agent123')
        self.stdout.write('  Agent 3: agent3@example.com / agent123')
