"""
Mock business views — no real DB tables needed.
These views demonstrate the permission system in action.
Each view checks RBAC rules before returning data.
"""
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework import status

from apps.permissions.decorators import require_auth, require_permission, has_permission


# ---------------------------------------------------------------------------
# Mock in-memory data (simulates what would come from DB)
# ---------------------------------------------------------------------------

MOCK_PRODUCTS = [
    {'id': 1, 'name': 'Ноутбук Dell XPS', 'price': 1500.00, 'owner_id': 2},
    {'id': 2, 'name': 'Смартфон Samsung S24', 'price': 900.00, 'owner_id': 3},
    {'id': 3, 'name': 'Монитор LG 27"', 'price': 400.00, 'owner_id': 2},
]

MOCK_ORDERS = [
    {'id': 1, 'product_id': 1, 'status': 'completed', 'owner_id': 2},
    {'id': 2, 'product_id': 2, 'status': 'pending', 'owner_id': 3},
    {'id': 3, 'product_id': 3, 'status': 'processing', 'owner_id': 2},
]

MOCK_SHOPS = [
    {'id': 1, 'name': 'TechWorld', 'city': 'Москва', 'owner_id': 2},
    {'id': 2, 'name': 'GadgetHub', 'city': 'Ташкент', 'owner_id': 3},
]


def filter_by_ownership(items, user_id, allow_all: bool):
    """Return all items if allow_all, else only items owned by user_id."""
    if allow_all:
        return items
    return [item for item in items if item.get('owner_id') == user_id]


# ---------------------------------------------------------------------------
# Products
# ---------------------------------------------------------------------------

class ProductListView(APIView):
    """
    GET  /api/business/products/   — list products
    POST /api/business/products/   — create product
    """

    @require_auth
    def get(self, request):
        can_read_all = has_permission(request.user, 'products', 'read_all')
        can_read = has_permission(request.user, 'products', 'read')

        if not can_read_all and not can_read:
            return Response(
                {'success': False, 'error': 'Доступ запрещён.'},
                status=status.HTTP_403_FORBIDDEN,
            )

        products = filter_by_ownership(MOCK_PRODUCTS, request.user.id, can_read_all)
        return Response({'success': True, 'products': products, 'count': len(products)})

    @require_permission('products', 'create')
    def post(self, request):
        new_product = {
            'id': max(p['id'] for p in MOCK_PRODUCTS) + 1,
            'name': request.data.get('name', 'Новый товар'),
            'price': request.data.get('price', 0.0),
            'owner_id': request.user.id,
        }
        # In real app: Product.objects.create(...)
        return Response(
            {'success': True, 'product': new_product, 'note': 'Mock — not persisted'},
            status=status.HTTP_201_CREATED,
        )


class ProductDetailView(APIView):
    """
    GET    /api/business/products/<pk>/
    PATCH  /api/business/products/<pk>/
    DELETE /api/business/products/<pk>/
    """

    def _get_product(self, pk):
        return next((p for p in MOCK_PRODUCTS if p['id'] == pk), None)

    @require_auth
    def get(self, request, pk):
        product = self._get_product(pk)
        if not product:
            return Response({'success': False, 'error': 'Товар не найден.'}, status=404)

        is_own = product['owner_id'] == request.user.id
        if not has_permission(request.user, 'products', 'read_all') and \
                not (is_own and has_permission(request.user, 'products', 'read')):
            return Response({'success': False, 'error': 'Доступ запрещён.'}, status=403)

        return Response({'success': True, 'product': product})

    @require_auth
    def patch(self, request, pk):
        product = self._get_product(pk)
        if not product:
            return Response({'success': False, 'error': 'Товар не найден.'}, status=404)

        is_own = product['owner_id'] == request.user.id
        if not has_permission(request.user, 'products', 'update_all') and \
                not (is_own and has_permission(request.user, 'products', 'update')):
            return Response({'success': False, 'error': 'Доступ запрещён.'}, status=403)

        updated = {**product, **{k: v for k, v in request.data.items() if k in ('name', 'price')}}
        return Response({'success': True, 'product': updated, 'note': 'Mock — not persisted'})

    @require_auth
    def delete(self, request, pk):
        product = self._get_product(pk)
        if not product:
            return Response({'success': False, 'error': 'Товар не найден.'}, status=404)

        is_own = product['owner_id'] == request.user.id
        if not has_permission(request.user, 'products', 'delete_all') and \
                not (is_own and has_permission(request.user, 'products', 'delete')):
            return Response({'success': False, 'error': 'Доступ запрещён.'}, status=403)

        return Response({'success': True, 'message': f'Товар #{pk} удалён (mock).'})


# ---------------------------------------------------------------------------
# Orders
# ---------------------------------------------------------------------------

class OrderListView(APIView):
    """GET /api/business/orders/"""

    @require_auth
    def get(self, request):
        can_read_all = has_permission(request.user, 'orders', 'read_all')
        can_read = has_permission(request.user, 'orders', 'read')

        if not can_read_all and not can_read:
            return Response({'success': False, 'error': 'Доступ запрещён.'}, status=403)

        orders = filter_by_ownership(MOCK_ORDERS, request.user.id, can_read_all)
        return Response({'success': True, 'orders': orders, 'count': len(orders)})


# ---------------------------------------------------------------------------
# Shops
# ---------------------------------------------------------------------------

class ShopListView(APIView):
    """GET /api/business/shops/"""

    @require_auth
    def get(self, request):
        can_read_all = has_permission(request.user, 'shops', 'read_all')
        can_read = has_permission(request.user, 'shops', 'read')

        if not can_read_all and not can_read:
            return Response({'success': False, 'error': 'Доступ запрещён.'}, status=403)

        shops = filter_by_ownership(MOCK_SHOPS, request.user.id, can_read_all)
        return Response({'success': True, 'shops': shops, 'count': len(shops)})
