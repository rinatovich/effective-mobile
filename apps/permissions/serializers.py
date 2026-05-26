from rest_framework import serializers
from .models import Role, BusinessElement, AccessRoleRule


class RoleSerializer(serializers.ModelSerializer):
    class Meta:
        model = Role
        fields = ['id', 'name', 'description']


class BusinessElementSerializer(serializers.ModelSerializer):
    class Meta:
        model = BusinessElement
        fields = ['id', 'name', 'code', 'description']


class AccessRoleRuleSerializer(serializers.ModelSerializer):
    role_name = serializers.CharField(source='role.name', read_only=True)
    element_code = serializers.CharField(source='element.code', read_only=True)
    element_name = serializers.CharField(source='element.name', read_only=True)

    class Meta:
        model = AccessRoleRule
        fields = [
            'id', 'role', 'role_name', 'element', 'element_code', 'element_name',
            'read', 'read_all', 'create', 'update', 'update_all', 'delete', 'delete_all',
        ]


class UpdateAccessRuleSerializer(serializers.ModelSerializer):
    class Meta:
        model = AccessRoleRule
        fields = ['read', 'read_all', 'create', 'update', 'update_all', 'delete', 'delete_all']
