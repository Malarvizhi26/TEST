from rest_framework import serializers
from django.contrib.auth import authenticate
from .models import CustomUser

class LoginSerializer(serializers.Serializer):
    email = serializers.EmailField()
    password = serializers.CharField(write_only=True)

    def validate(self, data):
        user = authenticate(email=data['email'], password=data['password'])
        if user and user.is_active:
            return user
        raise serializers.ValidationError("Invalid email or password")


class ChangePasswordSerializer(serializers.ModelSerializer):
    old_password = serializers.CharField(required=True)
    new_password = serializers.CharField(required=True)

class SignupSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, min_length=6)

    class Meta:
        model = CustomUser
        fields = ['email', 'username', 'password', 'role']

    def validate_email(self, value):
        """Ensure email is unique"""
        if CustomUser.objects.filter(email=value.lower()).exists():
            raise serializers.ValidationError("A user with this email already exists.")
        return value.lower()
    
    def validate_username(self, value):
        """Ensure username is unique"""
        if CustomUser.objects.filter(username=value).exists():
            raise serializers.ValidationError("This username is already taken.")
        return value
    
    def validate_password(self, value):
        """Validate password strength"""
        if len(value) < 6:
            raise serializers.ValidationError("Password must be at least 6 characters long.")
        return value

    def create(self, validated_data):
        user = CustomUser.objects.create_user(
            email=validated_data['email'],
            username=validated_data['username'],
            password=validated_data['password'],
            role=validated_data.get('role', 'collection_agent')
        )
        return user
    
from rest_framework import serializers
from .models import (
    Customer, LoanType, Loan, LoanDue,
    DailyCollection, Attendance, Notification
)


class CustomerSerializer(serializers.ModelSerializer):
    class Meta:
        model = Customer
        fields = [
            'customer_id', 'customer_code', 'name', 'nickname', 'email', 'phone',
            'address', 'city', 'state', 'pincode', 'aadhar_no', 'pan_no',
            'status', 'kyc_status', 'documents_url', 'joined_date', 'created_at', 'updated_at'
        ]
        read_only_fields = ['customer_id', 'created_at', 'updated_at', 'joined_date']
        extra_kwargs = {
            'customer_code': {'required': False},
            'nickname': {'required': False},
            'email': {'required': False, 'allow_blank': True},
            'address': {'required': False, 'allow_blank': True},
            'city': {'required': False, 'allow_blank': True},
            'state': {'required': False, 'allow_blank': True},
            'pincode': {'required': False, 'allow_blank': True},
            'aadhar_no': {'required': False, 'allow_blank': True},
            'pan_no': {'required': False, 'allow_blank': True},
            'documents_url': {'required': False},
        }
    
    def validate_phone(self, value):
        if not value:
            raise serializers.ValidationError("Phone number is required.")
        return value
    
    def validate_name(self, value):
        if not value or len(str(value).strip()) < 2:
            raise serializers.ValidationError("Name must be at least 2 characters long.")
        return str(value).strip()
    
    def create(self, validated_data):
        # Auto-generate customer_code if not provided
        if not validated_data.get('customer_code'):
            import uuid
            validated_data['customer_code'] = f"CUST{uuid.uuid4().hex[:8].upper()}"
        
        return super().create(validated_data)


class LoanTypeSerializer(serializers.ModelSerializer):
    class Meta:
        model = LoanType
        fields = '__all__'


from rest_framework import serializers
from .models import Loan, LoanSchedule, Customer, LoanType
from .utils.loan_schedule import create_flat_schedule, create_reducing_schedule  # import your functions

class LoanSerializer(serializers.ModelSerializer):
    customer = CustomerSerializer(read_only=True)
    loan_type = LoanTypeSerializer(read_only=True)

    customer_id = serializers.PrimaryKeyRelatedField(
        source='customer', queryset=Customer.objects.all(), write_only=True
    )
    loan_type_id = serializers.PrimaryKeyRelatedField(
        source='loan_type', queryset=LoanType.objects.all(), write_only=True
    )

    class Meta:
        model = Loan
        fields = [
            'loan_id', 'application_no', 'customer', 'customer_id',
            'customer_name', 'customer_phone', 'loan_type', 'loan_type_id',
            'principal_amount', 'tenure', 'due_amount', 'interest_percentage',
            'repayment_mode', 'loan_status', 'purpose', 'created_by',
            'created_at', 'updated_at'
        ]
        read_only_fields = ['loan_id', 'created_at', 'updated_at']
        extra_kwargs = {
            'application_no': {'required': False},
            'customer_name': {'required': False},
            'customer_phone': {'required': False},
            'purpose': {'required': False, 'allow_blank': True},
            'created_by': {'required': False},
            'loan_status': {'required': False},
        }

    def create(self, validated_data):
        # Set defaults
        if not validated_data.get('created_by'):
            validated_data['created_by'] = 1
        if not validated_data.get('loan_status'):
            validated_data['loan_status'] = 'pending'
        
        # Auto-populate customer details
        customer = validated_data.get('customer')
        if customer:
            validated_data['customer_name'] = customer.name
            validated_data['customer_phone'] = customer.phone
        
        # Generate application number
        if not validated_data.get('application_no'):
            import uuid
            validated_data['application_no'] = f"APP{uuid.uuid4().hex[:8].upper()}"
        
        return super().create(validated_data)


from rest_framework import serializers
from .models import LoanDue

class LoanDueSerializer(serializers.ModelSerializer):
    class Meta:
        model = LoanDue
        fields = '__all__'
        read_only_fields = ['due_id', 'paid_at']

    def create(self, validated_data):
        from django.utils import timezone
        validated_data['paid_at'] = timezone.now()
        return super().create(validated_data)


