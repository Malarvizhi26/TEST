from django.db.models.signals import post_save, post_delete, pre_save
from django.dispatch import receiver
from django.utils import timezone
from datetime import timedelta, date
from myapp.models import (
    Loan, LoanSchedule, LoanDue, Customer, DailyCollection, 
    Notification, CustomUser, Attendance
)

# ===== LOAN SIGNALS =====
@receiver(post_save, sender=Loan)
def create_loan_schedules(sender, instance, created, **kwargs):
    """
    When a new loan is created, automatically generate loan schedules
    """
    if created:
        # Calculate schedule dates based on repayment mode
        start_date = timezone.now().date()
        
        for i in range(1, instance.tenure + 1):
            if instance.repayment_mode == 'daily':
                due_date = start_date + timedelta(days=i)
            elif instance.repayment_mode == 'weekly':
                due_date = start_date + timedelta(weeks=i)
            else:  # monthly
                due_date = start_date + timedelta(days=i * 30)
            
            # Calculate amounts
            principal_per_installment = instance.principal_amount / instance.tenure
            interest_amount = (instance.principal_amount * instance.interest_percentage / 100) / instance.tenure
            total_due = principal_per_installment + interest_amount
            remaining_principal = instance.principal_amount - (principal_per_installment * (i - 1))
            
            LoanSchedule.objects.create(
                loan=instance,
                installment_no=i,
                due_date=due_date,
                principal_amount=principal_per_installment,
                interest_amount=interest_amount,
                total_due=total_due,
                remaining_principal=remaining_principal,
                status='pending'
            )
        
        # Create notification for admin
        admin_users = CustomUser.objects.filter(role='master_admin')
        for admin in admin_users:
            Notification.objects.create(
                user_id=admin.id,
                title='New Loan Created',
                message=f'Loan #{instance.loan_id} for {instance.customer.name} has been created with {instance.tenure} installments.',
                is_read=False
            )
        
        print(f"Signal: Created {instance.tenure} loan schedules for Loan #{instance.loan_id}")

# ===== LOAN SCHEDULE SIGNALS =====
@receiver(post_save, sender=LoanSchedule)
def create_or_update_loan_due(sender, instance, created, **kwargs):
    """
    When a LoanSchedule is created or updated, ensure matching LoanDue exists
    """
    LoanDue.objects.update_or_create(
        loan=instance.loan,
        due_number=instance.installment_no,
        defaults={
            'due_date': instance.due_date,
            'due_amount': instance.total_due,
            'payment_status': 'pending',
        }
    )
    print(f"Signal: Created/Updated LoanDue for Loan {instance.loan.loan_id}, Installment {instance.installment_no}")

@receiver(post_delete, sender=LoanSchedule)
def delete_loan_due(sender, instance, **kwargs):
    """
    When LoanSchedule is deleted, delete matching LoanDue
    """
    deleted_count, _ = LoanDue.objects.filter(
        loan=instance.loan, 
        due_number=instance.installment_no
    ).delete()
    print(f"Signal: Deleted {deleted_count} LoanDue records for Loan {instance.loan.loan_id}")

