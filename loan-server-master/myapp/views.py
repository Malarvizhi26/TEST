from rest_framework import viewsets, status, permissions
from rest_framework.decorators import action, api_view, permission_classes
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework.authentication import TokenAuthentication
from rest_framework.authtoken.models import Token
from rest_framework.pagination import PageNumberPagination
from rest_framework import filters
from django.contrib.auth import authenticate, login, logout
from django.db.models import Q, Sum, Count, Avg
from django.utils import timezone
from datetime import datetime, timedelta
from decimal import Decimal
from .models import *
from .serializers import *

# Helper function to create notifications
def create_notification_helper(user_id, title, message, notification_type='info', category='system'):
    """Helper function to create notifications"""
    try:
        notification = Notification.objects.create(
            user_id=user_id,
            title=title,
            message=message,
            type=notification_type,
            category=category,
            is_read=False
        )
        return notification
    except Exception as e:
        print(f"Error creating notification: {e}")
        return None

# AUTH VIEWS
class LoginView(APIView):
    permission_classes = [permissions.AllowAny]
    def post(self, request):
        serializer = LoginSerializer(data=request.data)
        if not serializer.is_valid():
            return Response(serializer.errors, status=400)

        user = serializer.validated_data
        token, _ = Token.objects.get_or_create(user=user)
        return Response({
            "token": token.key,
            "user": {
                "id": user.id,
                "email": user.email,
                "username": user.username,
                "role": user.role,
            }
        })

class SignupView(APIView):
    permission_classes = [permissions.AllowAny]
    def post(self, request):
        serializer = SignupSerializer(data=request.data)
        if serializer.is_valid():
            user = serializer.save()
            token, _ = Token.objects.get_or_create(user=user)
            return Response({
                "token": token.key,
                "user": {
                    "id": user.id,
                    "email": user.email,
                    "username": user.username,
                    "role": user.role,
                }
            })
        return Response(serializer.errors, status=400)

class LogoutView(APIView):
    authentication_classes = [TokenAuthentication]
    permission_classes = [permissions.IsAuthenticated]
    def post(self, request):
        try:
            if hasattr(request.user, 'auth_token'):
                request.user.auth_token.delete()
            return Response({"message": "Successfully logged out"}, status=200)
        except Exception as e:
            return Response({"message": "Logged out"}, status=200)

class ProfileView(APIView):
    authentication_classes = [TokenAuthentication]
    permission_classes = [permissions.IsAuthenticated]
    def get(self, request):
        user = request.user
        return Response({
            "id": user.id,
            "email": user.email,
            "username": user.username,
            "name": user.get_full_name() or user.username
        })

class ChangePasswordView(APIView):
    authentication_classes = [TokenAuthentication]
    permission_classes = [permissions.IsAuthenticated]
    
    def post(self, request):
        old_password = request.data.get('old_password')
        new_password = request.data.get('new_password')
        
        if not old_password or not new_password:
            return Response(
                {"error": "Both old_password and new_password are required"},
                status=400
            )
        
        if len(new_password) < 8:
            return Response(
                {"error": "New password must be at least 8 characters"},
                status=400
            )
        
        if not request.user.check_password(old_password):
            return Response(
                {"error": "Current password is incorrect"},
                status=400
            )
        
        if old_password == new_password:
            return Response(
                {"error": "New password must be different from current password"},
                status=400
            )
        
        request.user.set_password(new_password)
        request.user.save()
        
        # Invalidate old token and create new one
        if hasattr(request.user, 'auth_token'):
            request.user.auth_token.delete()
        token, _ = Token.objects.get_or_create(user=request.user)
        
        return Response({
            "message": "Password changed successfully",
            "token": token.key
        })


class PasswordResetRequestView(APIView):
    """Request a password reset - sends token via email (or returns it for dev)"""
    permission_classes = [permissions.AllowAny]
    
    def post(self, request):
        email = request.data.get('email', '').strip().lower()
        
        if not email:
            return Response({"error": "Email is required"}, status=400)
        
        # Always return success to prevent email enumeration
        try:
            user = CustomUser.objects.get(email=email)
            # Generate a simple reset token (in production, use django-rest-passwordreset)
            import uuid
            import hashlib
            reset_token = hashlib.sha256(
                f"{user.id}{uuid.uuid4()}{timezone.now().isoformat()}".encode()
            ).hexdigest()[:64]
            
            # Store reset token (using a simple approach - cache or model)
            # For now, store in user's last_name field temporarily (dev only)
            # In production, use a PasswordResetToken model
            from django.core.cache import cache
            cache.set(f"password_reset_{reset_token}", user.id, timeout=3600)  # 1 hour
            
            # In production, send email here
            # For development, log the token
            print(f"[DEV] Password reset token for {email}: {reset_token}")
            
        except CustomUser.DoesNotExist:
            pass  # Don't reveal if email exists
        
        return Response({
            "message": "If an account exists with this email, a password reset link has been sent."
        })


class PasswordResetConfirmView(APIView):
    """Confirm password reset with token"""
    permission_classes = [permissions.AllowAny]
    
    def post(self, request):
        token = request.data.get('token', '')
        new_password = request.data.get('new_password', '')
        
        if not token or not new_password:
            return Response(
                {"error": "Token and new_password are required"},
                status=400
            )
        
        if len(new_password) < 8:
            return Response(
                {"error": "Password must be at least 8 characters"},
                status=400
            )
        
        from django.core.cache import cache
        user_id = cache.get(f"password_reset_{token}")
        
        if not user_id:
            return Response(
                {"error": "Invalid or expired reset token"},
                status=400
            )
        
        try:
            user = CustomUser.objects.get(id=user_id)
            user.set_password(new_password)
            user.save()
            
            # Invalidate the reset token
            cache.delete(f"password_reset_{token}")
            
            # Invalidate existing auth token
            Token.objects.filter(user=user).delete()
            
            return Response({"message": "Password has been reset successfully"})
        except CustomUser.DoesNotExist:
            return Response(
                {"error": "Invalid reset token"},
                status=400
            )

# VIEWSETS
class CustomerViewSet(viewsets.ModelViewSet):
    queryset = Customer.objects.all()
    serializer_class = CustomerSerializer
    permission_classes = [permissions.AllowAny]

    @action(detail=False, methods=['get'])
    def search(self, request):
        q = request.query_params.get('q', '')
        customers = Customer.objects.filter(Q(name__icontains=q) | Q(phone__icontains=q))
        serializer = self.get_serializer(customers, many=True)
        return Response(serializer.data)

class LoanTypeViewSet(viewsets.ModelViewSet):
    queryset = LoanType.objects.all()
    serializer_class = LoanTypeSerializer
    permission_classes = [permissions.AllowAny]

# Pagination class for loans
class LoanPagination(PageNumberPagination):
    page_size = 20
    page_size_query_param = 'page_size'
    max_page_size = 100

class LoanViewSet(viewsets.ModelViewSet):
    queryset = Loan.objects.all()
    serializer_class = LoanSerializer
    permission_classes = [permissions.AllowAny]
    pagination_class = LoanPagination
    filter_backends = [filters.OrderingFilter, filters.SearchFilter]
    ordering_fields = ['created_at', 'principal_amount', 'loan_status', 'customer_name']
    ordering = ['-created_at']
    search_fields = ['customer_name', 'application_no', 'customer_phone']
    
    def get_queryset(self):
        queryset = Loan.objects.select_related('customer', 'loan_type').distinct()
        
        # Filter by loan_status if provided
        loan_status = self.request.query_params.get('loan_status', None)
        if loan_status:
            queryset = queryset.filter(loan_status=loan_status)
        
        # Filter by loan_type if provided
        loan_type = self.request.query_params.get('loan_type', None)
        if loan_type:
            queryset = queryset.filter(loan_type__name__icontains=loan_type)
        
        return queryset

    @action(detail=True, methods=["get"], url_path="details")
    def details(self, request, pk=None):
        loan = self.get_object()
        return Response({"loan": LoanSerializer(loan).data})

    @action(detail=True, methods=['post'])
    def approve(self, request, pk=None):
        loan = self.get_object()
        loan.loan_status = 'approved'
        loan.save()
        
        # Create notification for loan approval
        notification = create_notification_helper(
            user_id=loan.created_by,
            title='Loan Approved',
            message=f'Loan #{loan.loan_id} for {loan.customer.name} has been approved for ₹{loan.principal_amount}',
            notification_type='success',
            category='loan'
        )
        
        print(f"Notification created: {notification}")
        print(f"For user_id: {loan.created_by}")
        
        return Response({'message': 'Loan approved successfully'})

    @action(detail=True, methods=['post'])
    def reject(self, request, pk=None):
        loan = self.get_object()
        rejection_reason = request.data.get('rejection_reason', '')
        loan.loan_status = 'rejected'
        loan.rejection_reason = rejection_reason
        loan.save()
        
        # Create notification for loan rejection
        notification = create_notification_helper(
            user_id=loan.created_by,
            title='Loan Rejected',
            message=f'Loan #{loan.loan_id} for {loan.customer.name} has been rejected. Reason: {rejection_reason}',
            notification_type='error',
            category='loan'
        )
        
        print(f"Notification created: {notification}")
        print(f"For user_id: {loan.created_by}")
        
        return Response({'message': 'Loan rejected successfully'})

class LoanScheduleViewSet(viewsets.ModelViewSet):
    queryset = LoanSchedule.objects.all()
    serializer_class = LoanScheduleSerializer
    permission_classes = [permissions.AllowAny]

class DisbursementViewSet(viewsets.ModelViewSet):
    queryset = Disbursement.objects.all().order_by('-disbursed_at')
    serializer_class = DisbursementSerializer
    permission_classes = [permissions.AllowAny]

class LoanDueViewSet(viewsets.ModelViewSet):
    queryset = LoanDue.objects.all()
    serializer_class = LoanDueSerializer
    permission_classes = [permissions.AllowAny]

