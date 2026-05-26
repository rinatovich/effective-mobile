from rest_framework import status
from rest_framework.response import Response
from rest_framework.views import APIView

from .decorators import require_admin
from .models import Role, BusinessElement, AccessRoleRule
from .serializers import (
    RoleSerializer, BusinessElementSerializer,
    AccessRoleRuleSerializer, UpdateAccessRuleSerializer,
)


class RoleListView(APIView):
    """GET /api/permissions/roles/ — list all roles (admin only)"""

    @require_admin
    def get(self, request):
        roles = Role.objects.all()
        return Response({'success': True, 'roles': RoleSerializer(roles, many=True).data})

    @require_admin
    def post(self, request):
        serializer = RoleSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        role = serializer.save()
        return Response(
            {'success': True, 'role': RoleSerializer(role).data},
            status=status.HTTP_201_CREATED,
        )


class RoleDetailView(APIView):
    """GET|PATCH|DELETE /api/permissions/roles/<pk>/"""

    def _get_role(self, pk):
        try:
            return Role.objects.get(pk=pk)
        except Role.DoesNotExist:
            return None

    @require_admin
    def get(self, request, pk):
        role = self._get_role(pk)
        if not role:
            return Response({'success': False, 'error': 'Роль не найдена.'}, status=404)
        return Response({'success': True, 'role': RoleSerializer(role).data})

    @require_admin
    def patch(self, request, pk):
        role = self._get_role(pk)
        if not role:
            return Response({'success': False, 'error': 'Роль не найдена.'}, status=404)
        serializer = RoleSerializer(role, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response({'success': True, 'role': serializer.data})

    @require_admin
    def delete(self, request, pk):
        role = self._get_role(pk)
        if not role:
            return Response({'success': False, 'error': 'Роль не найдена.'}, status=404)
        role.delete()
        return Response({'success': True, 'message': 'Роль удалена.'})


class BusinessElementListView(APIView):
    """GET /api/permissions/elements/"""

    @require_admin
    def get(self, request):
        elements = BusinessElement.objects.all()
        return Response({
            'success': True,
            'elements': BusinessElementSerializer(elements, many=True).data,
        })

    @require_admin
    def post(self, request):
        serializer = BusinessElementSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        element = serializer.save()
        return Response(
            {'success': True, 'element': BusinessElementSerializer(element).data},
            status=status.HTTP_201_CREATED,
        )


class AccessRuleListView(APIView):
    """GET /api/permissions/rules/ — list all access rules (admin)"""

    @require_admin
    def get(self, request):
        rules = AccessRoleRule.objects.select_related('role', 'element').all()
        # Optional filter by role
        role_id = request.query_params.get('role_id')
        if role_id:
            rules = rules.filter(role_id=role_id)
        return Response({
            'success': True,
            'rules': AccessRoleRuleSerializer(rules, many=True).data,
        })

    @require_admin
    def post(self, request):
        serializer = AccessRoleRuleSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        rule = serializer.save()
        return Response(
            {'success': True, 'rule': AccessRoleRuleSerializer(rule).data},
            status=status.HTTP_201_CREATED,
        )


class AccessRuleDetailView(APIView):
    """GET|PATCH|DELETE /api/permissions/rules/<pk>/"""

    def _get_rule(self, pk):
        try:
            return AccessRoleRule.objects.select_related('role', 'element').get(pk=pk)
        except AccessRoleRule.DoesNotExist:
            return None

    @require_admin
    def get(self, request, pk):
        rule = self._get_rule(pk)
        if not rule:
            return Response({'success': False, 'error': 'Правило не найдено.'}, status=404)
        return Response({'success': True, 'rule': AccessRoleRuleSerializer(rule).data})

    @require_admin
    def patch(self, request, pk):
        rule = self._get_rule(pk)
        if not rule:
            return Response({'success': False, 'error': 'Правило не найдено.'}, status=404)
        serializer = UpdateAccessRuleSerializer(rule, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response({
            'success': True,
            'rule': AccessRoleRuleSerializer(rule).data,
        })

    @require_admin
    def delete(self, request, pk):
        rule = self._get_rule(pk)
        if not rule:
            return Response({'success': False, 'error': 'Правило не найдено.'}, status=404)
        rule.delete()
        return Response({'success': True, 'message': 'Правило удалено.'})


class AssignRoleView(APIView):
    """POST /api/permissions/assign-role/ — assign role to user (admin only)"""

    @require_admin
    def post(self, request):
        from apps.users.models import User
        user_id = request.data.get('user_id')
        role_id = request.data.get('role_id')

        if not user_id or not role_id:
            return Response(
                {'success': False, 'error': 'user_id и role_id обязательны.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            user = User.objects.get(pk=user_id)
            role = Role.objects.get(pk=role_id)
        except (User.DoesNotExist, Role.DoesNotExist):
            return Response(
                {'success': False, 'error': 'Пользователь или роль не найдены.'},
                status=status.HTTP_404_NOT_FOUND,
            )

        user.role = role
        user.save(update_fields=['role'])
        return Response({
            'success': True,
            'message': f'Роль "{role.name}" назначена пользователю {user.email}.',
        })
