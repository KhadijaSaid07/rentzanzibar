from django.contrib import admin

from .models import AvailabilityBlock, Booking, BookingStatusHistory


class BookingStatusHistoryInline(admin.TabularInline):
    model = BookingStatusHistory
    extra = 0
    readonly_fields = ("from_status", "to_status", "changed_by", "note", "changed_at")


@admin.register(Booking)
class BookingAdmin(admin.ModelAdmin):
    list_display = (
        "booking_reference",
        "asset",
        "customer",
        "start_date",
        "end_date",
        "quantity",
        "total_amount",
        "currency",
        "status",
    )
    list_filter = ("status", "currency", "delivery_requested")
    search_fields = ("booking_reference", "asset__title", "customer__email")
    inlines = [BookingStatusHistoryInline]


@admin.register(AvailabilityBlock)
class AvailabilityBlockAdmin(admin.ModelAdmin):
    list_display = ("asset", "block_type", "start_date", "end_date", "blocked_quantity")
    list_filter = ("block_type",)
    search_fields = ("asset__title", "reason")
