from django.contrib.auth.models import AbstractUser
from django.db import models

ROLE_CHOICES = (
    ('master_admin', 'Master Admin'),
    ('collection_agent', 'Collection Agent'),
    ('staff', 'Staff'),
)

AGENT_STATUS_CHOICES = (
    ('active', 'Active'),
    ('inactive', 'Inactive'),
    ('on_leave', 'On Leave'),
)

class CustomUser(AbstractUser):
    email = models.EmailField(unique=True)
    role = models.CharField(max_length=20, choices=ROLE_CHOICES, default='collection_agent')
    agent_id = models.CharField(max_length=20, unique=True, blank=True, null=True)
    phone = models.CharField(max_length=20, blank=True, null=True)
    area = models.CharField(max_length=100, blank=True, null=True)
    agent_status = models.CharField(max_length=20, choices=AGENT_STATUS_CHOICES, default='active')
    collection_target = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    last_active = models.DateTimeField(auto_now=True)

    USERNAME_FIELD = 'email'
    REQUIRED_FIELDS = ['username']

    def __str__(self):
        return f"{self.email} ({self.role})"


from django.db import models
from django.utils import timezone


# 2. Customers
class Customer(models.Model):
    CUSTOMER_STATUS_CHOICES = [
        ('active', 'Active'),
        ('inactive', 'Inactive'),
        ('suspended', 'Suspended'),
        ('closed', 'Closed'),
    ]

    KYC_STATUS_CHOICES = [
        ('pending', 'Pending'),
        ('verified', 'Verified'),
        ('rejected', 'Rejected'),
        ('expired', 'Expired'),
    ]

    customer_id = models.BigAutoField(primary_key=True)
    customer_code = models.CharField(max_length=50, unique=True, blank=True, null=True)
    name = models.CharField(max_length=150)
    nickname = models.CharField(max_length=100, blank=True, null=True)
    email = models.EmailField(max_length=120, blank=True, null=True)
    phone = models.CharField(max_length=20)
    address = models.TextField(blank=True, null=True)
    city = models.CharField(max_length=100, blank=True, null=True)
    state = models.CharField(max_length=100, blank=True, null=True)
    pincode = models.CharField(max_length=10, blank=True, null=True)
    aadhar_no = models.CharField(max_length=20, blank=True, null=True)
    pan_no = models.CharField(max_length=20, blank=True, null=True)
    status = models.CharField(
        max_length=20,
        choices=CUSTOMER_STATUS_CHOICES,
        default='active'
    )
    kyc_status = models.CharField(
        max_length=20,
        choices=KYC_STATUS_CHOICES,
        default='pending'
    )
    documents_url = models.JSONField(blank=True, null=True)
    joined_date = models.DateTimeField(default=timezone.now)
    created_at = models.DateTimeField(default=timezone.now)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'customers'
        verbose_name = 'Customer'
        verbose_name_plural = 'Customers'
        indexes = [
            models.Index(fields=['customer_code']),
            models.Index(fields=['phone']),
            models.Index(fields=['email']),
            models.Index(fields=['aadhar_no']),
            models.Index(fields=['pan_no']),
        ]

    def __str__(self):
        return f"{self.customer_code or self.customer_id} - {self.name}"

    @property
    def total_loans(self):
        """Count total loans for this customer"""
        return self.loans.count()

    @property
    def active_loans(self):
        """Count active loans for this customer"""
        return self.loans.filter(loan_status='active').count()

    def save(self, *args, **kwargs):
        # Auto-generate customer_code if not provided
        if not self.customer_code:
            import uuid
            self.customer_code = f"CUST{uuid.uuid4().hex[:8].upper()}"
        super().save(*args, **kwargs)


# 3. Loan Types
class LoanType(models.Model):
    loan_type_id = models.BigAutoField(primary_key=True)
    name = models.CharField(max_length=80)
    description = models.TextField(blank=True, null=True)

    class Meta:
        db_table = 'loan_types'
        verbose_name = 'Loan Type'
        verbose_name_plural = 'Loan Types'

    def __str__(self):
        return self.name


