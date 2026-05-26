from django.urls import path
from . import views

urlpatterns = [
    path('roles/', views.RoleListView.as_view(), name='roles-list'),
    path('roles/<int:pk>/', views.RoleDetailView.as_view(), name='roles-detail'),
    path('elements/', views.BusinessElementListView.as_view(), name='elements-list'),
    path('rules/', views.AccessRuleListView.as_view(), name='rules-list'),
    path('rules/<int:pk>/', views.AccessRuleDetailView.as_view(), name='rules-detail'),
    path('assign-role/', views.AssignRoleView.as_view(), name='assign-role'),
]
