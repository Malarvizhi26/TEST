from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import (
    SignupView, LoginView, LogoutView, ChangePasswordView, ProfileView,
    PasswordResetRequestView, PasswordResetConfirmView,
    CustomerViewSet, LoanTypeViewSet, LoanViewSet,
    LoanDueViewSet, DailyCollectionViewSet,
    AttendanceViewSet, NotificationViewSet, DisbursementViewSet,
    AuditLogViewSet, DocumentViewSet, assign_loan_schedule,
    list_collection_agents, LoanScheduleUpdateView, LoanScheduleViewSet,
    invite_user, bulk_notifications, collection_reports, 
    performance_metrics, target_reports,
    admin_kpis, recent_loans_list, loan_chart_data, collection_chart_data,
    agent_kpis, todays_collections, update_collection_status, recent_payments,
    collection_progress, repayments_view, update_repayment,
    get_loan_repayments, get_repayment_stats, get_notifications,
    create_notification, mark_notification_read, mark_all_read, delete_notification,
    get_settings, update_settings, get_permissions, get_roles,
    get_users, create_role, update_user_role, delete_user, get_monthly_data,
    get_loan_type_data, get_agent_performance, get_npa_report,
    get_agents, create_agent, update_agent, get_disbursements,
    create_disbursement, update_disbursement, get_loan_disbursements,
    get_emi_collections, collect_emi, update_emi_collection, 
    get_loan_emi_collections, assign_agent_to_emi, bulk_assign_agent,
    get_unassigned_collections, create_customer_simple, create_loan_simple,
    get_pending_dues, collect_pending_due, send_reminder, mark_as_visited, reschedule_due,
    staff_dashboard_kpis, staff_collections, verify_collection, reject_collection,
    staff_agents_list, unassigned_customers, assign_customers_to_agent,
    staff_collection_reports, staff_team_performance
)
from .views import LoanScheduleListAPIView, LoanScheduleByLoanAPIView
# Initialize router
router = DefaultRouter()
router.register(r'customers', CustomerViewSet)
router.register(r'loan-types', LoanTypeViewSet)
router.register(r'loans', LoanViewSet)
router.register(r'loan-dues', LoanDueViewSet)
router.register(r'daily-collections', DailyCollectionViewSet)
router.register(r'attendance', AttendanceViewSet)
router.register(r'notifications', NotificationViewSet)
router.register(r'loan-schedules', LoanScheduleViewSet, basename='loan-schedules')
router.register(r'disbursements', DisbursementViewSet)
router.register(r'audit-logs', AuditLogViewSet)
router.register(r'documents', DocumentViewSet)


