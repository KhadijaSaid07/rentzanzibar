from django.contrib import admin

from .models import District, Island, Region, Shehia


@admin.register(Island)
class IslandAdmin(admin.ModelAdmin):
    list_display = ("name", "slug", "is_active")
    search_fields = ("name",)
    prepopulated_fields = {"slug": ("name",)}


@admin.register(Region)
class RegionAdmin(admin.ModelAdmin):
    list_display = ("name", "island", "is_active")
    list_filter = ("island", "is_active")
    search_fields = ("name",)
    prepopulated_fields = {"slug": ("name",)}


@admin.register(District)
class DistrictAdmin(admin.ModelAdmin):
    list_display = ("name", "region", "is_active")
    list_filter = ("region__island", "region", "is_active")
    search_fields = ("name",)
    prepopulated_fields = {"slug": ("name",)}


@admin.register(Shehia)
class ShehiaAdmin(admin.ModelAdmin):
    list_display = ("name", "district", "is_active")
    list_filter = ("district__region__island", "district__region", "district", "is_active")
    search_fields = ("name",)
    prepopulated_fields = {"slug": ("name",)}
