from django.urls import path, include

urlpatterns = [
    path('api/auth/', include('apps.users.urls')),
    path('api/permissions/', include('apps.permissions.urls')),
    path('api/business/', include('apps.business.urls')),
]