# Combine all URL patterns
urlpatterns = [
    # Authentication endpoints
    path('login/', LoginView.as_view(), name='direct-login'),  # Direct login endpoint
    path('auth/signup/', SignupView.as_view(), name='signup'),
    path('auth/register/', SignupView.as_view(), name='register'),
    path('auth/login/', LoginView.as_view(), name='login'),
    path('auth/logout/', LogoutView.as_view(), name='logout'),
    path('auth/change-password/', ChangePasswordView.as_view(), name='change-password'),
    path('auth/password-reset/', PasswordResetRequestView.as_view(), name='password-reset'),
    path('auth/password-reset/confirm/', PasswordResetConfirmView.as_view(), name='password-reset-confirm'),
    path('auth/profile/', ProfileView.as_view(), name='profile'),
    
    # Customer creation test endpoint
    path('customers/create-simple/', create_customer_simple, name='create-customer-simple'),
    
    # Loan creation test endpoint
    path('loans/create-simple/', create_loan_simple, name='create-loan-simple'),
    
    # User management
    path('auth/users/invite/', invite_user, name='invite-user'),
    path('auth/agents/', list_collection_agents, name='list_collection_agents'),
    
    # Bulk operations
    path('auth/notifications/bulk/', bulk_notifications, name='bulk-notifications'),
    
    # Reports
    path('auth/reports/collections/', collection_reports, name='collection-reports'),
    path('auth/reports/performance/', performance_metrics, name='performance-metrics'),
    path('auth/reports/targets/', target_reports, name='target-reports'),
    
    # Loan schedules
    path('loan-schedules/', LoanScheduleListAPIView.as_view(), name='loan-schedules'),
    path('loan-schedules/<int:loan_id>/', LoanScheduleByLoanAPIView.as_view(), name='loan-schedules-by-loan'), 
    path('loan-schedules/<int:pk>/', LoanScheduleUpdateView.as_view(), name='update-loan-schedule'),
    path('loan-schedules/<int:pk>/assign/', assign_loan_schedule, name='assign-loan-schedule'),
    
    # Admin Dashboard endpoints
    path('admin/dashboard/kpis/', admin_kpis, name='admin-kpis'),
    path('admin/loans/', recent_loans_list, name='recent-loans'),
    path('admin/loans/chart-data/', loan_chart_data, name='loan-chart-data'),
    path('admin/collections/chart-data/', collection_chart_data, name='collection-chart-data'),
    
    # Agent Dashboard endpoints
    path('agent/dashboard/kpis/', agent_kpis, name='agent-kpis'),
    path('agent/collections/today/', todays_collections, name='todays-collections'),
    path('agent/collections/<int:collection_id>/update-status/', update_collection_status, name='update-collection-status'),
    path('agent/payments/', recent_payments, name='recent-payments'),
    path('agent/collections/progress/', collection_progress, name='collection-progress'),
    
    # Admin assignment endpoints
    path('admin/assign-agent/', assign_agent_to_emi, name='admin-assign-agent'),
    path('admin/bulk-assign-agent/', bulk_assign_agent, name='admin-bulk-assign-agent'),
    path('admin/unassigned-collections/', get_unassigned_collections, name='get-unassigned-collections'),

    # Repayment Management endpoints
    path('repayments/', repayments_view, name='repayments'),
    path('repayments/<int:repayment_id>/', update_repayment, name='update-repayment'),
    path('loans/<int:loan_id>/repayments/', get_loan_repayments, name='get-loan-repayments'),
    path('repayments/stats/', get_repayment_stats, name='get-repayment-stats'),

    # Notification Management endpoints
    path('notifications/', get_notifications, name='get-notifications'),
    path('notifications/create/', create_notification, name='create-notification'),
    path('notifications/<int:notification_id>/read/', mark_notification_read, name='mark-notification-read'),
    path('notifications/mark-all-read/', mark_all_read, name='mark-all-read'),
    path('notifications/<int:notification_id>/delete/', delete_notification, name='delete-notification'),

    # Settings Management endpoints
    path('settings/', get_settings, name='get-settings'),
    path('settings/update/', update_settings, name='update-settings'),

    # RBAC Management endpoints
    path('rbac/permissions/', get_permissions, name='get-permissions'),
    path('rbac/roles/', get_roles, name='get-roles'),
    path('rbac/users/', get_users, name='get-users'),
    path('rbac/roles/create/', create_role, name='create-role'),
    path('rbac/users/<int:user_id>/role/', update_user_role, name='update-user-role'),
    path('rbac/users/<int:user_id>/delete/', delete_user, name='delete-user'),

    # Dashboard Analytics endpoints
    path('dashboard/monthly-data/', get_monthly_data, name='get-monthly-data'),
    path('dashboard/loan-types/', get_loan_type_data, name='get-loan-type-data'),
    path('dashboard/agent-performance/', get_agent_performance, name='get-agent-performance'),
    path('dashboard/npa-report/', get_npa_report, name='get-npa-report'),

    # Agent Management endpoints
    path('agents/', get_agents, name='get-agents'),
    path('agents/create/', create_agent, name='create-agent'),
    path('agents/<int:agent_id>/', update_agent, name='update-agent'),
    path('agents/performance/', get_agent_performance, name='get-all-agent-performance'),
    path('agents/<int:agent_id>/performance/', get_agent_performance, name='get-agent-performance'),

    # Disbursement Management endpoints
    path('disbursements/', get_disbursements, name='get-disbursements'),
    path('disbursements/create/', create_disbursement, name='create-disbursement'),
    path('disbursements/<int:disbursement_id>/', update_disbursement, name='update-disbursement'),
    path('loans/<int:loan_id>/disbursements/', get_loan_disbursements, name='get-loan-disbursements'),

    # EMI Collection endpoints
    path('emi-collections/', get_emi_collections, name='get-emi-collections'),
    path('emi-collections/collect/', collect_emi, name='collect-emi'),
    path('emi-collections/<int:collection_id>/', update_emi_collection, name='update-emi-collection'),
    path('emi-collections/assign-agent/', assign_agent_to_emi, name='assign-agent-to-emi'),
    path('emi-collections/bulk-assign-agent/', bulk_assign_agent, name='bulk-assign-agent'),
    path('loans/<int:loan_id>/emi-collections/', get_loan_emi_collections, name='get-loan-emi-collections'),

    # Pending Dues endpoints
    path('pending-dues/', get_pending_dues, name='get-pending-dues'),
    path('pending-dues/collect/', collect_pending_due, name='collect-pending-due'),
    path('pending-dues/send-reminder/', send_reminder, name='send-reminder'),
    path('pending-dues/mark-visited/', mark_as_visited, name='mark-as-visited'),
    path('pending-dues/reschedule/', reschedule_due, name='reschedule-due'),

    # Staff Portal endpoints
    path('staff/dashboard/kpis/', staff_dashboard_kpis, name='staff-dashboard-kpis'),
    path('staff/collections/', staff_collections, name='staff-collections'),
    path('staff/collections/verify/', verify_collection, name='verify-collection'),
    path('staff/collections/reject/', reject_collection, name='reject-collection'),
    path('staff/agents/', staff_agents_list, name='staff-agents-list'),
    path('staff/agents/unassigned-customers/', unassigned_customers, name='unassigned-customers'),
    path('staff/agents/assign-customers/', assign_customers_to_agent, name='assign-customers-to-agent'),
    path('staff/reports/', staff_collection_reports, name='staff-collection-reports'),
    path('staff/performance/', staff_team_performance, name='staff-team-performance'),

    # API routes
    path('', include(router.urls)),
]
