from django.contrib import admin

from .models import Payment, Refund, SecurityDeposit


@admin.register(Payment)
class PaymentAdmin(admin.ModelAdmin):
    list_display = (
        "transaction_reference",
        "booking",
        "total_paid",
        "commission_amount",
        "owner_earnings",
        "security_deposit_amount",
        "status",
    )
    list_filter = ("status", "payment_method", "currency")
    search_fields = ("transaction_reference", "booking__booking_reference", "customer__email")


@admin.register(SecurityDeposit)
class SecurityDepositAdmin(admin.ModelAdmin):
    list_display = ("booking", "held_amount", "deducted_amount", "refunded_amount", "status")
    list_filter = ("status",)


@admin.register(Refund)
class RefundAdmin(admin.ModelAdmin):
    list_display = ("booking", "amount", "currency", "status", "created_at")
    list_filter = ("status",)
