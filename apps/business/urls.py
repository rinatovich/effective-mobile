from django.urls import path
from . import views

urlpatterns = [
    path('products/', views.ProductListView.as_view(), name='products-list'),
    path('products/<int:pk>/', views.ProductDetailView.as_view(), name='products-detail'),
    path('orders/', views.OrderListView.as_view(), name='orders-list'),
    path('shops/', views.ShopListView.as_view(), name='shops-list'),
]
