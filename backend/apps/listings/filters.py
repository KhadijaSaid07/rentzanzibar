import django_filters

from .models import Asset


class PublicAssetFilter(django_filters.FilterSet):
    min_price = django_filters.NumberFilter(field_name="price_amount", lookup_expr="gte")
    max_price = django_filters.NumberFilter(field_name="price_amount", lookup_expr="lte")
    category_slug = django_filters.CharFilter(field_name="category__slug")
    asset_type_slug = django_filters.CharFilter(field_name="asset_type__slug")
    island_slug = django_filters.CharFilter(field_name="island__slug")

    class Meta:
        model = Asset
        fields = [
            "category",
            "category_slug",
            "asset_type",
            "asset_type_slug",
            "island",
            "island_slug",
            "region",
            "district",
            "shehia",
            "pricing_period",
            "currency",
            "delivery_available",
            "is_featured",
            "provider",
        ]
