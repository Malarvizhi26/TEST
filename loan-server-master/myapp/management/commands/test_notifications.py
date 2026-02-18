from django.core.management.base import BaseCommand
from myapp.models import Notification, CustomUser
from django.utils import timezone

class Command(BaseCommand):
    help = 'Test notification creation and retrieval'

    def handle(self, *args, **options):
        self.stdout.write('Testing notification system...\n')
        
        # Get all users
        users = CustomUser.objects.all()
        
        if not users.exists():
            self.stdout.write(self.style.ERROR('No users found. Please create users first.'))
            return
        
        # Get first user for testing
        test_user = users.first()
        
        self.stdout.write(f'Creating test notification for user: {test_user.username} (ID: {test_user.id})')
        
        # Create a test notification
        notification = Notification.objects.create(
            user_id=test_user.id,
            title='Test Notification',
            message='This is a test notification created by the test command',
            type='info',
            category='system',
            is_read=False
        )
        
        self.stdout.write(self.style.SUCCESS(f'✓ Notification created successfully!'))
        self.stdout.write(f'  ID: {notification.notification_id}')
        self.stdout.write(f'  User ID: {notification.user_id}')
        self.stdout.write(f'  Title: {notification.title}')
        self.stdout.write(f'  Type: {notification.type}')
        self.stdout.write(f'  Category: {notification.category}')
        
        # Check total notifications
        total_notifications = Notification.objects.count()
        user_notifications = Notification.objects.filter(user_id=test_user.id).count()
        unread_notifications = Notification.objects.filter(user_id=test_user.id, is_read=False).count()
        
        self.stdout.write(f'\nNotification Statistics:')
        self.stdout.write(f'  Total in database: {total_notifications}')
        self.stdout.write(f'  For user {test_user.username}: {user_notifications}')
        self.stdout.write(f'  Unread: {unread_notifications}')
        
        # List all notifications for this user
        self.stdout.write(f'\nAll notifications for {test_user.username}:')
        notifications = Notification.objects.filter(user_id=test_user.id).order_by('-created_at')[:10]
        
        for idx, notif in enumerate(notifications, 1):
            status_icon = '📬' if not notif.is_read else '📭'
            type_icon = {'success': '✅', 'warning': '⚠️', 'error': '❌', 'info': 'ℹ️'}.get(notif.type, 'ℹ️')
            
            self.stdout.write(f'{idx}. {status_icon} {type_icon} [{notif.notification_id}] {notif.title}')
            self.stdout.write(f'   {notif.message[:80]}...' if len(notif.message) > 80 else f'   {notif.message}')
            self.stdout.write(f'   Created: {notif.created_at.strftime("%Y-%m-%d %H:%M:%S")}')
        
        self.stdout.write(self.style.SUCCESS('\n✓ Test complete!'))
        self.stdout.write('\nTo test in frontend:')
        self.stdout.write(f'  1. Login as: {test_user.username}')
        self.stdout.write(f'  2. Check the notification bell icon')
        self.stdout.write(f'  3. API endpoint: GET /api/notifications/')
