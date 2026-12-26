from rest_framework import serializers

from .models import District, Island, Region, Shehia


class IslandSerializer(serializers.ModelSerializer):
    class Meta:
        model = Island
        fields = ["id", "name", "slug", "is_active"]
        read_only_fields = ["id", "slug"]


class RegionSerializer(serializers.ModelSerializer):
    island_name = serializers.CharField(source="island.name", read_only=True)

    class Meta:
        model = Region
        fields = ["id", "island", "island_name", "name", "slug", "is_active"]
        read_only_fields = ["id", "slug"]


class DistrictSerializer(serializers.ModelSerializer):
    region_name = serializers.CharField(source="region.name", read_only=True)
    island_id = serializers.IntegerField(source="region.island_id", read_only=True)
    island_name = serializers.CharField(source="region.island.name", read_only=True)

    class Meta:
        model = District
        fields = [
            "id",
            "region",
            "region_name",
            "island_id",
            "island_name",
            "name",
            "slug",
            "is_active",
        ]
        read_only_fields = ["id", "slug"]


class ShehiaSerializer(serializers.ModelSerializer):
    district_name = serializers.CharField(source="district.name", read_only=True)
    region_id = serializers.IntegerField(source="district.region_id", read_only=True)
    region_name = serializers.CharField(source="district.region.name", read_only=True)
    island_id = serializers.IntegerField(
        source="district.region.island_id", read_only=True
    )
    island_name = serializers.CharField(
        source="district.region.island.name", read_only=True
    )

    class Meta:
        model = Shehia
        fields = [
            "id",
            "district",
            "district_name",
            "region_id",
            "region_name",
            "island_id",
            "island_name",
            "name",
            "slug",
            "is_active",
        ]
        read_only_fields = ["id", "slug"]