# 4. Loans
class Loan(models.Model):
    REPAYMENT_MODES = [
        ('daily', 'Daily'),
        ('weekly', 'Weekly'),
        ('monthly', 'Monthly'),
    ]

    LOAN_STATUS_CHOICES = [
        ('pending', 'Pending'),
        ('approved', 'Approved'),
        ('rejected', 'Rejected'),
        ('active', 'Active'),
        ('closed', 'Closed'),
        ('defaulted', 'Defaulted'),
        ('withdrawn', 'Withdrawn'),
    ]

    loan_id = models.BigAutoField(primary_key=True)
    application_no = models.CharField(max_length=50, unique=True, blank=True, null=True)
    customer = models.ForeignKey(Customer, on_delete=models.CASCADE, related_name='loans')
    customer_name = models.CharField(max_length=150, blank=True, null=True)
    customer_phone = models.CharField(max_length=20, blank=True, null=True)
    loan_type = models.ForeignKey(LoanType, on_delete=models.SET_NULL, null=True)
    principal_amount = models.DecimalField(max_digits=15, decimal_places=2)
    tenure = models.IntegerField(default=12, blank=True, null=True)  # In months
    due_amount = models.DecimalField(max_digits=12, decimal_places=2)
    interest_percentage = models.DecimalField(max_digits=5, decimal_places=2)
    repayment_mode = models.CharField(max_length=10, choices=REPAYMENT_MODES)
    loan_status = models.CharField(max_length=20, choices=LOAN_STATUS_CHOICES, default='pending')
    purpose = models.TextField(blank=True, null=True)
    rejection_reason = models.TextField(blank=True, null=True)
    created_by = models.BigIntegerField()  # admin id
    created_at = models.DateTimeField(default=timezone.now)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'loans'
        verbose_name = 'Loan'
        verbose_name_plural = 'Loans'
        indexes = [
            models.Index(fields=['application_no']),
            models.Index(fields=['customer_phone']),
            models.Index(fields=['loan_status']),
            models.Index(fields=['created_at']),
        ]
        ordering = ['-created_at']

    def __str__(self):
        return f"Loan #{self.loan_id} ({self.customer.name})"


# 5. Loan Dues / Payments
class LoanDue(models.Model):
    PAYMENT_METHODS = [
        ('cash', 'Cash'),
        ('upi', 'UPI'),
        ('card', 'Card'),
    ]

    PAYMENT_STATUS = [
        ('pending', 'Pending'),
        ('paid', 'Paid'),
        ('skipped', 'Skipped'),
    ]

    due_id = models.BigAutoField(primary_key=True)
    loan = models.ForeignKey(Loan, on_delete=models.CASCADE, related_name='dues')
    due_number = models.IntegerField()
    due_date = models.DateField()
    due_amount = models.DecimalField(max_digits=12, decimal_places=2)
    paid_amount = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    payment_method = models.CharField(max_length=10, choices=PAYMENT_METHODS, blank=True, null=True)
    collected_by = models.BigIntegerField(blank=True, null=True)  # agent id
    payment_status = models.CharField(max_length=10, choices=PAYMENT_STATUS, default='pending')
    skip_reason = models.TextField(blank=True, null=True)
    paid_at = models.DateTimeField(blank=True, null=True)

    class Meta:
        db_table = 'loan_dues'
        verbose_name = 'Loan Due'
        verbose_name_plural = 'Loan Dues'

    def __str__(self):
        return f"Due {self.due_number} - Loan #{self.loan_id}"


# 6. Collections Summary
class DailyCollection(models.Model):
    id = models.BigAutoField(primary_key=True)
    collection_date = models.DateField()
    agent_id = models.BigIntegerField()
    cash_total = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    upi_total = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    card_total = models.DecimalField(max_digits=12, decimal_places=2, default=0)

    @property
    def total_amount(self):
        return self.cash_total + self.upi_total + self.card_total

    class Meta:
        db_table = 'daily_collections'
        verbose_name = 'Daily Collection'
        verbose_name_plural = 'Daily Collections'

    def __str__(self):
        return f"{self.collection_date} - Agent {self.agent_id}"


