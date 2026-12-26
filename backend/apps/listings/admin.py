from django.contrib import admin

from .models import Asset, AssetFeature, AssetImage, Favourite


class AssetImageInline(admin.TabularInline):
    model = AssetImage
    extra = 0


class AssetFeatureInline(admin.TabularInline):
    model = AssetFeature
    extra = 0


@admin.register(Asset)
class AssetAdmin(admin.ModelAdmin):
    list_display = (
        "title",
        "provider",
        "category",
        "asset_type",
        "price_amount",
        "currency",
        "pricing_period",
        "status",
        "is_featured",
        "is_demo",
    )
    list_filter = ("status", "category", "island", "region", "is_featured", "is_demo")
    search_fields = ("title", "description", "provider__display_name")
    inlines = [AssetImageInline, AssetFeatureInline]


@admin.register(Favourite)
class FavouriteAdmin(admin.ModelAdmin):
    list_display = ("user", "asset", "created_at")
    search_fields = ("user__email", "asset__title")