# ===== LOAN DUE SIGNALS =====
@receiver(post_save, sender=LoanDue)
def update_daily_collection(sender, instance, created, **kwargs):
    """
    When LoanDue is marked as paid, update DailyCollection
    """
    if instance.payment_status == 'paid' and instance.collected_by and instance.paid_at:
        collection_date = instance.paid_at.date()
        
        # Get or create daily collection record
        daily_collection, created = DailyCollection.objects.get_or_create(
            collection_date=collection_date,
            agent_id=instance.collected_by,
            defaults={
                'cash_total': 0,
                'upi_total': 0,
                'card_total': 0
            }
        )
        
        # Add payment to appropriate total
        if instance.payment_method == 'cash':
            daily_collection.cash_total += instance.paid_amount
        elif instance.payment_method == 'upi':
            daily_collection.upi_total += instance.paid_amount
        elif instance.payment_method == 'card':
            daily_collection.card_total += instance.paid_amount
        
        daily_collection.save()
        
        # Update loan schedule status
        try:
            schedule = LoanSchedule.objects.get(
                loan=instance.loan,
                installment_no=instance.due_number
            )
            schedule.status = 'done'
            schedule.save()
        except LoanSchedule.DoesNotExist:
            pass
        
        # Create notification for collection agent
        Notification.objects.create(
            user_id=instance.collected_by,
            title='Payment Collected',
            message=f'Payment of ₹{instance.paid_amount} collected for Loan #{instance.loan.loan_id}',
            is_read=False
        )
        
        print(f"Signal: Updated daily collection for agent {instance.collected_by} on {collection_date}")

# ===== CUSTOMER SIGNALS =====
@receiver(post_save, sender=Customer)
def notify_customer_creation(sender, instance, created, **kwargs):
    """
    When new customer is created, notify admins
    """
    if created:
        admin_users = CustomUser.objects.filter(role='master_admin')
        for admin in admin_users:
            Notification.objects.create(
                user_id=admin.id,
                title='New Customer Added',
                message=f'Customer {instance.name} ({instance.customer_code}) has been added to the system.',
                is_read=False
            )
        print(f"Signal: Notified admins about new customer {instance.customer_code}")

# ===== USER SIGNALS =====
@receiver(post_save, sender=CustomUser)
def notify_user_creation(sender, instance, created, **kwargs):
    """
    When new user is created, create welcome notification
    """
    if created:
        Notification.objects.create(
            user_id=instance.id,
            title='Welcome to Loan Management System',
            message=f'Welcome {instance.username}! Your account has been created successfully.',
            is_read=False
        )
        
        # Notify admins about new user
        if instance.role != 'master_admin':
            admin_users = CustomUser.objects.filter(role='master_admin')
            for admin in admin_users:
                Notification.objects.create(
                    user_id=admin.id,
                    title='New User Registered',
                    message=f'New {instance.role} user {instance.username} has been registered.',
                    is_read=False
                )
        
        print(f"Signal: Created welcome notification for user {instance.username}")
        
# ===== ATTENDANCE SIGNALS =====
@receiver(post_save, sender=Attendance)
def notify_attendance_login(sender, instance, created, **kwargs):
    """
    When user logs in (attendance created), create notification
    """
    if created:
        try:
            user = CustomUser.objects.get(id=instance.user_id)
            Notification.objects.create(
                user_id=instance.user_id,
                title='Login Recorded',
                message=f'Your login at {instance.login_time.strftime("%H:%M")} has been recorded.',
                is_read=False
            )
            print(f"Signal: Recorded login for user {user.username}")
        except CustomUser.DoesNotExist:
            pass

# ===== OVERDUE DETECTION =====
@receiver(post_save, sender=LoanSchedule)
def check_overdue_loans(sender, instance, **kwargs):
    """
    Check for overdue loans and create notifications
    """
    if instance.due_date < date.today() and instance.status == 'pending':
        # Notify assigned agent if any
        if instance.assigned_to:
            Notification.objects.get_or_create(
                user_id=instance.assigned_to.id,
                title='Overdue Loan Alert',
                message=f'Loan #{instance.loan.loan_id} installment {instance.installment_no} is overdue since {instance.due_date}',
                defaults={'is_read': False}
            )
        
        # Notify admins
        admin_users = CustomUser.objects.filter(role='master_admin')
        for admin in admin_users:
            Notification.objects.get_or_create(
                user_id=admin.id,
                title='Overdue Loan Alert',
                message=f'Loan #{instance.loan.loan_id} for {instance.loan.customer.name} is overdue',
                defaults={'is_read': False}
            )
        
        print(f"Signal: Created overdue notifications for Loan #{instance.loan.loan_id}")