# 7. Attendance
class Attendance(models.Model):
    id = models.BigAutoField(primary_key=True)
    user_id = models.BigIntegerField()
    login_time = models.DateTimeField()
    logout_time = models.DateTimeField(blank=True, null=True)

    class Meta:
        db_table = 'attendance'
        verbose_name = 'Attendance'
        verbose_name_plural = 'Attendance'

    def __str__(self):
        return f"User {self.user_id} - {self.login_time.date()}"


# 8. Notifications
class Notification(models.Model):
    NOTIFICATION_TYPES = [
        ('success', 'Success'),
        ('warning', 'Warning'),
        ('info', 'Info'),
        ('error', 'Error'),
    ]
    
    NOTIFICATION_CATEGORIES = [
        ('loan', 'Loan'),
        ('payment', 'Payment'),
        ('system', 'System'),
        ('agent', 'Agent'),
    ]
    
    notification_id = models.BigAutoField(primary_key=True)
    user_id = models.BigIntegerField()
    title = models.CharField(max_length=150)
    message = models.TextField()
    type = models.CharField(max_length=10, choices=NOTIFICATION_TYPES, default='info')
    category = models.CharField(max_length=10, choices=NOTIFICATION_CATEGORIES, default='system')
    is_read = models.BooleanField(default=False)
    created_at = models.DateTimeField(default=timezone.now)

    class Meta:
        db_table = 'notifications'
        verbose_name = 'Notification'
        verbose_name_plural = 'Notifications'
        ordering = ['-created_at']

    def __str__(self):
        return f"Notification for User {self.user_id}"

# 9. Disbursements
class Disbursement(models.Model):
    DISBURSEMENT_STATUS = [
        ('pending', 'Pending'),
        ('processing', 'Processing'),
        ('completed', 'Completed'),
        ('failed', 'Failed'),
    ]
    
    id = models.BigAutoField(primary_key=True)
    loan = models.ForeignKey(Loan, on_delete=models.CASCADE)
    transaction_id = models.CharField(max_length=100, unique=True)
    amount = models.DecimalField(max_digits=12, decimal_places=2)
    customer_account = models.CharField(max_length=50, blank=True, null=True)
    bank_name = models.CharField(max_length=100, blank=True, null=True)
    disbursed_by = models.BigIntegerField()
    disbursed_at = models.DateTimeField(default=timezone.now)
    status = models.CharField(max_length=20, choices=DISBURSEMENT_STATUS, default='pending')
    method = models.CharField(max_length=20, choices=[('cash', 'Cash'), ('bank', 'Bank Transfer')])
    reference_number = models.CharField(max_length=100, blank=True)
    remarks = models.TextField(blank=True, null=True)

    class Meta:
        db_table = 'disbursements'

# 10. Audit Logs
class AuditLog(models.Model):
    user_id = models.BigIntegerField()
    action = models.CharField(max_length=100)
    model_name = models.CharField(max_length=50)
    object_id = models.BigIntegerField()
    changes = models.JSONField(blank=True, null=True)
    timestamp = models.DateTimeField(default=timezone.now)

    class Meta:
        db_table = 'audit_logs'

# 11. Documents
class Document(models.Model):
    loan = models.ForeignKey(Loan, on_delete=models.CASCADE, related_name='documents')
    file_name = models.CharField(max_length=255)
    file_path = models.CharField(max_length=500)
    uploaded_by = models.BigIntegerField()
    uploaded_at = models.DateTimeField(default=timezone.now)

    class Meta:
        db_table = 'documents'

# 12. Permissions
class Permission(models.Model):
    permission_id = models.CharField(max_length=50, primary_key=True)
    name = models.CharField(max_length=100)
    description = models.TextField()
    module = models.CharField(max_length=50)
    
    class Meta:
        db_table = 'permissions'
    
    def __str__(self):
        return self.name

# 13. Roles
class Role(models.Model):
    name = models.CharField(max_length=50, unique=True)
    description = models.TextField()
    permissions = models.ManyToManyField(Permission, blank=True)
    is_system = models.BooleanField(default=False)
    created_at = models.DateTimeField(default=timezone.now)
    
    class Meta:
        db_table = 'roles'
    
    def __str__(self):
        return self.name

    @property
    def user_count(self):
        return CustomUser.objects.filter(role=self.name).count()

