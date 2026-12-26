from rest_framework import serializers


class HealthCheckSerializer(serializers.Serializer):
    status = serializers.CharField()
    project = serializers.CharField()
    database = serializers.CharField()
    database_name = serializers.CharField()
    error = serializers.CharField(required=False)
