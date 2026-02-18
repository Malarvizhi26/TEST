from django.core.management.base import BaseCommand
from django.utils import timezone
from decimal import Decimal
import random
from datetime import timedelta
from myapp.models import *

class Command(BaseCommand):
    help = 'Create sample data for agent dashboard'

    def handle(self, *args, **options):
        self.stdout.write('Creating sample data for agent dashboard...')
        
        # Create sample customers
        customers_data = [
            {'name': 'Rajesh Kumar', 'phone': '+91 98765 43210', 'email': 'rajesh@example.com', 'city': 'Mumbai'},
            {'name': 'Priya Sharma', 'phone': '+91 87654 32109', 'email': 'priya@example.com', 'city': 'Delhi'},
            {'name': 'Mohammed Ali', 'phone': '+91 76543 21098', 'email': 'mohammed@example.com', 'city': 'Bangalore'},
            {'name': 'Lakshmi Devi', 'phone': '+91 65432 10987', 'email': 'lakshmi@example.com', 'city': 'Chennai'},
            {'name': 'Suresh Reddy', 'phone': '+91 99887 76655', 'email': 'suresh@example.com', 'city': 'Hyderabad'},
            {'name': 'Anita Singh', 'phone': '+91 88776 65544', 'email': 'anita@example.com', 'city': 'Pune'},
            {'name': 'Venkat Rao', 'phone': '+91 77665 54433', 'email': 'venkat@example.com', 'city': 'Kolkata'},
            {'name': 'Kavitha Nair', 'phone': '+91 66554 43322', 'email': 'kavitha@example.com', 'city': 'Kochi'},
        ]
        
        customers = []
        for data in customers_data:
            customer, created = Customer.objects.get_or_create(
                phone=data['phone'],
                defaults={
                    'name': data['name'],
                    'email': data['email'],
                    'city': data['city'],
                    'address': f"123 Main Street, {data['city']}",
                    'status': 'active',
                    'kyc_status': 'verified'
                }
            )
            customers.append(customer)
            if created:
                self.stdout.write(f'Created customer: {customer.name}')
        
        # Create loan type
        loan_type, created = LoanType.objects.get_or_create(
            name='Personal Loan',
            defaults={'description': 'Personal loan for various purposes'}
        )
        
        # Create collection agent
        agent, created = CustomUser.objects.get_or_create(
            email='agent@example.com',
            defaults={
                'username': 'agent',
                'role': 'collection_agent',
                'phone': '+91 99999 88888',
                'area': 'Mumbai Central',
                'collection_target': Decimal('50000'),
                'agent_status': 'active'
            }
        )
        if created:
            agent.set_password('agent123')
            agent.save()
            self.stdout.write(f'Created agent: {agent.email}')
        
        # Create loans
        loan_amounts = [50000, 75000, 100000, 150000, 200000, 125000, 80000, 60000]
        loans = []
        
        for i, customer in enumerate(customers):
            loan, created = Loan.objects.get_or_create(
                customer=customer,
                defaults={
                    'application_no': f'APP{2024}{i+1:04d}',
                    'customer_name': customer.name,
                    'customer_phone': customer.phone,
                    'loan_type': loan_type,
                    'principal_amount': Decimal(str(loan_amounts[i])),
                    'tenure': random.choice([12, 18, 24, 36]),
                    'due_amount': Decimal(str(loan_amounts[i] // 12)),
                    'interest_percentage': Decimal('12.5'),
                    'repayment_mode': 'monthly',
                    'loan_status': 'active',
                    'purpose': 'Personal use',
                    'created_by': 1
                }
            )
            loans.append(loan)
            if created:
                self.stdout.write(f'Created loan: {loan.application_no}')
        
        # Create loan schedules
        today = timezone.now().date()
        
        for loan in loans:
            # Create schedules for each loan
            for installment in range(1, loan.tenure + 1):
                due_date = today + timedelta(days=30 * (installment - 1))
                
                # Make some past due dates for realistic data
                if installment <= 3:
                    due_date = today - timedelta(days=30 * (3 - installment))
                
                schedule, created = LoanSchedule.objects.get_or_create(
                    loan=loan,
                    installment_no=installment,
                    defaults={
                        'due_date': due_date,
                        'principal_amount': loan.principal_amount / loan.tenure,
                        'interest_amount': loan.principal_amount * loan.interest_percentage / 100 / 12,
                        'total_due': loan.due_amount,
                        'remaining_principal': loan.principal_amount - (loan.principal_amount / loan.tenure * (installment - 1)),
                        'status': 'paid' if installment <= 2 else ('overdue' if due_date < today else 'pending'),
                        'assigned_to': agent
                    }
                )
                
                if created and installment <= 2:
                    # Create loan due records for paid installments
                    LoanDue.objects.get_or_create(
                        loan=loan,
                        due_number=installment,
                        defaults={
                            'due_date': due_date,
                            'due_amount': loan.due_amount,
                            'paid_amount': loan.due_amount,
                            'payment_method': random.choice(['cash', 'upi', 'card']),
                            'collected_by': agent.id,
                            'payment_status': 'paid',
                            'paid_at': timezone.now() - timedelta(days=random.randint(1, 30))
                        }
                    )
        
        # Create daily collection records
        for i in range(7):  # Last 7 days
            date = today - timedelta(days=i)
            collection_amount = random.randint(20000, 50000)
            
            DailyCollection.objects.get_or_create(
                collection_date=date,
                agent_id=agent.id,
                defaults={
                    'cash_total': Decimal(str(collection_amount * 0.6)),
                    'upi_total': Decimal(str(collection_amount * 0.3)),
                    'card_total': Decimal(str(collection_amount * 0.1))
                }
            )
        
        # Create notifications
        notifications_data = [
            {'title': 'Daily Target Reminder', 'message': 'Your daily collection target is ₹5,000', 'type': 'info'},
            {'title': 'Overdue Alert', 'message': 'Lakshmi Devi has 2 EMIs overdue', 'type': 'warning'},
            {'title': 'Payment Collected', 'message': 'Successfully collected ₹7,500 from Rajesh Kumar', 'type': 'success'},
        ]
        
        for notif_data in notifications_data:
            Notification.objects.get_or_create(
                user_id=agent.id,
                title=notif_data['title'],
                defaults={
                    'message': notif_data['message'],
                    'type': notif_data['type'],
                    'category': 'agent',
                    'is_read': False
                }
            )
        
        self.stdout.write(self.style.SUCCESS('Successfully created sample data for agent dashboard!'))
        self.stdout.write(f'Agent login: agent@example.com / agent123')