# 14. System Settings
class SystemSettings(models.Model):
    # Company Information
    company_name = models.CharField(max_length=200, default='LoanFlow Finance')
    company_email = models.EmailField(default='contact@loanflow.com')
    company_phone = models.CharField(max_length=20, default='+91 98765 00000')
    company_address = models.TextField(default='123 Financial District, Mumbai, Maharashtra 400001')
    
    # Notification Settings
    email_notifications = models.BooleanField(default=True)
    sms_notifications = models.BooleanField(default=True)
    push_notifications = models.BooleanField(default=False)
    loan_alerts = models.BooleanField(default=True)
    payment_reminders = models.BooleanField(default=True)
    overdue_alerts = models.BooleanField(default=True)
    
    # Loan Configuration
    default_interest_rate = models.DecimalField(max_digits=5, decimal_places=2, default=12.5)
    max_loan_amount = models.DecimalField(max_digits=15, decimal_places=2, default=5000000)
    min_loan_amount = models.DecimalField(max_digits=15, decimal_places=2, default=10000)
    processing_fee = models.DecimalField(max_digits=5, decimal_places=2, default=2.0)
    late_fee = models.DecimalField(max_digits=10, decimal_places=2, default=500)
    grace_period = models.IntegerField(default=5)
    
    # Security Settings
    two_factor_auth = models.BooleanField(default=False)
    session_timeout = models.IntegerField(default=30)
    password_expiry = models.IntegerField(default=90)
    
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        db_table = 'system_settings'
        verbose_name = 'System Settings'
        verbose_name_plural = 'System Settings'
    
    def __str__(self):
        return f"Settings - {self.company_name}"
from django.conf import settings
class LoanSchedule(models.Model):
    STATUS_CHOICES = [
        ('pending', 'Pending'),
        ('paid', 'Paid'),
        ('overdue', 'Overdue'),
        ('partial', 'Partial'),
    ]
    loan = models.ForeignKey('Loan', on_delete=models.CASCADE, related_name='schedules')
    installment_no = models.PositiveIntegerField()
    due_date = models.DateField()
    principal_amount = models.DecimalField(max_digits=12, decimal_places=2)
    interest_amount = models.DecimalField(max_digits=12, decimal_places=2)
    total_due = models.DecimalField(max_digits=12, decimal_places=2)
    remaining_principal = models.DecimalField(max_digits=12, decimal_places=2)
    status = models.CharField(max_length=10, choices=STATUS_CHOICES, default='pending')
    assigned_to = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        limit_choices_to={'role': 'collection_agent'},
        related_name='assigned_schedules'
    )
    created_at = models.DateTimeField(default=timezone.now)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'loan_schedule'
        ordering = ['installment_no']

    def __str__(self):
        return f"Loan {self.loan.loan_id} - Installment {self.installment_no}"

# Payment Records
class Payment(models.Model):
    PAYMENT_MODE_CHOICES = [
        ('cash', 'Cash'),
        ('upi', 'UPI'),
        ('bank_transfer', 'Bank Transfer'),
        ('cheque', 'Cheque'),
        ('card', 'Card'),
    ]
    
    schedule = models.ForeignKey(LoanSchedule, on_delete=models.CASCADE, related_name='payments')
    transaction_id = models.CharField(max_length=50, unique=True)
    amount = models.DecimalField(max_digits=12, decimal_places=2)
    payment_mode = models.CharField(max_length=20, choices=PAYMENT_MODE_CHOICES)
    collected_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        related_name='collected_payments'
    )
    notes = models.TextField(blank=True, null=True)
    payment_date = models.DateField(default=timezone.now)
    payment_time = models.TimeField(default=timezone.now)
    created_at = models.DateTimeField(default=timezone.now)
    
    class Meta:
        db_table = 'payments'
        ordering = ['-created_at']
    
    def __str__(self):
        return f"Payment {self.transaction_id} - ₹{self.amount}"