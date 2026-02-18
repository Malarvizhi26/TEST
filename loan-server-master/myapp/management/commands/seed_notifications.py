from django.core.management.base import BaseCommand
from myapp.models import CustomUser, Notification
from django.utils import timezone
from datetime import timedelta

class Command(BaseCommand):
    help = 'Create sample notifications for testing'

    def handle(self, *args, **options):
        self.stdout.write('Creating sample notifications...')
        
        # Get all users
        users = CustomUser.objects.all()
        
        if not users.exists():
            self.stdout.write(self.style.WARNING('No users found. Please create users first.'))
            return
        
        # Sample notifications for each user
        notifications_data = [
            {
                'title': 'Welcome to LoanFlow',
                'message': 'Welcome to the loan management system. Explore features and start managing loans efficiently.',
                'type': 'info',
                'category': 'system',
                'days_ago': 7
            },
            {
                'title': 'Daily Target Reminder',
                'message': 'Your daily collection target is ₹50,000. Keep up the good work!',
                'type': 'info',
                'category': 'agent',
                'days_ago': 1
            },
            {
                'title': 'Payment Received',
                'message': 'Payment of ₹5,000 received from customer Rajesh Kumar',
                'type': 'success',
                'category': 'payment',
                'days_ago': 0
            },
            {
                'title': 'Overdue Payment Alert',
                'message': 'Customer Priya Sharma has an overdue payment of ₹3,500',
                'type': 'warning',
                'category': 'payment',
                'days_ago': 2
            },
            {
                'title': 'New Loan Application',
                'message': 'A new loan application #L00123 has been submitted for review',
                'type': 'info',
                'category': 'loan',
                'days_ago': 0
            },
            {
                'title': 'Loan Approved',
                'message': 'Loan #L00120 for Amit Patel has been approved for ₹100,000',
                'type': 'success',
                'category': 'loan',
                'days_ago': 3
            },
            {
                'title': 'Monthly Target Achieved',
                'message': 'Congratulations! You have achieved 95% of your monthly collection target',
                'type': 'success',
                'category': 'agent',
                'days_ago': 5
            },
            {
                'title': 'System Maintenance',
                'message': 'System maintenance scheduled for tonight at 11 PM. Expected downtime: 30 minutes',
                'type': 'warning',
                'category': 'system',
                'days_ago': 1
            },
            {
                'title': 'Disbursement Completed',
                'message': 'Loan disbursement of ₹75,000 has been completed successfully',
                'type': 'success',
                'category': 'loan',
                'days_ago': 4
            },
            {
                'title': 'High Priority Collection',
                'message': 'Customer Sunita Verma requires immediate follow-up for ₹12,000 overdue amount',
                'type': 'error',
                'category': 'payment',
                'days_ago': 0
            },
        ]
        
        created_count = 0
        
        # Create notifications for each user (limiting to first 3 users for testing)
        for user in users[:3]:
            for notif_data in notifications_data:
                # Create notification with adjusted timestamp
                created_at = timezone.now() - timedelta(days=notif_data['days_ago'])
                
                notification = Notification.objects.create(
                    user_id=user.id,
                    title=notif_data['title'],
                    message=notif_data['message'],
                    type=notif_data['type'],
                    category=notif_data['category'],
                    is_read=notif_data['days_ago'] > 3,  # Mark old notifications as read
                    created_at=created_at
                )
                created_count += 1
        
        self.stdout.write(
            self.style.SUCCESS(f'Successfully created {created_count} notifications for {min(len(users), 3)} users')
        )
        self.stdout.write(
            self.style.SUCCESS('Run this command again to create more test notifications')
        )
