from django.core.management.base import BaseCommand
from myapp.models import SystemSettings

class Command(BaseCommand):
    help = 'Initialize default system settings'

    def handle(self, *args, **options):
        self.stdout.write('Initializing system settings...')
        
        # Create or update the singleton settings instance
        settings, created = SystemSettings.objects.get_or_create(
            id=1,
            defaults={
                'company_name': 'LoanFlow Finance',
                'company_email': 'contact@loanflow.com',
                'company_phone': '+91 98765 00000',
                'company_address': '123 Financial District, Mumbai, Maharashtra 400001, India',
                'email_notifications': True,
                'sms_notifications': True,
                'push_notifications': False,
                'loan_alerts': True,
                'payment_reminders': True,
                'overdue_alerts': True,
                'default_interest_rate': 12.5,
                'max_loan_amount': 5000000,
                'min_loan_amount': 10000,
                'processing_fee': 2.0,
                'late_fee': 500,
                'grace_period': 5,
                'two_factor_auth': False,
                'session_timeout': 30,
                'password_expiry': 90,
            }
        )
        
        if created:
            self.stdout.write(
                self.style.SUCCESS('✓ System settings created successfully')
            )
        else:
            self.stdout.write(
                self.style.WARNING('⚠ System settings already exist')
            )
        
        # Display current settings
        self.stdout.write('\nCurrent Settings:')
        self.stdout.write(f'  Company Name: {settings.company_name}')
        self.stdout.write(f'  Email: {settings.company_email}')
        self.stdout.write(f'  Phone: {settings.company_phone}')
        self.stdout.write(f'  Default Interest Rate: {settings.default_interest_rate}%')
        self.stdout.write(f'  Min Loan Amount: ₹{settings.min_loan_amount}')
        self.stdout.write(f'  Max Loan Amount: ₹{settings.max_loan_amount}')
        self.stdout.write(f'  Processing Fee: {settings.processing_fee}%')
        self.stdout.write(f'  Late Fee: ₹{settings.late_fee}')
        self.stdout.write(f'  Grace Period: {settings.grace_period} days')
        
        self.stdout.write('\nNotification Settings:')
        self.stdout.write(f'  Email Notifications: {"✓" if settings.email_notifications else "✗"}')
        self.stdout.write(f'  SMS Notifications: {"✓" if settings.sms_notifications else "✗"}')
        self.stdout.write(f'  Push Notifications: {"✓" if settings.push_notifications else "✗"}')
        
        self.stdout.write('\nSecurity Settings:')
        self.stdout.write(f'  Two-Factor Auth: {"✓" if settings.two_factor_auth else "✗"}')
        self.stdout.write(f'  Session Timeout: {settings.session_timeout} minutes')
        self.stdout.write(f'  Password Expiry: {settings.password_expiry} days')
        
        self.stdout.write(
            self.style.SUCCESS('\n✓ Settings initialization complete!')
        )
