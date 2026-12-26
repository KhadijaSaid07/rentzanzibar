from rest_framework import serializers

from .models import AssetType, RentalCategory


class AssetTypeSerializer(serializers.ModelSerializer):
    category_name = serializers.CharField(source="category.name", read_only=True)
    tracking_mode_display = serializers.CharField(
        source="get_tracking_mode_display", read_only=True
    )

    class Meta:
        model = AssetType
        fields = [
            "id",
            "category",
            "category_name",
            "name",
            "slug",
            "description",
            "tracking_mode",
            "tracking_mode_display",
            "specification_fields",
            "is_active",
        ]
        read_only_fields = ["id", "slug"]

    def validate_specification_fields(self, value):
        if not isinstance(value, list) or not all(isinstance(item, str) for item in value):
            raise serializers.ValidationError(
                "specification_fields must be a list of field name strings."
            )
        return value


class RentalCategorySerializer(serializers.ModelSerializer):
    asset_types = AssetTypeSerializer(many=True, read_only=True)

    class Meta:
        model = RentalCategory
        fields = [
            "id",
            "name",
            "slug",
            "description",
            "icon_name",
            "display_order",
            "is_active",
            "asset_types",
        ]
        read_only_fields = ["id", "slug"]