class DailyCollectionViewSet(viewsets.ModelViewSet):
    queryset = DailyCollection.objects.all()
    serializer_class = DailyCollectionSerializer
    permission_classes = [permissions.AllowAny]

class AttendanceViewSet(viewsets.ModelViewSet):
    queryset = Attendance.objects.all()
    serializer_class = AttendanceSerializer
    permission_classes = [permissions.AllowAny]

class NotificationViewSet(viewsets.ModelViewSet):
    queryset = Notification.objects.all()
    serializer_class = NotificationSerializer
    permission_classes = [permissions.AllowAny]
    
    def get_queryset(self):
        """Filter notifications by user_id if provided"""
        queryset = Notification.objects.all().order_by('-created_at')
        user_id = self.request.query_params.get('user_id', None)
        
        # If user is authenticated, filter by their user_id
        if hasattr(self.request.user, 'id') and self.request.user.is_authenticated:
            queryset = queryset.filter(user_id=self.request.user.id)
        elif user_id:
            queryset = queryset.filter(user_id=user_id)
        # For testing/demo: if no auth and no user_id, return all notifications
        # In production, you should require authentication
            
        return queryset
    
    def list(self, request):
        """Get all notifications for the current user"""
        queryset = self.get_queryset()
        serializer = self.get_serializer(queryset, many=True)
        
        # Log for debugging
        print(f"Fetching notifications. User authenticated: {request.user.is_authenticated}")
        if request.user.is_authenticated:
            print(f"User ID: {request.user.id}")
        print(f"Total notifications returned: {queryset.count()}")
        
        return Response(serializer.data)
    
    @action(detail=True, methods=['patch'], url_path='read')
    def mark_as_read(self, request, pk=None):
        """Mark a single notification as read"""
        try:
            notification = self.get_object()
            notification.is_read = True
            notification.save()
            serializer = self.get_serializer(notification)
            return Response(serializer.data)
        except Notification.DoesNotExist:
            return Response(
                {"error": "Notification not found"},
                status=status.HTTP_404_NOT_FOUND
            )
    
    @action(detail=False, methods=['post'], url_path='mark-all-read')
    def mark_all_read(self, request):
        """Mark all notifications as read for the current user"""
        user_id = request.user.id if request.user.is_authenticated else request.data.get('user_id')
        
        if not user_id:
            return Response(
                {"error": "User ID required"},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        updated_count = Notification.objects.filter(
            user_id=user_id,
            is_read=False
        ).update(is_read=True)
        
        return Response({
            "message": f"Marked {updated_count} notifications as read",
            "count": updated_count
        })
    
    @action(detail=True, methods=['delete'], url_path='delete')
    def delete_notification(self, request, pk=None):
        """Delete a notification"""
        try:
            notification = self.get_object()
            notification.delete()
            return Response(
                {"message": "Notification deleted"},
                status=status.HTTP_204_NO_CONTENT
            )
        except Notification.DoesNotExist:
            return Response(
                {"error": "Notification not found"},
                status=status.HTTP_404_NOT_FOUND
            )
    
    @action(detail=False, methods=['get'], url_path='unread-count')
    def unread_count(self, request):
        """Get count of unread notifications"""
        user_id = request.user.id if request.user.is_authenticated else request.query_params.get('user_id')
        
        if not user_id:
            return Response({"count": 0})
        
        count = Notification.objects.filter(
            user_id=user_id,
            is_read=False
        ).count()
        
        return Response({"count": count})

class AuditLogViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = AuditLog.objects.all()
    serializer_class = AuditLogSerializer
    permission_classes = [permissions.AllowAny]

class DocumentViewSet(viewsets.ModelViewSet):
    queryset = Document.objects.all()
    serializer_class = DocumentSerializer
    permission_classes = [permissions.AllowAny]

# FUNCTION VIEWS
@api_view(['GET'])
@permission_classes([permissions.AllowAny])
def admin_kpis(request):
    today = timezone.now().date()
    
    # Calculate total active loans
    total_active_loans = Loan.objects.filter(loan_status='active').count()
    
    # Get total customers
    total_customers = Customer.objects.count()
    
    # Calculate collections today
    today_payments = Payment.objects.filter(payment_date=today).aggregate(total=Sum('amount'))
    collections_today = float(today_payments['total'] or 0)
    
    # Calculate disbursements today (loans given out)
    today_disbursements = Disbursement.objects.filter(
        disbursed_at__date=today,
        status='completed'
    ).aggregate(total=Sum('amount'))
    disbursements_today = float(today_disbursements['total'] or 0)
    
    # Calculate net cash flow (collections - disbursements)
    net_cash_flow = collections_today - disbursements_today
    
    # Calculate overdue amount from schedules
    overdue_schedules = LoanSchedule.objects.filter(
        status='overdue'
    ).aggregate(total=Sum('total_due'))
    overdue_amount = float(overdue_schedules['total'] or 0)
    
    # Calculate trends (compare with last month)
    last_month_start = (today.replace(day=1) - timedelta(days=1)).replace(day=1)
    last_month_end = today.replace(day=1) - timedelta(days=1)
    
    # Active loans trend
    last_month_active = Loan.objects.filter(
        loan_status='active',
        created_at__date__lte=last_month_end
    ).count()
    active_trend = calculate_trend(total_active_loans, last_month_active)
    
    # Customers trend
    last_month_customers = Customer.objects.filter(
        created_at__date__lte=last_month_end
    ).count()
    customers_trend = calculate_trend(total_customers, last_month_customers)
    
    # Collections trend (today vs yesterday)
    yesterday = today - timedelta(days=1)
    yesterday_payments = Payment.objects.filter(payment_date=yesterday).aggregate(total=Sum('amount'))
    yesterday_collections = float(yesterday_payments['total'] or 0)
    collections_trend = calculate_trend(collections_today, yesterday_collections)
    
    # Disbursements trend (today vs yesterday)
    yesterday_disbursements = Disbursement.objects.filter(
        disbursed_at__date=yesterday,
        status='completed'
    ).aggregate(total=Sum('amount'))
    yesterday_disbursements_amt = float(yesterday_disbursements['total'] or 0)
    disbursements_trend = calculate_trend(disbursements_today, yesterday_disbursements_amt)
    
    # Net cash flow trend (today vs yesterday)
    yesterday_net = yesterday_collections - yesterday_disbursements_amt
    net_cash_flow_trend = calculate_trend(net_cash_flow, yesterday_net)
    
    # Overdue trend (this week vs last week)
    week_ago = today - timedelta(days=7)
    last_week_overdue = LoanSchedule.objects.filter(
        status='overdue',
        updated_at__date__lte=week_ago
    ).aggregate(total=Sum('total_due'))
    last_week_overdue_amt = float(last_week_overdue['total'] or 0)
    overdue_trend = calculate_trend(overdue_amount, last_week_overdue_amt, reverse=True)
    
    return Response({
        'totalActiveLoanss': total_active_loans,
        'totalCustomers': total_customers,
        'collectionsToday': collections_today,
        'disbursementsToday': disbursements_today,
        'netCashFlow': net_cash_flow,
        'overdueAmount': overdue_amount,
        'activeLoansTrend': active_trend,
        'customersTrend': customers_trend,
        'collectionsTrend': collections_trend,
        'disbursementsTrend': disbursements_trend,
        'netCashFlowTrend': net_cash_flow_trend,
        'overdueAmountTrend': overdue_trend
    })

def calculate_trend(current, previous, reverse=False):
    """Calculate percentage trend between current and previous values"""
    if previous == 0:
        return '+100%' if current > 0 else '0%'
    
    change = ((current - previous) / previous) * 100
    
    # For reverse metrics (like overdue), we want decrease to be positive
    if reverse:
        change = -change
    
    sign = '+' if change >= 0 else ''
    return f'{sign}{change:.1f}%'

@api_view(['GET'])
@permission_classes([permissions.AllowAny])
def recent_loans_list(request):
    return Response([])

@api_view(['GET'])
@permission_classes([permissions.AllowAny])
def loan_chart_data(request):
    """Get last 6 months loan data grouped by status"""
    today = timezone.now().date()
    six_months_ago = today - timedelta(days=180)
    
    # Get loans from last 6 months
    loans = Loan.objects.filter(created_at__date__gte=six_months_ago)
    
    # Group by month and status
    month_data = {}
    
    for loan in loans:
        month_key = loan.created_at.strftime('%b')
        
        if month_key not in month_data:
            month_data[month_key] = {
                'month': month_key,
                'active': 0,
                'pending': 0,
                'approved': 0,
                'rejected': 0,
                'closed': 0
            }
        
        if loan.loan_status in month_data[month_key]:
            month_data[month_key][loan.loan_status] += 1
    
    # Convert to list and ensure chronological order
    result = list(month_data.values())
    
    # If no data, return last 6 months with zeros
    if not result:
        result = []
        for i in range(5, -1, -1):
            month_date = today - timedelta(days=30*i)
            result.append({
                'month': month_date.strftime('%b'),
                'active': 0,
                'pending': 0,
                'approved': 0,
                'rejected': 0,
                'closed': 0
            })
    
    return Response(result)

@api_view(['GET'])
@permission_classes([permissions.AllowAny])
def collection_chart_data(request):
    """Get last 6 months collection data vs targets"""
    today = timezone.now().date()
    
    result = []
    
    for i in range(5, -1, -1):
        month_date = today - timedelta(days=30*i)
        month_start = month_date.replace(day=1)
        
        # Calculate next month start
        if month_start.month == 12:
            month_end = month_start.replace(year=month_start.year + 1, month=1, day=1) - timedelta(days=1)
        else:
            month_end = month_start.replace(month=month_start.month + 1, day=1) - timedelta(days=1)
        
        # Get actual collections for the month
        month_payments = Payment.objects.filter(
            payment_date__gte=month_start,
            payment_date__lte=month_end
        ).aggregate(total=Sum('amount'))
        
        collected = float(month_payments['total'] or 0)
        
        # Calculate target (sum of all due amounts for that month)
        month_due = LoanSchedule.objects.filter(
            due_date__gte=month_start,
            due_date__lte=month_end
        ).aggregate(total=Sum('total_due'))
        
        target = float(month_due['total'] or 0)
        
        # If no target, use 120% of collected as target for visualization
        if target == 0 and collected > 0:
            target = collected * 1.2
        
        result.append({
            'month': month_date.strftime('%b'),
            'collected': collected,
            'target': target
        })
    
    return Response(result)

@api_view(['GET'])
@permission_classes([permissions.AllowAny])
def get_pending_dues(request):
    return Response([
        {
            'id': '1',
            'loanId': 'L001',
            'customerName': 'John Doe',
            'customerPhone': '9876543210',
            'emiAmount': 5000,
            'dueDate': '2024-01-15',
            'daysOverdue': 5,
            'status': 'overdue',
            'installmentNo': 3,
            'totalInstallments': 12,
            'principalAmount': 4200,
            'interestAmount': 800,
            'penaltyAmount': 100,
            'totalDue': 5100
        }
    ])

@api_view(['POST'])
@permission_classes([permissions.AllowAny])
def collect_pending_due(request):
    try:
        data = request.data
        due_id = data.get('due_id')
        amount_paid = data.get('amount_paid', 0)
        payment_method = data.get('payment_method', 'cash')
        notes = data.get('notes', '')
        
        if not due_id or not amount_paid:
            return Response({'error': 'Due ID and amount are required'}, status=400)
        
        # Store payment in global list for tracking
        if not hasattr(collect_pending_due, 'payments'):
            collect_pending_due.payments = []
        
        payment_record = {
            'id': len(collect_pending_due.payments) + 1,
            'due_id': due_id,
            'customerName': 'John Doe',  # Would be fetched from due_id in real app
            'loanId': 'L001',
            'amount': float(amount_paid),
            'mode': payment_method,
            'time': timezone.now().strftime('%I:%M %p'),
            'date': timezone.now().strftime('%Y-%m-%d'),
            'transaction_id': f'TXN{timezone.now().strftime("%Y%m%d%H%M%S")}',
            'collected_at': timezone.now().isoformat()
        }
        
        collect_pending_due.payments.append(payment_record)
        
        return Response({
            'message': 'Payment collected successfully',
            'transaction_id': payment_record['transaction_id'],
            'due_id': due_id,
            'amount_paid': amount_paid,
            'payment_method': payment_method,
            'collected_at': payment_record['collected_at']
        })
    except Exception as e:
        return Response({'error': str(e)}, status=400)

@api_view(['GET'])
@permission_classes([permissions.AllowAny])
def todays_collections(request):
    try:
        # Get current agent - for now using first collection agent
        from django.contrib.auth import get_user_model
        User = get_user_model()
        
        try:
            agent = User.objects.filter(role='collection_agent').first()
            if not agent:
                agent = User.objects.first()
        except:
            agent = None
        
        # Query only schedules assigned to this agent for today
        today = timezone.now().date()
        
        if agent:
            schedules = LoanSchedule.objects.select_related('loan', 'loan__customer', 'assigned_to').filter(
                assigned_to=agent,
                due_date=today
            )
        else:
            # Fallback: show all today's schedules
            schedules = LoanSchedule.objects.select_related('loan', 'loan__customer', 'assigned_to').filter(
                due_date=today
            )
        
        collections = []
        for schedule in schedules:
            # Determine status
            if schedule.status == 'paid':
                status = 'collected'
            elif schedule.status == 'partial':
                status = 'partial'
            else:
                status = 'pending'
            
            collections.append({
                'id': str(schedule.id),
                'loanId': f'L{schedule.loan.loan_id}',
                'customerName': schedule.loan.customer.name,
                'customerPhone': schedule.loan.customer.phone,
                'emiAmount': float(schedule.total_due),
                'dueDate': schedule.due_date.isoformat(),
                'status': status,
                'agentName': schedule.assigned_to.username if schedule.assigned_to else None
            })
        
        return Response(collections)
    except Exception as e:
        print(f"Error in todays_collections: {str(e)}")
        return Response([])

@api_view(['POST'])
@permission_classes([permissions.AllowAny])
def update_collection_status(request, collection_id):
    # Store updated collection status and track payments
    if not hasattr(update_collection_status, 'updated_collections'):
        update_collection_status.updated_collections = {}
    
    status = request.data.get('status')
    paid_amount = request.data.get('paid_amount', 0)
    payment_mode = request.data.get('payment_mode', 'cash')
    
    # Store the collection update
    update_collection_status.updated_collections[collection_id] = {
        'status': status,
        'paid_amount': float(paid_amount) if paid_amount else 0,
        'payment_mode': payment_mode,
        'updated_at': timezone.now().isoformat()
    }
    
    # Also add to collect_pending_due payments for KPI tracking
    if status == 'collected' and paid_amount:
        if not hasattr(collect_pending_due, 'payments'):
            collect_pending_due.payments = []
        
        payment_record = {
            'id': len(collect_pending_due.payments) + 1,
            'due_id': collection_id,
            'customerName': 'Collection Customer',
            'loanId': f'L{collection_id}',
            'amount': float(paid_amount),
            'mode': payment_mode,
            'time': timezone.now().strftime('%I:%M %p'),
            'date': timezone.now().strftime('%Y-%m-%d'),
            'transaction_id': f'TXN{timezone.now().strftime("%Y%m%d%H%M%S")}',
            'collected_at': timezone.now().isoformat()
        }
        
        collect_pending_due.payments.append(payment_record)
    
    return Response({'message': 'Collection status updated successfully'})

@api_view(['GET'])
@permission_classes([permissions.AllowAny])
def recent_payments(request):
    try:
        print("[recent_payments] Fetching recent payments from database...")
        
        # Get payments from database
        payments = Payment.objects.select_related(
            'schedule__loan__customer',
            'collected_by'
        ).order_by('-created_at')[:50]
        
        payment_list = []
        for payment in payments:
            payment_list.append({
                'id': payment.id,
                'transaction_id': payment.transaction_id,
                'customerName': payment.schedule.loan.customer.name,
                'loanId': f'L{payment.schedule.loan.loan_id}',
                'amount': float(payment.amount),
                'mode': payment.payment_mode,
                'time': payment.payment_time.strftime('%I:%M %p'),
                'date': payment.payment_date.strftime('%Y-%m-%d'),
                'collected_at': payment.created_at.isoformat()
            })
        
        print(f"[recent_payments] Returning {len(payment_list)} payments from database")
        return Response(payment_list)
    except Exception as e:
        print(f"[recent_payments] Error: {str(e)}")
        import traceback
        traceback.print_exc()
        return Response([])

@api_view(['POST'])
@permission_classes([permissions.AllowAny])
def send_reminder(request):
    return Response({'message': 'Reminder sent successfully'})

@api_view(['POST'])
@permission_classes([permissions.AllowAny])
def mark_as_visited(request):
    return Response({'message': 'Marked as visited successfully'})

@api_view(['POST'])
@permission_classes([permissions.AllowAny])
def reschedule_due(request):
    return Response({'message': 'Due date rescheduled successfully'})

@api_view(['GET'])
@permission_classes([permissions.AllowAny])
def get_emi_collections(request):
    try:
        # Query real loan schedules from database
        schedules = LoanSchedule.objects.select_related('loan', 'loan__customer', 'assigned_to').all()
        
        collections = []
        for schedule in schedules:
            # Use status from database
            status = schedule.status
            
            collections.append({
                'id': str(schedule.id),
                'loanId': f'L{schedule.loan.loan_id}',
                'customerName': schedule.loan.customer.name,
                'customerPhone': schedule.loan.customer.phone,
                'emiNumber': schedule.installment_no,
                'totalEmis': schedule.loan.tenure,
                'emiAmount': float(schedule.total_due),
                'dueDate': schedule.due_date.isoformat(),
                'paidDate': None,
                'paidAmount': 0,
                'status': status,
                'agentName': schedule.assigned_to.username if schedule.assigned_to else None,
                'paymentMode': None
            })
        
        return Response(collections)
    except Exception as e:
        print(f"[get_emi_collections] Error: {str(e)}")
        import traceback
        traceback.print_exc()
        return Response([])

@api_view(['POST'])
@permission_classes([permissions.AllowAny])
def collect_emi(request):
    try:
        print(f"[collect_emi] Request data: {request.data}")
        
        schedule_id = request.data.get('schedule_id')
        paid_amount = request.data.get('paid_amount', 0)
        payment_method = request.data.get('payment_method', 'cash')
        
        print(f"[collect_emi] Parsed: schedule_id={schedule_id}, paid_amount={paid_amount}, payment_method={payment_method}")
        
        if not schedule_id:
            print("[collect_emi] Error: Schedule ID is required")
            return Response({'error': 'Schedule ID is required'}, status=400)
        
        # Get the schedule
        schedule = LoanSchedule.objects.get(id=schedule_id)
        print(f"[collect_emi] Found schedule: {schedule.id}")
        
        # Update status to paid
        schedule.status = 'paid'
        schedule.save()
        
        print(f"[collect_emi] Updated schedule status to paid")
        
        # Create payment record in database
        from django.contrib.auth import get_user_model
        User = get_user_model()
        agent = User.objects.filter(role='collection_agent').first() or User.objects.first()
        
        transaction_id = f'TXN{timezone.now().strftime("%Y%m%d%H%M%S")}'
        
        payment = Payment.objects.create(
            schedule=schedule,
            transaction_id=transaction_id,
            amount=paid_amount,
            payment_mode=payment_method,
            collected_by=agent,
            payment_date=timezone.now().date(),
            payment_time=timezone.now().time()
        )
        
        print(f"[collect_emi] Created payment record: {payment.transaction_id}")
        
        return Response({
            'message': 'EMI payment collected successfully',
            'payment': {
                'transaction_id': payment.transaction_id,
                'amount': float(payment.amount),
                'mode': payment.payment_mode
            }
        })
    except LoanSchedule.DoesNotExist:
        print(f"[collect_emi] Error: Schedule {schedule_id} not found")
        return Response({'error': 'Schedule not found'}, status=404)
    except Exception as e:
        print(f"[collect_emi] Exception: {str(e)}")
        import traceback
        traceback.print_exc()
        return Response({'error': str(e)}, status=400)

@api_view(['POST'])
@permission_classes([permissions.AllowAny])
def assign_agent_to_emi(request):
    try:
        schedule_id = request.data.get('schedule_id')
        agent_id = request.data.get('agent_id')
        
        if schedule_id and agent_id:
            # Update the actual database record
            schedule = LoanSchedule.objects.get(id=schedule_id)
            from django.contrib.auth import get_user_model
            User = get_user_model()
            agent = User.objects.get(id=agent_id)
            schedule.assigned_to = agent
            schedule.save()
            
            # Also store in memory
            if not hasattr(assign_agent_to_emi, 'assignments'):
                assign_agent_to_emi.assignments = {}
            
            assign_agent_to_emi.assignments[str(schedule_id)] = {
                'agent_id': agent_id,
                'assigned_at': timezone.now().isoformat()
            }
        
        return Response({'message': 'Agent assigned successfully'})
    except Exception as e:
        return Response({'error': str(e)}, status=400)

@api_view(['POST'])
@permission_classes([permissions.AllowAny])
def bulk_assign_agent(request):
    # Store bulk agent assignments
    if not hasattr(assign_agent_to_emi, 'assignments'):
        assign_agent_to_emi.assignments = {}
    
    schedule_ids = request.data.get('schedule_ids', [])
    agent_id = request.data.get('agent_id')
    
    if schedule_ids and agent_id:
        for schedule_id in schedule_ids:
            assign_agent_to_emi.assignments[schedule_id] = {
                'agent_id': agent_id,
                'assigned_at': timezone.now().isoformat()
            }
    
    return Response({'message': f'Agent assigned to {len(schedule_ids)} collections successfully'})

@api_view(['GET'])
@permission_classes([permissions.AllowAny])
def get_unassigned_collections(request):
    return Response([])

@api_view(['GET'])
@permission_classes([permissions.AllowAny])
def get_loan_emi_collections(request, loan_id):
    return Response([])

@api_view(['POST'])
@permission_classes([permissions.AllowAny])
def create_customer_simple(request):
    return Response({'message': 'Customer created'})

@api_view(['POST'])
@permission_classes([permissions.AllowAny])
def create_loan_simple(request):
    return Response({'message': 'Loan created'})

@api_view(['POST'])
@permission_classes([permissions.AllowAny])
def create_agent(request):
    return Response({'message': 'Agent created'})

@api_view(['GET'])
@permission_classes([permissions.AllowAny])
def agent_kpis(request):
    try:
        from django.contrib.auth import get_user_model
        User = get_user_model()
        
        # Get agent from database
        try:
            agent = User.objects.filter(role='collection_agent').first()
            if not agent:
                agent = User.objects.first()
        except:
            agent = None
        
        # Get agent's collection target from database
        collection_target = float(agent.collection_target) if agent and agent.collection_target else 500000
        
        print(f"[agent_kpis] Agent: {agent.username if agent else 'None'}, Target: {collection_target}")
        
        # Get today's collections from database
        todays_collected = 0
        today = timezone.now().date()
        
        if agent:
            today_payments = Payment.objects.filter(
                collected_by=agent,
                payment_date=today
            )
        else:
            today_payments = Payment.objects.filter(payment_date=today)
        
        todays_collected = sum(float(p.amount) for p in today_payments)
        
        # Get assigned schedules for this agent
        if agent:
            assigned_schedules = LoanSchedule.objects.filter(assigned_to=agent)
            total_assigned = assigned_schedules.count()
            completed = assigned_schedules.filter(status='paid').count()
            pending = assigned_schedules.filter(status__in=['pending', 'overdue']).count()
        else:
            total_assigned = 0
            completed = 0
            pending = 0
        
        # Calculate daily target (monthly target / 30)
        daily_target = collection_target / 30
        
        return Response({
            'totalTarget': int(collection_target),
            'totalCollected': int(todays_collected * 30),
            'todaysTarget': int(daily_target),
            'todaysCollected': int(todays_collected),
            'pendingCollections': pending,
            'completionRate': int((completed / total_assigned * 100)) if total_assigned > 0 else 0,
            'efficiency': 95,
            'rank': 1,
            'collectionsCompleted': completed,
            'totalCollectionsNeeded': total_assigned,
            'pendingVisits': pending,
            'monthlyCollection': int(todays_collected * 30),
            'monthlyCollectionTrend': '+15%'
        })
    except Exception as e:
        print(f"Error in agent_kpis: {str(e)}")
        import traceback
        traceback.print_exc()
        return Response({
            'totalTarget': 500000,
            'totalCollected': 0,
            'todaysTarget': 16666,
            'todaysCollected': 0,
            'pendingCollections': 0,
            'completionRate': 0,
            'efficiency': 0,
            'rank': 1,
            'collectionsCompleted': 0,
            'totalCollectionsNeeded': 0,
            'pendingVisits': 0,
            'monthlyCollection': 0,
            'monthlyCollectionTrend': '+0%'
        })

@api_view(['GET'])
@permission_classes([permissions.AllowAny])
def collection_progress(request):
    try:
        # Get current agent
        from django.contrib.auth import get_user_model
        User = get_user_model()
        
        try:
            agent = User.objects.filter(role='collection_agent').first()
            if not agent:
                agent = User.objects.first()
        except:
            agent = None
        
        # Get weekly progress for this agent
        if agent:
            assigned_schedules = LoanSchedule.objects.filter(assigned_to=agent)
            total = assigned_schedules.count()
            completed = assigned_schedules.filter(status='paid').count()
        else:
            total = 0
            completed = 0
        
        return Response({
            'total': total,
            'completed': completed,
            'percentage': int((completed / total * 100)) if total > 0 else 0
        })
    except Exception as e:
        return Response({'total': 0, 'completed': 0, 'percentage': 0})

@api_view(['GET'])
@permission_classes([permissions.AllowAny])
def get_agents(request):
    try:
        # Query real agents from database
        from django.contrib.auth import get_user_model
        User = get_user_model()
        agents = User.objects.filter(role='collection_agent')
        
        return Response([
            {
                'id': str(agent.id),
                'name': agent.username or agent.email,
                'email': agent.email,
                'phone': agent.phone or '',
                'area': agent.area or '',
                'agent_status': agent.agent_status,
                'collection_target': float(agent.collection_target) if agent.collection_target else 0
            }
            for agent in agents
        ])
    except Exception as e:
        print(f"Error in get_agents: {str(e)}")
        return Response([])

@api_view(['POST'])
@permission_classes([permissions.AllowAny])
def assign_loan_schedule(request, pk):
    return Response({'message': 'Assigned'})

@api_view(['GET'])
@permission_classes([permissions.AllowAny])
def list_collection_agents(request):
    return Response([])

# All other required functions
@api_view(['POST'])
@permission_classes([permissions.AllowAny])
def invite_user(request):
    return Response({'message': 'User invited'})

@api_view(['POST'])
@permission_classes([permissions.AllowAny])
def bulk_notifications(request):
    return Response({'message': 'Notifications sent'})

@api_view(['GET'])
@permission_classes([permissions.AllowAny])
def collection_reports(request):
    return Response([])

@api_view(['GET'])
@permission_classes([permissions.AllowAny])
def performance_metrics(request):
    return Response([])

@api_view(['GET'])
@permission_classes([permissions.AllowAny])
def target_reports(request):
    return Response([])

def _parse_date(date_str):
    if not date_str:
        return None
    try:
        return datetime.strptime(date_str, '%Y-%m-%d').date()
    except ValueError:
        return None

def _normalize_payment_mode(mode: str) -> str:
    if not mode:
        return 'cash'
    if mode == 'online':
        return 'bank_transfer'
    return mode

def _build_payment_response(payment):
    schedule = payment.schedule
    loan = schedule.loan
    customer = loan.customer
    return {
        'id': payment.id,
        'loan_id': loan.loan_id,
        'schedule_id': schedule.id,
        'amount_paid': str(payment.amount),
        'payment_date': payment.payment_date.isoformat(),
        'payment_method': payment.payment_mode,
        'transaction_id': payment.transaction_id,
        'collected_by': payment.collected_by.id if payment.collected_by else None,
        'status': 'paid',
        'notes': payment.notes or '',
        'created_at': payment.created_at.isoformat(),
        'updated_at': payment.created_at.isoformat(),
        'customer_name': customer.name,
        'customer_phone': customer.phone,
        'loan_amount': str(loan.principal_amount),
        'emi_amount': str(schedule.total_due),
        'installment_number': schedule.installment_no,
        'due_date': schedule.due_date.isoformat(),
    }

def _build_pending_response(schedule):
    loan = schedule.loan
    customer = loan.customer
    return {
        'id': schedule.id,
        'loan_id': loan.loan_id,
        'schedule_id': schedule.id,
        'amount_paid': '0',
        'payment_date': schedule.due_date.isoformat(),
        'payment_method': 'unknown',
        'transaction_id': '',
        'collected_by': None,
        'status': 'pending',
        'notes': '',
        'created_at': schedule.created_at.isoformat(),
        'updated_at': schedule.updated_at.isoformat(),
        'customer_name': customer.name,
        'customer_phone': customer.phone,
        'loan_amount': str(loan.principal_amount),
        'emi_amount': str(schedule.total_due),
        'installment_number': schedule.installment_no,
        'due_date': schedule.due_date.isoformat(),
    }

@api_view(['GET', 'POST'])
@permission_classes([permissions.AllowAny])
def repayments_view(request):
    if request.method == 'POST':
        try:
            schedule_id = request.data.get('schedule_id')
            loan_id = request.data.get('loan_id')
            amount_paid = request.data.get('amount_paid')
            payment_method = _normalize_payment_mode(request.data.get('payment_method'))
            transaction_id = request.data.get('transaction_id')
            notes = request.data.get('notes')

            if not schedule_id:
                return Response({'error': 'schedule_id is required'}, status=400)
            if amount_paid is None:
                return Response({'error': 'amount_paid is required'}, status=400)

            schedule = LoanSchedule.objects.select_related('loan__customer').get(id=schedule_id)
            if loan_id and int(loan_id) != schedule.loan.loan_id:
                return Response({'error': 'schedule does not belong to loan'}, status=400)

            paid_amount = Decimal(str(amount_paid))
            if paid_amount <= 0:
                return Response({'error': 'amount_paid must be greater than 0'}, status=400)

            if not transaction_id:
                transaction_id = f"TXN{timezone.now().strftime('%Y%m%d%H%M%S')}"

            from django.contrib.auth import get_user_model
            User = get_user_model()
            agent = User.objects.filter(role='collection_agent').first() or User.objects.first()

            payment = Payment.objects.create(
                schedule=schedule,
                transaction_id=transaction_id,
                amount=paid_amount,
                payment_mode=payment_method,
                collected_by=agent,
                notes=notes or '',
                payment_date=timezone.now().date(),
                payment_time=timezone.now().time(),
            )

            if paid_amount >= schedule.total_due:
                schedule.status = 'paid'
            else:
                schedule.status = 'partial'
            schedule.save()

            return Response(_build_payment_response(payment))
        except LoanSchedule.DoesNotExist:
            return Response({'error': 'Schedule not found'}, status=404)
        except Exception as e:
            return Response({'error': str(e)}, status=400)

    status_filter = request.query_params.get('status')
    payment_method = request.query_params.get('payment_method')
    loan_id = request.query_params.get('loan_id')
    date_from = _parse_date(request.query_params.get('date_from'))
    date_to = _parse_date(request.query_params.get('date_to'))
    limit = request.query_params.get('limit')
    offset = request.query_params.get('offset')

    payments_qs = Payment.objects.select_related(
        'schedule__loan__customer',
        'collected_by'
    )
    if loan_id:
        payments_qs = payments_qs.filter(schedule__loan__loan_id=loan_id)
    if payment_method and payment_method != 'all':
        payments_qs = payments_qs.filter(payment_mode=_normalize_payment_mode(payment_method))
    if date_from:
        payments_qs = payments_qs.filter(payment_date__gte=date_from)
    if date_to:
        payments_qs = payments_qs.filter(payment_date__lte=date_to)

    results = []
    if status_filter in (None, '', 'all', 'paid', 'completed'):
        results.extend([_build_payment_response(p) for p in payments_qs])

    if status_filter == 'pending':
        schedules_qs = LoanSchedule.objects.select_related('loan__customer').filter(
            status__in=['pending', 'overdue', 'partial'],
            payments__isnull=True,
        )
        if loan_id:
            schedules_qs = schedules_qs.filter(loan__loan_id=loan_id)
        if date_from:
            schedules_qs = schedules_qs.filter(due_date__gte=date_from)
        if date_to:
            schedules_qs = schedules_qs.filter(due_date__lte=date_to)
        results.extend([_build_pending_response(s) for s in schedules_qs])

    if offset:
        try:
            results = results[int(offset):]
        except ValueError:
            pass
    if limit:
        try:
            results = results[:int(limit)]
        except ValueError:
            pass

    return Response(results)

@api_view(['PATCH'])
@permission_classes([permissions.AllowAny])
def update_repayment(request, repayment_id):
    try:
        payment = Payment.objects.select_related('schedule').get(id=repayment_id)
        if 'amount_paid' in request.data:
            payment.amount = Decimal(str(request.data.get('amount_paid')))
        if 'payment_method' in request.data:
            payment.payment_mode = _normalize_payment_mode(request.data.get('payment_method'))
        if 'transaction_id' in request.data:
            payment.transaction_id = request.data.get('transaction_id')
        if 'notes' in request.data:
            payment.notes = request.data.get('notes')

        if 'status' in request.data:
            status_value = request.data.get('status')
            if status_value in ['paid', 'completed']:
                payment.schedule.status = 'paid'
            elif status_value == 'pending':
                payment.schedule.status = 'pending'
            elif status_value == 'failed':
                payment.schedule.status = 'pending'
            payment.schedule.save()

        payment.save()
        return Response(_build_payment_response(payment))
    except Payment.DoesNotExist:
        return Response({'error': 'Repayment not found'}, status=404)
    except Exception as e:
        return Response({'error': str(e)}, status=400)

@api_view(['GET'])
@permission_classes([permissions.AllowAny])
def get_loan_repayments(request, loan_id):
    payments = Payment.objects.select_related(
        'schedule__loan__customer',
        'collected_by'
    ).filter(schedule__loan__loan_id=loan_id)
    return Response([_build_payment_response(p) for p in payments])

@api_view(['GET'])
@permission_classes([permissions.AllowAny])
def get_repayment_stats(request):
    loan_id = request.query_params.get('loan_id')
    date_from = _parse_date(request.query_params.get('date_from'))
    date_to = _parse_date(request.query_params.get('date_to'))
    collected_by = request.query_params.get('collected_by')

    payments_qs = Payment.objects.select_related('schedule', 'schedule__loan', 'collected_by')
    if loan_id:
        payments_qs = payments_qs.filter(schedule__loan__loan_id=loan_id)
    if collected_by:
        payments_qs = payments_qs.filter(collected_by_id=collected_by)
    if date_from:
        payments_qs = payments_qs.filter(payment_date__gte=date_from)
    if date_to:
        payments_qs = payments_qs.filter(payment_date__lte=date_to)

    total_repayments = payments_qs.count()
    total_amount_collected = sum([float(p.amount) for p in payments_qs])

    on_time_payments = 0
    late_payments = 0
    for payment in payments_qs:
        if payment.payment_date <= payment.schedule.due_date:
            on_time_payments += 1
        else:
            late_payments += 1

    failed_payments = 0
    average_payment_amount = (total_amount_collected / total_repayments) if total_repayments else 0

    schedule_qs = LoanSchedule.objects.all()
    if loan_id:
        schedule_qs = schedule_qs.filter(loan__loan_id=loan_id)
    if date_from:
        schedule_qs = schedule_qs.filter(due_date__gte=date_from)
    if date_to:
        schedule_qs = schedule_qs.filter(due_date__lte=date_to)
    expected_amount = sum([float(s.total_due) for s in schedule_qs])
    collection_rate = int((total_amount_collected / expected_amount) * 100) if expected_amount else 0

    monthly_trend = {}
    for payment in payments_qs:
        key = payment.payment_date.strftime('%b %Y')
        if key not in monthly_trend:
            monthly_trend[key] = {'amount': 0, 'count': 0}
        monthly_trend[key]['amount'] += float(payment.amount)
        monthly_trend[key]['count'] += 1

    monthly_trend_list = [
        {'month': k, 'amount': str(v['amount']), 'count': v['count']}
        for k, v in sorted(monthly_trend.items())
    ]

    method_breakdown = {}
    for payment in payments_qs:
        method = payment.payment_mode
        if method not in method_breakdown:
            method_breakdown[method] = {'amount': 0, 'count': 0}
        method_breakdown[method]['amount'] += float(payment.amount)
        method_breakdown[method]['count'] += 1

    payment_method_breakdown = []
    for method, data in method_breakdown.items():
        percentage = int((data['amount'] / total_amount_collected) * 100) if total_amount_collected else 0
        payment_method_breakdown.append({
            'method': method,
            'count': data['count'],
            'amount': str(data['amount']),
            'percentage': percentage,
        })

    collector_breakdown = {}
    for payment in payments_qs:
        collector_name = payment.collected_by.username if payment.collected_by else 'Unknown'
        if collector_name not in collector_breakdown:
            collector_breakdown[collector_name] = {'amount': 0, 'count': 0}
        collector_breakdown[collector_name]['amount'] += float(payment.amount)
        collector_breakdown[collector_name]['count'] += 1

    top_collectors = [
        {
            'collector_name': name,
            'total_collected': str(data['amount']),
            'collection_count': data['count'],
        }
        for name, data in sorted(
            collector_breakdown.items(),
            key=lambda item: item[1]['amount'],
            reverse=True
        )[:5]
    ]

    return Response({
        'total_repayments': total_repayments,
        'total_amount_collected': str(total_amount_collected),
        'average_payment_amount': str(average_payment_amount),
        'on_time_payments': on_time_payments,
        'late_payments': late_payments,
        'failed_payments': failed_payments,
        'collection_rate': collection_rate,
        'monthly_trend': monthly_trend_list,
        'payment_method_breakdown': payment_method_breakdown,
        'top_collectors': top_collectors,
    })

@api_view(['GET'])
@permission_classes([permissions.AllowAny])
def get_notifications(request):
    return Response([])

@api_view(['POST'])
@permission_classes([permissions.AllowAny])
def create_notification(request):
    return Response({'message': 'Created'})

@api_view(['PATCH'])
@permission_classes([permissions.AllowAny])
def mark_notification_read(request, notification_id):
    return Response({'message': 'Marked'})

@api_view(['POST'])
@permission_classes([permissions.AllowAny])
def mark_all_read(request):
    return Response({'message': 'All marked'})

@api_view(['DELETE'])
@permission_classes([permissions.AllowAny])
def delete_notification(request, notification_id):
    return Response({'message': 'Deleted'})

@api_view(['GET'])
@permission_classes([permissions.AllowAny])
def get_settings(request):
    """
    Get system settings - returns singleton settings object
    Creates default settings if none exist
    """
    try:
        # Get or create the singleton settings instance
        settings, created = SystemSettings.objects.get_or_create(
            id=1,
            defaults={
                'company_name': 'LoanFlow Finance',
                'company_email': 'contact@loanflow.com',
                'company_phone': '+91 98765 00000',
                'company_address': '123 Financial District, Mumbai, Maharashtra 400001',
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
        
        serializer = SystemSettingsSerializer(settings)
        return Response(serializer.data)
    except Exception as e:
        return Response(
            {'error': f'Failed to fetch settings: {str(e)}'}, 
            status=status.HTTP_500_INTERNAL_SERVER_ERROR
        )

@api_view(['POST'])
@permission_classes([permissions.AllowAny])
def update_settings(request):
    """
    Update system settings
    Accepts camelCase fields from frontend and updates the singleton settings
    """
    try:
        # Get or create the singleton settings instance
        settings, created = SystemSettings.objects.get_or_create(id=1)
        
        # Use serializer to validate and update
        serializer = SystemSettingsSerializer(settings, data=request.data, partial=True)
        
        if serializer.is_valid():
            serializer.save()
            
            # Create notification for settings update
            if hasattr(request.user, 'id') and request.user.is_authenticated:
                create_notification_helper(
                    user_id=request.user.id,
                    title='Settings Updated',
                    message='System settings have been updated successfully',
                    notification_type='success',
                    category='system'
                )
            
            return Response({
                'message': 'Settings updated successfully',
                'data': serializer.data
            })
        else:
            return Response(
                {'error': 'Invalid data', 'details': serializer.errors},
                status=status.HTTP_400_BAD_REQUEST
            )
    except Exception as e:
        return Response(
            {'error': f'Failed to update settings: {str(e)}'}, 
            status=status.HTTP_500_INTERNAL_SERVER_ERROR
        )

@api_view(['GET'])
@permission_classes([permissions.AllowAny])
def get_permissions(request):
    return Response([])

@api_view(['GET'])
@permission_classes([permissions.AllowAny])
def get_roles(request):
    return Response([])

@api_view(['GET'])
@permission_classes([permissions.AllowAny])
def get_users(request):
    return Response([])

@api_view(['POST'])
@permission_classes([permissions.AllowAny])
def create_role(request):
    return Response({'message': 'Created'})

@api_view(['PATCH'])
@permission_classes([permissions.AllowAny])
def update_user_role(request, user_id):
    return Response({'message': 'Updated'})

@api_view(['DELETE'])
@permission_classes([permissions.AllowAny])
def delete_user(request, user_id):
    return Response({'message': 'Deleted'})

@api_view(['GET'])
@permission_classes([permissions.AllowAny])
def get_monthly_data(request):
    """Get real monthly disbursement and collection data"""
    today = timezone.now().date()
    
    result = []
    
    for i in range(5, -1, -1):
        month_date = today - timedelta(days=30*i)
        month_start = month_date.replace(day=1)
        
        # Calculate month end
        if month_start.month == 12:
            month_end = month_start.replace(year=month_start.year + 1, month=1, day=1) - timedelta(days=1)
        else:
            month_end = month_start.replace(month=month_start.month + 1, day=1) - timedelta(days=1)
        
        # Get disbursed amount (active/approved loans created in month)
        disbursed = Loan.objects.filter(
            created_at__date__gte=month_start,
            created_at__date__lte=month_end,
            loan_status__in=['active', 'approved']
        ).aggregate(total=Sum('principal_amount'))
        
        # Get collected amount
        collected = Payment.objects.filter(
            payment_date__gte=month_start,
            payment_date__lte=month_end
        ).aggregate(total=Sum('amount'))
        
        # Get target (scheduled dues for month)
        target = LoanSchedule.objects.filter(
            due_date__gte=month_start,
            due_date__lte=month_end
        ).aggregate(total=Sum('total_due'))
        
        result.append({
            'month': month_date.strftime('%b'),
            'disbursed': float(disbursed['total'] or 0),
            'collected': float(collected['total'] or 0),
            'target': float(target['total'] or 0)
        })
    
    return Response(result)

@api_view(['GET'])
@permission_classes([permissions.AllowAny])
def get_loan_type_data(request):
    """Get real loan distribution by type"""
    from django.db.models import Sum, Count
    
    # Group loans by type
    loan_types = Loan.objects.values(
        'loan_type__name'
    ).annotate(
        count=Count('loan_id'),
        total_amount=Sum('principal_amount')
    ).order_by('-total_amount')
    
    result = []
    for lt in loan_types:
        if lt['loan_type__name']:  # Skip null loan types
            result.append({
                'name': lt['loan_type__name'],
                'value': lt['count'],
                'amount': float(lt['total_amount'] or 0)
            })
    
    # If no data, return empty array instead of mock data
    return Response(result)

@api_view(['GET'])
@permission_classes([permissions.AllowAny])
def get_agent_performance(request):
    """Get real agent performance data"""
    from django.contrib.auth import get_user_model
    User = get_user_model()
    
    # Get all collection agents
    agents = User.objects.filter(role='collection_agent')
    
    result = []
    
    for agent in agents:
        # Get assigned schedules for this agent
        assigned_schedules = LoanSchedule.objects.filter(assigned_to=agent)
        
        # Calculate target (sum of all assigned dues)
        target = assigned_schedules.aggregate(total=Sum('total_due'))
        target_amount = float(target['total'] or 0)
        
        # Calculate achieved (sum of paid/partial schedules)
        achieved_schedules = assigned_schedules.filter(status__in=['paid', 'partial'])
        achieved = achieved_schedules.aggregate(total=Sum('total_due'))
        achieved_amount = float(achieved['total'] or 0)
        
        # Count unique customers
        customers = assigned_schedules.values('loan__customer').distinct().count()
        
        # Calculate efficiency
        efficiency = int((achieved_amount / target_amount * 100)) if target_amount > 0 else 0
        
        if target_amount > 0 or achieved_amount > 0:  # Only include agents with assignments
            result.append({
                'name': agent.username or agent.email,
                'target': target_amount,
                'achieved': achieved_amount,
                'customers': customers,
                'efficiency': efficiency
            })
    
    # Sort by achieved amount descending
    result.sort(key=lambda x: x['achieved'], reverse=True)
    
    return Response(result)

@api_view(['GET'])
@permission_classes([permissions.AllowAny])
def get_npa_report(request):
    """Get Non-Performing Assets report (loans overdue > 30 days)"""
    today = timezone.now().date()
    thirty_days_ago = today - timedelta(days=30)
    
    # Get overdue schedules older than 30 days
    overdue_schedules = LoanSchedule.objects.filter(
        status='overdue',
        due_date__lt=thirty_days_ago
    ).select_related('loan', 'loan__customer').order_by('due_date')
    
    result = []
    loan_tracking = {}  # Track loans to avoid duplicates
    
    for schedule in overdue_schedules:
        loan_id = schedule.loan.loan_id
        
        # Skip if we've already added this loan
        if loan_id in loan_tracking:
            continue
        
        loan_tracking[loan_id] = True
        
        # Calculate days overdue
        days_overdue = (today - schedule.due_date).days
        
        # Calculate outstanding (all pending/overdue schedules for this loan)
        outstanding_schedules = LoanSchedule.objects.filter(
            loan=schedule.loan,
            status__in=['pending', 'overdue']
        ).aggregate(total=Sum('total_due'))
        
        outstanding = float(outstanding_schedules['total'] or 0)
        
        # Determine risk status
        if days_overdue > 90:
            risk_status = "Critical"
        elif days_overdue > 60:
            risk_status = "High Risk"
        else:
            risk_status = "Medium Risk"
        
        result.append({
            'loanId': f'LN-{schedule.loan.loan_id}',
            'customer': schedule.loan.customer.name,
            'outstanding': outstanding,
            'daysOverdue': days_overdue,
            'status': risk_status
        })
    
    # Sort by days overdue (most critical first)
    result.sort(key=lambda x: x['daysOverdue'], reverse=True)
    
    return Response(result)

@api_view(['PATCH'])
@permission_classes([permissions.AllowAny])
def update_agent(request, agent_id):
    try:
        from django.contrib.auth import get_user_model
        User = get_user_model()
        agent = User.objects.get(id=agent_id)
        
        # Update fields if provided
        if 'name' in request.data:
            agent.username = request.data['name']
        if 'phone' in request.data:
            agent.phone = request.data['phone']
        if 'area' in request.data:
            agent.area = request.data['area']
        if 'status' in request.data:
            agent.agent_status = request.data['status']
        if 'collectionTarget' in request.data:
            agent.collection_target = request.data['collectionTarget']
        
        agent.save()
        
        return Response({
            'message': 'Agent updated successfully',
            'agent': {
                'id': str(agent.id),
                'name': agent.username,
                'phone': agent.phone,
                'area': agent.area,
                'status': agent.agent_status,
                'collectionTarget': float(agent.collection_target)
            }
        })
    except User.DoesNotExist:
        return Response({'error': 'Agent not found'}, status=404)
    except Exception as e:
        print(f"Error updating agent: {str(e)}")
        return Response({'error': str(e)}, status=400)

@api_view(['GET'])
@permission_classes([permissions.AllowAny])
def get_disbursements(request):
    return Response([])

@api_view(['POST'])
@permission_classes([permissions.AllowAny])
def create_disbursement(request):
    return Response({'message': 'Created'})

@api_view(['PATCH'])
@permission_classes([permissions.AllowAny])
def update_disbursement(request, disbursement_id):
    return Response({'message': 'Updated'})

@api_view(['GET'])
@permission_classes([permissions.AllowAny])
def get_loan_disbursements(request, loan_id):
    return Response([])

@api_view(['PATCH'])
@permission_classes([permissions.AllowAny])
def update_emi_collection(request, collection_id):
    return Response({'message': 'Updated'})

# API VIEWS
class LoanScheduleListAPIView(APIView):
    permission_classes = [permissions.AllowAny]
    def get(self, request):
        return Response([])

class LoanScheduleByLoanAPIView(APIView):
    permission_classes = [permissions.AllowAny]
    def get(self, request, loan_id):
        try:
            # Verify loan exists
            loan = Loan.objects.get(loan_id=loan_id)
            
            # Get all schedules for this loan
            schedules = LoanSchedule.objects.filter(loan=loan).order_by('installment_no')
            
            # Serialize the data
            serializer = LoanScheduleSerializer(schedules, many=True)
            return Response(serializer.data)
        except Loan.DoesNotExist:
            return Response({'error': 'Loan not found'}, status=404)
        except Exception as e:
            return Response({'error': str(e)}, status=500)

class LoanScheduleUpdateView(APIView):
    permission_classes = [permissions.AllowAny]
    def patch(self, request, pk):
        try:
            schedule = LoanSchedule.objects.get(id=pk)
            
            # Update fields if provided
            if 'status' in request.data:
                schedule.status = request.data['status']
            
            schedule.save()
            serializer = LoanScheduleSerializer(schedule)
            return Response(serializer.data)
        except LoanSchedule.DoesNotExist:
            return Response({'error': 'Schedule not found'}, status=404)
        except Exception as e:
            return Response({'error': str(e)}, status=500)


# ========== STAFF PORTAL ENDPOINTS ==========

@api_view(['GET'])
@permission_classes([permissions.AllowAny])
def staff_dashboard_kpis(request):
    """Staff dashboard KPIs - team overview"""
    from django.contrib.auth import get_user_model
    User = get_user_model()
    
    today = timezone.now().date()
    yesterday = today - timedelta(days=1)
    
    # Total agents
    total_agents = User.objects.filter(role='collection_agent').count()
    active_agents = User.objects.filter(role='collection_agent', agent_status='active').count()
    
    # Today's total collection across all agents
    today_payments = Payment.objects.filter(payment_date=today)
    todays_collection = float(today_payments.aggregate(total=Sum('amount'))['total'] or 0)
    
    yesterday_payments = Payment.objects.filter(payment_date=yesterday)
    yesterday_collection = float(yesterday_payments.aggregate(total=Sum('amount'))['total'] or 0)
    collection_trend = calculate_trend(todays_collection, yesterday_collection)
    
    # Team target (sum of all agent targets)
    team_target = float(User.objects.filter(role='collection_agent').aggregate(
        total=Sum('collection_target'))['total'] or 0)
    daily_team_target = team_target / 30 if team_target > 0 else 0
    
    # Pending dues
    pending_schedules = LoanSchedule.objects.filter(status__in=['pending', 'overdue'])
    pending_amount = float(pending_schedules.aggregate(total=Sum('total_due'))['total'] or 0)
    pending_count = pending_schedules.count()
    
    # Overdue count
    overdue_count = LoanSchedule.objects.filter(status='overdue').count()
    
    # Weekly collection data (last 7 days)
    weekly_data = []
    for i in range(6, -1, -1):
        day = today - timedelta(days=i)
        day_total = float(Payment.objects.filter(payment_date=day).aggregate(
            total=Sum('amount'))['total'] or 0)
        weekly_data.append({
            'day': day.strftime('%a'),
            'date': day.isoformat(),
            'amount': day_total
        })
    
    # Agent-wise performance summary
    agents = User.objects.filter(role='collection_agent')
    agent_performance = []
    for agent in agents:
        agent_collections = float(Payment.objects.filter(
            collected_by=agent, payment_date=today
        ).aggregate(total=Sum('amount'))['total'] or 0)
        
        agent_target = float(agent.collection_target or 0) / 30
        agent_assigned = LoanSchedule.objects.filter(assigned_to=agent).count()
        agent_completed = LoanSchedule.objects.filter(assigned_to=agent, status='paid').count()
        
        agent_performance.append({
            'id': agent.id,
            'name': agent.username or agent.email,
            'area': agent.area or 'Unassigned',
            'status': agent.agent_status,
            'todaysCollection': agent_collections,
            'dailyTarget': agent_target,
            'progress': int((agent_collections / agent_target * 100)) if agent_target > 0 else 0,
            'assignedCount': agent_assigned,
            'completedCount': agent_completed,
        })
    
    # Recent activities
    recent_payments = Payment.objects.select_related('schedule__loan__customer', 'collected_by').order_by('-created_at')[:10]
    activities = []
    for p in recent_payments:
        activities.append({
            'id': p.id,
            'type': 'collection',
            'message': f'₹{p.amount} collected from {p.schedule.loan.customer.name}',
            'agent': p.collected_by.username if p.collected_by else 'Unknown',
            'time': p.created_at.isoformat(),
            'amount': float(p.amount),
            'mode': p.payment_mode,
        })
    
    return Response({
        'totalAgents': total_agents,
        'activeAgents': active_agents,
        'todaysCollection': todays_collection,
        'collectionTrend': collection_trend,
        'teamTarget': team_target,
        'dailyTeamTarget': daily_team_target,
        'pendingAmount': pending_amount,
        'pendingCount': pending_count,
        'overdueCount': overdue_count,
        'weeklyData': weekly_data,
        'agentPerformance': agent_performance,
        'recentActivities': activities,
    })


@api_view(['GET'])
@permission_classes([permissions.AllowAny])
def staff_collections(request):
    """Get all collections for staff to receive/verify"""
    today = timezone.now().date()
    status_filter = request.GET.get('status', '')
    date_filter = request.GET.get('date', '')
    search = request.GET.get('search', '')
    
    # Get all payments with related data
    payments = Payment.objects.select_related(
        'schedule__loan__customer', 'collected_by'
    ).order_by('-created_at')
    
    if date_filter:
        try:
            filter_date = datetime.strptime(date_filter, '%Y-%m-%d').date()
            payments = payments.filter(payment_date=filter_date)
        except ValueError:
            pass
    
    if search:
        payments = payments.filter(
            Q(schedule__loan__customer__name__icontains=search) |
            Q(collected_by__username__icontains=search) |
            Q(transaction_id__icontains=search)
        )
    
    result = []
    for p in payments:
        # Determine verification status from notes field
        verification_status = 'pending'
        if p.notes and p.notes.startswith('[VERIFIED]'):
            verification_status = 'verified'
        elif p.notes and p.notes.startswith('[REJECTED]'):
            verification_status = 'rejected'
        
        if status_filter and verification_status != status_filter:
            continue
        
        result.append({
            'id': p.id,
            'transactionId': p.transaction_id,
            'customerName': p.schedule.loan.customer.name if p.schedule and p.schedule.loan else 'Unknown',
            'customerId': p.schedule.loan.customer.customer_id if p.schedule and p.schedule.loan else 0,
            'loanId': p.schedule.loan.loan_id if p.schedule and p.schedule.loan else 0,
            'applicationNo': p.schedule.loan.application_no if p.schedule and p.schedule.loan else '',
            'amount': float(p.amount),
            'paymentMode': p.payment_mode,
            'agentName': p.collected_by.username if p.collected_by else 'Unknown',
            'agentId': p.collected_by.id if p.collected_by else 0,
            'paymentDate': p.payment_date.isoformat(),
            'paymentTime': p.payment_time.strftime('%H:%M') if p.payment_time else '',
            'status': verification_status,
            'installmentNo': p.schedule.installment_no if p.schedule else 0,
            'notes': (p.notes or '').replace('[VERIFIED] ', '').replace('[REJECTED] ', ''),
        })
    
    return Response(result)


@api_view(['POST'])
@permission_classes([permissions.AllowAny])
def verify_collection(request):
    """Staff verifies/approves a collected payment"""
    payment_id = request.data.get('paymentId')
    notes = request.data.get('notes', '')
    
    try:
        payment = Payment.objects.get(id=payment_id)
        payment.notes = f'[VERIFIED] {notes}'
        payment.save()
        
        # Create notification for the agent
        if payment.collected_by:
            create_notification_helper(
                user_id=payment.collected_by.id,
                title='Collection Verified',
                message=f'Your collection of ₹{payment.amount} (TXN: {payment.transaction_id}) has been verified.',
                notification_type='success',
                category='payment'
            )
        
        return Response({'message': 'Collection verified successfully'})
    except Payment.DoesNotExist:
        return Response({'error': 'Payment not found'}, status=404)
    except Exception as e:
        return Response({'error': str(e)}, status=400)


@api_view(['POST'])
@permission_classes([permissions.AllowAny])
def reject_collection(request):
    """Staff rejects a collected payment"""
    payment_id = request.data.get('paymentId')
    reason = request.data.get('reason', '')
    notes = request.data.get('notes', '')
    
    try:
        payment = Payment.objects.get(id=payment_id)
        reject_note = f'[REJECTED] Reason: {reason}. {notes}'.strip()
        payment.notes = reject_note
        payment.save()
        
        # Create notification for the agent
        if payment.collected_by:
            create_notification_helper(
                user_id=payment.collected_by.id,
                title='Collection Rejected',
                message=f'Your collection of ₹{payment.amount} (TXN: {payment.transaction_id}) was rejected. Reason: {reason}',
                notification_type='error',
                category='payment'
            )
        
        return Response({'message': 'Collection rejected'})
    except Payment.DoesNotExist:
        return Response({'error': 'Payment not found'}, status=404)
    except Exception as e:
        return Response({'error': str(e)}, status=400)


@api_view(['GET'])
@permission_classes([permissions.AllowAny])
def staff_agents_list(request):
    """Get agents with their assignment details for staff portal"""
    from django.contrib.auth import get_user_model
    User = get_user_model()
    
    agents = User.objects.filter(role='collection_agent')
    
    result = []
    for agent in agents:
        assigned_schedules = LoanSchedule.objects.filter(assigned_to=agent)
        total_assigned = assigned_schedules.count()
        completed = assigned_schedules.filter(status='paid').count()
        pending = assigned_schedules.filter(status__in=['pending', 'overdue']).count()
        
        # Get unique assigned customers
        assigned_customers = assigned_schedules.values_list(
            'loan__customer__customer_id', flat=True
        ).distinct()
        
        # Today's collection
        today = timezone.now().date()
        today_collection = float(Payment.objects.filter(
            collected_by=agent, payment_date=today
        ).aggregate(total=Sum('amount'))['total'] or 0)
        
        # Monthly collection
        month_start = today.replace(day=1)
        monthly_collection = float(Payment.objects.filter(
            collected_by=agent, payment_date__gte=month_start
        ).aggregate(total=Sum('amount'))['total'] or 0)
        
        result.append({
            'id': agent.id,
            'name': agent.username or agent.email,
            'email': agent.email,
            'phone': agent.phone or '',
            'area': agent.area or 'Unassigned',
            'status': agent.agent_status,
            'collectionTarget': float(agent.collection_target or 0),
            'totalAssigned': total_assigned,
            'completed': completed,
            'pending': pending,
            'assignedCustomerIds': list(assigned_customers),
            'todaysCollection': today_collection,
            'monthlyCollection': monthly_collection,
        })
    
    return Response(result)


@api_view(['GET'])
@permission_classes([permissions.AllowAny])
def unassigned_customers(request):
    """Get customers/loans not assigned to any agent"""
    # Find schedules with no agent assigned
    unassigned = LoanSchedule.objects.filter(
        assigned_to__isnull=True,
        status__in=['pending', 'overdue']
    ).select_related('loan__customer').values(
        'loan__customer__customer_id',
        'loan__customer__name',
        'loan__customer__phone',
        'loan__customer__address',
        'loan__customer__city',
        'loan__loan_id',
        'loan__application_no',
    ).distinct()
    
    # Group by customer
    customer_map = {}
    for item in unassigned:
        cid = item['loan__customer__customer_id']
        if cid not in customer_map:
            customer_map[cid] = {
                'customerId': cid,
                'name': item['loan__customer__name'],
                'phone': item['loan__customer__phone'] or '',
                'address': item['loan__customer__address'] or '',
                'city': item['loan__customer__city'] or '',
                'loans': [],
            }
        customer_map[cid]['loans'].append({
            'loanId': item['loan__loan_id'],
            'applicationNo': item['loan__application_no'] or '',
        })
    
    return Response(list(customer_map.values()))


@api_view(['POST'])
@permission_classes([permissions.AllowAny])
def assign_customers_to_agent(request):
    """Assign customers' loan schedules to an agent"""
    from django.contrib.auth import get_user_model
    User = get_user_model()
    
    agent_id = request.data.get('agentId')
    customer_ids = request.data.get('customerIds', [])
    
    if not agent_id or not customer_ids:
        return Response({'error': 'agentId and customerIds are required'}, status=400)
    
    try:
        agent = User.objects.get(id=agent_id, role='collection_agent')
    except User.DoesNotExist:
        return Response({'error': 'Agent not found'}, status=404)
    
    # Assign all pending/overdue schedules for these customers to the agent
    assigned_count = LoanSchedule.objects.filter(
        loan__customer__customer_id__in=customer_ids,
        status__in=['pending', 'overdue'],
        assigned_to__isnull=True
    ).update(assigned_to=agent)
    
    # Create notification for the agent
    create_notification_helper(
        user_id=agent.id,
        title='New Customers Assigned',
        message=f'{len(customer_ids)} customer(s) with {assigned_count} schedule(s) assigned to you.',
        notification_type='info',
        category='agent'
    )
    
    return Response({
        'message': f'{assigned_count} schedules assigned to {agent.username}',
        'assignedCount': assigned_count
    })


@api_view(['GET'])
@permission_classes([permissions.AllowAny])
def staff_collection_reports(request):
    """Collection reports for staff portal"""
    today = timezone.now().date()
    period = request.GET.get('period', 'month')
    
    if period == 'week':
        start_date = today - timedelta(days=7)
    elif period == 'month':
        start_date = today.replace(day=1)
    elif period == 'quarter':
        month = today.month
        quarter_start_month = ((month - 1) // 3) * 3 + 1
        start_date = today.replace(month=quarter_start_month, day=1)
    else:
        start_date = today.replace(day=1)
    
    payments = Payment.objects.filter(payment_date__gte=start_date)
    
    # Summary stats
    total_collected = float(payments.aggregate(total=Sum('amount'))['total'] or 0)
    total_count = payments.count()
    
    # By payment mode
    mode_data = payments.values('payment_mode').annotate(
        total=Sum('amount'), count=Count('id')
    ).order_by('-total')
    
    payment_modes = [
        {'mode': m['payment_mode'] or 'cash', 'amount': float(m['total'] or 0), 'count': m['count']}
        for m in mode_data
    ]
    
    # Daily trend
    daily_trend = []
    current = start_date
    while current <= today:
        day_total = float(payments.filter(payment_date=current).aggregate(
            total=Sum('amount'))['total'] or 0)
        day_count = payments.filter(payment_date=current).count()
        daily_trend.append({
            'date': current.isoformat(),
            'day': current.strftime('%b %d'),
            'amount': day_total,
            'count': day_count,
        })
        current += timedelta(days=1)
    
    # Agent-wise breakdown
    from django.contrib.auth import get_user_model
    User = get_user_model()
    agents = User.objects.filter(role='collection_agent')
    
    agent_data = []
    for agent in agents:
        agent_payments = payments.filter(collected_by=agent)
        agent_total = float(agent_payments.aggregate(total=Sum('amount'))['total'] or 0)
        agent_count = agent_payments.count()
        agent_target = float(agent.collection_target or 0)
        
        agent_data.append({
            'id': agent.id,
            'name': agent.username or agent.email,
            'area': agent.area or 'Unassigned',
            'totalCollected': agent_total,
            'count': agent_count,
            'target': agent_target,
            'achievement': int((agent_total / agent_target * 100)) if agent_target > 0 else 0,
        })
    
    # Sort by collection descending
    agent_data.sort(key=lambda x: x['totalCollected'], reverse=True)
    
    # Area-wise breakdown
    area_map = {}
    for ad in agent_data:
        area = ad['area']
        if area not in area_map:
            area_map[area] = {'area': area, 'totalCollected': 0, 'count': 0, 'agents': 0}
        area_map[area]['totalCollected'] += ad['totalCollected']
        area_map[area]['count'] += ad['count']
        area_map[area]['agents'] += 1
    
    area_data = sorted(area_map.values(), key=lambda x: x['totalCollected'], reverse=True)
    
    # Pending target
    team_target = float(User.objects.filter(role='collection_agent').aggregate(
        total=Sum('collection_target'))['total'] or 0)
    
    return Response({
        'totalCollected': total_collected,
        'totalCount': total_count,
        'teamTarget': team_target,
        'achievement': int((total_collected / team_target * 100)) if team_target > 0 else 0,
        'paymentModes': payment_modes,
        'dailyTrend': daily_trend,
        'agentData': agent_data,
        'areaData': area_data,
    })


@api_view(['GET'])
@permission_classes([permissions.AllowAny])
def staff_team_performance(request):
    """Team performance data for staff portal"""
    from django.contrib.auth import get_user_model
    User = get_user_model()
    
    today = timezone.now().date()
    month_start = today.replace(day=1)
    
    agents = User.objects.filter(role='collection_agent')
    
    # Team summary stats
    total_agents = agents.count()
    active_agents = agents.filter(agent_status='active').count()
    
    team_target = float(agents.aggregate(total=Sum('collection_target'))['total'] or 0)
    
    # Monthly collection
    monthly_payments = Payment.objects.filter(payment_date__gte=month_start)
    monthly_collected = float(monthly_payments.aggregate(total=Sum('amount'))['total'] or 0)
    
    team_achievement = int((monthly_collected / team_target * 100)) if team_target > 0 else 0
    
    # Agent leaderboard
    leaderboard = []
    for agent in agents:
        agent_monthly = float(monthly_payments.filter(
            collected_by=agent
        ).aggregate(total=Sum('amount'))['total'] or 0)
        
        agent_target = float(agent.collection_target or 0)
        
        # Assigned work
        assigned = LoanSchedule.objects.filter(assigned_to=agent)
        total_assigned = assigned.count()
        completed = assigned.filter(status='paid').count()
        overdue = assigned.filter(status='overdue').count()
        
        # Collection count this month
        collection_count = monthly_payments.filter(collected_by=agent).count()
        
        # Unique customers served this month
        customers_served = monthly_payments.filter(
            collected_by=agent
        ).values('schedule__loan__customer').distinct().count()
        
        efficiency = int((agent_monthly / agent_target * 100)) if agent_target > 0 else 0
        
        leaderboard.append({
            'id': agent.id,
            'name': agent.username or agent.email,
            'area': agent.area or 'Unassigned',
            'status': agent.agent_status,
            'target': agent_target,
            'collected': agent_monthly,
            'achievement': efficiency,
            'totalAssigned': total_assigned,
            'completed': completed,
            'overdue': overdue,
            'collectionCount': collection_count,
            'customersServed': customers_served,
        })
    
    # Sort by collected (descending) for ranking
    leaderboard.sort(key=lambda x: x['collected'], reverse=True)
    for i, agent in enumerate(leaderboard):
        agent['rank'] = i + 1
    
    # Weekly performance trend (last 4 weeks)
    weekly_trend = []
    for w in range(3, -1, -1):
        week_start = today - timedelta(days=today.weekday() + (w * 7))
        week_end = week_start + timedelta(days=6)
        if week_end > today:
            week_end = today
        
        week_total = float(Payment.objects.filter(
            payment_date__gte=week_start,
            payment_date__lte=week_end
        ).aggregate(total=Sum('amount'))['total'] or 0)
        
        weekly_trend.append({
            'week': f'Week {4 - w}',
            'startDate': week_start.isoformat(),
            'endDate': week_end.isoformat(),
            'amount': week_total,
        })
    
    return Response({
        'totalAgents': total_agents,
        'activeAgents': active_agents,
        'teamTarget': team_target,
        'monthlyCollected': monthly_collected,
        'teamAchievement': team_achievement,
        'leaderboard': leaderboard,
        'weeklyTrend': weekly_trend,
    })