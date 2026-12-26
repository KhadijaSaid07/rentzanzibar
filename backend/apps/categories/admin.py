from django.contrib import admin

from .models import AssetType, RentalCategory


class AssetTypeInline(admin.TabularInline):
    model = AssetType
    extra = 0
    fields = ("name", "tracking_mode", "is_active")


@admin.register(RentalCategory)
class RentalCategoryAdmin(admin.ModelAdmin):
    list_display = ("name", "slug", "display_order", "is_active")
    list_filter = ("is_active",)
    search_fields = ("name", "description")
    prepopulated_fields = {"slug": ("name",)}
    inlines = [AssetTypeInline]


@admin.register(AssetType)
class AssetTypeAdmin(admin.ModelAdmin):
    list_display = ("name", "category", "tracking_mode", "is_active")
    list_filter = ("category", "tracking_mode", "is_active")
    search_fields = ("name", "category__name")
    prepopulated_fields = {"slug": ("name",)}