class DailyCollectionSerializer(serializers.ModelSerializer):
    total_amount = serializers.ReadOnlyField()

    class Meta:
        model = DailyCollection
        fields = '__all__'


class AttendanceSerializer(serializers.ModelSerializer):
    class Meta:
        model = Attendance
        fields = '__all__'


class NotificationSerializer(serializers.ModelSerializer):
    id = serializers.IntegerField(source='notification_id', read_only=True)
    
    class Meta:
        model = Notification
        fields = ['id', 'user_id', 'title', 'message', 'type', 'category', 'is_read', 'created_at']
        read_only_fields = ['id', 'created_at']

from rest_framework import serializers
from .models import LoanSchedule, Loan

class LoanScheduleSerializer(serializers.ModelSerializer):
    loan_id = serializers.IntegerField(source='loan.loan_id', read_only=True)
    installment_number = serializers.IntegerField(source='installment_no')
    due_amount = serializers.DecimalField(source='total_due', max_digits=12, decimal_places=2)
    outstanding_balance = serializers.DecimalField(source='remaining_principal', max_digits=12, decimal_places=2)
    payment_status = serializers.CharField(source='status')
    paid_amount = serializers.SerializerMethodField()
    paid_date = serializers.SerializerMethodField()
    
    class Meta:
        model = LoanSchedule
        fields = [
            'id',
            'loan_id',
            'installment_number',
            'due_date',
            'due_amount',
            'principal_amount',
            'interest_amount',
            'outstanding_balance',
            'payment_status',
            'paid_amount',
            'paid_date',
            'created_at',
            'updated_at',
        ]
        read_only_fields = ['id', 'created_at', 'updated_at']
    
    def get_paid_amount(self, obj):
        try:
            due = LoanDue.objects.get(loan=obj.loan, due_number=obj.installment_no)
            return str(due.paid_amount) if due.payment_status == 'paid' else None
        except LoanDue.DoesNotExist:
            return None
    
    def get_paid_date(self, obj):
        try:
            due = LoanDue.objects.get(loan=obj.loan, due_number=obj.installment_no)
            return due.paid_at.isoformat() if due.paid_at else None
        except LoanDue.DoesNotExist:
            return None
# serializers.py

from rest_framework import serializers
from .models import LoanSchedule, CustomUser

class LoanScheduleAssignSerializer(serializers.ModelSerializer):
    assigned_to_id = serializers.PrimaryKeyRelatedField(
        queryset=CustomUser.objects.filter(role='collection_agent'),
        source='assigned_to',
        write_only=True
    )

    class Meta:
        model = LoanSchedule
        fields = ['id', 'assigned_to_id']

    def update(self, instance, validated_data):
        assigned_agent = validated_data.get('assigned_to')
        instance.assigned_to = assigned_agent
        instance.save()
        return instance
from rest_framework import serializers
from .models import CustomUser

class UserSerializer(serializers.ModelSerializer):
    class Meta:
        model = CustomUser
        fields = ['id', 'email', 'username', 'role']

class ProfileSerializer(serializers.ModelSerializer):
    class Meta:
        model = CustomUser
        fields = ['email', 'username', 'first_name', 'last_name']
        read_only_fields = ['email']

from .models import Disbursement, AuditLog, Document, SystemSettings

class DisbursementSerializer(serializers.ModelSerializer):
    class Meta:
        model = Disbursement
        fields = '__all__'

class AuditLogSerializer(serializers.ModelSerializer):
    class Meta:
        model = AuditLog
        fields = '__all__'

class DocumentSerializer(serializers.ModelSerializer):
    class Meta:
        model = Document
        fields = '__all__'

class SystemSettingsSerializer(serializers.ModelSerializer):
    companyName = serializers.CharField(source='company_name')
    companyEmail = serializers.EmailField(source='company_email')
    companyPhone = serializers.CharField(source='company_phone')
    companyAddress = serializers.CharField(source='company_address')
    emailNotifications = serializers.BooleanField(source='email_notifications')
    smsNotifications = serializers.BooleanField(source='sms_notifications')
    pushNotifications = serializers.BooleanField(source='push_notifications')
    loanAlerts = serializers.BooleanField(source='loan_alerts')
    paymentReminders = serializers.BooleanField(source='payment_reminders')
    overdueAlerts = serializers.BooleanField(source='overdue_alerts')
    defaultInterestRate = serializers.DecimalField(source='default_interest_rate', max_digits=5, decimal_places=2)
    maxLoanAmount = serializers.DecimalField(source='max_loan_amount', max_digits=15, decimal_places=2)
    minLoanAmount = serializers.DecimalField(source='min_loan_amount', max_digits=15, decimal_places=2)
    processingFee = serializers.DecimalField(source='processing_fee', max_digits=5, decimal_places=2)
    lateFee = serializers.DecimalField(source='late_fee', max_digits=10, decimal_places=2)
    gracePeriod = serializers.IntegerField(source='grace_period')
    twoFactorAuth = serializers.BooleanField(source='two_factor_auth')
    sessionTimeout = serializers.IntegerField(source='session_timeout')
    passwordExpiry = serializers.IntegerField(source='password_expiry')
    
    class Meta:
        model = SystemSettings
        fields = [
            'companyName', 'companyEmail', 'companyPhone', 'companyAddress',
            'emailNotifications', 'smsNotifications', 'pushNotifications',
            'loanAlerts', 'paymentReminders', 'overdueAlerts',
            'defaultInterestRate', 'maxLoanAmount', 'minLoanAmount',
            'processingFee', 'lateFee', 'gracePeriod',
            'twoFactorAuth', 'sessionTimeout', 'passwordExpiry'
        ]
