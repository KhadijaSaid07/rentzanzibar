from django.core.management.base import BaseCommand
from django.db import transaction

from apps.categories.models import AssetType, RentalCategory
from apps.locations.models import District, Island, Region, Shehia

# Official Zanzibar Islands -> Regions -> Districts -> well-known Shehias
ZANZIBAR_LOCATIONS = {
    "Unguja": {
        "Mjini Magharibi": {
            "Mjini": [
                "Mji Mkongwe",
                "Shangani",
                "Kikwajuni Juu",
                "Kikwajuni Chini",
                "Malindi",
                "Mkunazini",
                "Vikokotoni",
                "Mwembeladu",
                "Kwahani",
                "Jang'ombe",
            ],
            "Magharibi A": [
                "Bububu",
                "Mtoni",
                "Mtoni Kidatu",
                "Chuini",
                "Kama",
                "Mwakaje",
            ],
            "Magharibi B": [
                "Mbweni",
                "Chukwani",
                "Fuoni Kibondeni",
                "Fumba",
                "Mwanakwerekwe",
                "Tomondo",
                "Mazizini",
            ],
        },
        "Kaskazini Unguja": {
            "Kaskazini A": [
                "Nungwi",
                "Kendwa",
                "Matemwe",
                "Kigomani",
                "Mkokotoni",
                "Gamba",
            ],
            "Kaskazini B": [
                "Kiwengwa",
                "Mahonda",
                "Donge",
                "Bumbwini",
                "Mangapwani",
            ],
        },
        "Kusini Unguja": {
            "Kati": [
                "Uroa",
                "Pongwe",
                "Chwaka",
                "Dunga",
                "Tunguu",
                "Mwera",
            ],
            "Kusini": [
                "Paje",
                "Bwejuu",
                "Jambiani Kikadini",
                "Jambiani Kibigija",
                "Makunduchi",
                "Kizimkazi Mkunguni",
                "Kizimkazi Dimbani",
                "Michamvi",
            ],
        },
    },
    "Pemba": {
        "Kaskazini Pemba": {
            "Wete": [
                "Wete",
                "Kipangani",
                "Jadida",
                "Gando",
                "Kojani",
                "Piki",
            ],
            "Micheweni": [
                "Micheweni",
                "Konde",
                "Tumbe",
                "Wingwi",
                "Msuka",
            ],
        },
        "Kusini Pemba": {
            "Chake Chake": [
                "Chake Chake",
                "Chanjaani",
                "Tibirinzi",
                "Wawi",
                "Pujini",
                "Mkoroshoni",
            ],
            "Mkoani": [
                "Mkoani",
                "Kengeja",
                "Kangani",
                "Mtambile",
                "Chambani",
            ],
        },
    },
}

# Five main RentZanzibar categories and their asset types
RENTAL_CATEGORIES = [
    {
        "name": "Properties and Spaces",
        "description": "Houses, apartments, rooms, villas, guest houses, shops, offices, and warehouses across Zanzibar.",
        "icon_name": "Building2",
        "display_order": 1,
        "asset_types": [
            ("House", AssetType.TrackingMode.INDIVIDUAL, ["bedrooms", "bathrooms", "furnished", "area_sqm", "parking"]),
            ("Apartment", AssetType.TrackingMode.INDIVIDUAL, ["bedrooms", "bathrooms", "floor", "furnished", "air_conditioning"]),
            ("Room", AssetType.TrackingMode.INDIVIDUAL, ["private_bathroom", "furnished", "air_conditioning", "wifi"]),
            ("Villa", AssetType.TrackingMode.INDIVIDUAL, ["bedrooms", "bathrooms", "swimming_pool", "beach_access", "furnished"]),
            ("Guest House", AssetType.TrackingMode.INDIVIDUAL, ["rooms_count", "wifi", "breakfast_included", "parking"]),
            ("Shop", AssetType.TrackingMode.INDIVIDUAL, ["area_sqm", "road_access", "electricity", "water_supply"]),
            ("Office", AssetType.TrackingMode.INDIVIDUAL, ["area_sqm", "workstations", "wifi", "air_conditioning", "parking"]),
            ("Warehouse", AssetType.TrackingMode.INDIVIDUAL, ["area_sqm", "loading_access", "security", "power_supply"]),
        ],
    },
    {
        "name": "Vehicles",
        "description": "Cars, motorcycles, vans, buses, and pickups for personal, business, or tour transport.",
        "icon_name": "Car",
        "display_order": 2,
        "asset_types": [
            ("Car", AssetType.TrackingMode.INDIVIDUAL, ["make", "model", "year", "transmission", "fuel_type", "seats", "driver_included"]),
            ("Motorcycle", AssetType.TrackingMode.INDIVIDUAL, ["make", "model", "engine_cc", "helmet_included"]),
            ("Van", AssetType.TrackingMode.INDIVIDUAL, ["make", "model", "seats", "air_conditioning", "driver_included"]),
            ("Bus", AssetType.TrackingMode.INDIVIDUAL, ["make", "model", "seats", "air_conditioning", "driver_included"]),
            ("Pickup", AssetType.TrackingMode.INDIVIDUAL, ["make", "model", "payload_kg", "four_wheel_drive", "driver_included"]),
        ],
    },
    {
        "name": "Construction Equipment and Tools",
        "description": "Generators, excavators, drilling machines, concrete mixers, ladders, welding machines, and tools.",
        "icon_name": "HardHat",
        "display_order": 3,
        "asset_types": [
            ("Generator", AssetType.TrackingMode.INDIVIDUAL, ["power_kva", "fuel_type", "phase", "noise_level"]),
            ("Excavator", AssetType.TrackingMode.INDIVIDUAL, ["operating_weight_tons", "bucket_capacity", "operator_included"]),
            ("Drilling Machine", AssetType.TrackingMode.QUANTITY, ["power_watts", "power_source", "chuck_size"]),
            ("Concrete Mixer", AssetType.TrackingMode.INDIVIDUAL, ["drum_capacity_liters", "power_source"]),
            ("Ladder", AssetType.TrackingMode.QUANTITY, ["height_meters", "material", "max_load_kg"]),
            ("Welding Machine", AssetType.TrackingMode.QUANTITY, ["amperage", "welding_type", "power_supply"]),
            ("Construction Tools", AssetType.TrackingMode.QUANTITY, ["tool_type", "brand", "condition"]),
        ],
    },
    {
        "name": "Events and Entertainment",
        "description": "Tents, chairs, tables, sound systems, projectors, decorations, and lighting equipment.",
        "icon_name": "Sparkles",
        "display_order": 4,
        "asset_types": [
            ("Tent", AssetType.TrackingMode.QUANTITY, ["capacity_people", "dimensions", "setup_included"]),
            ("Chairs", AssetType.TrackingMode.QUANTITY, ["chair_type", "color", "material"]),
            ("Tables", AssetType.TrackingMode.QUANTITY, ["table_shape", "seats_per_table", "material"]),
            ("Sound System", AssetType.TrackingMode.INDIVIDUAL, ["power_watts", "microphones_included", "technician_included"]),
            ("Projector", AssetType.TrackingMode.QUANTITY, ["lumens", "resolution", "screen_included"]),
            ("Decorations", AssetType.TrackingMode.QUANTITY, ["theme", "package_items", "setup_included"]),
            ("Lighting Equipment", AssetType.TrackingMode.QUANTITY, ["light_type", "power_watts", "controller_included"]),
        ],
    },
    {
        "name": "Bridal, Attire & Wedding Decor",
        "description": "Wedding dresses, bridal gowns, bridal makeup and styling (wapambaji), wedding hall and stage decoration (kupamba), traditional wedding attire, groom suits, and bridal accessories.",
        "icon_name": "Crown",
        "display_order": 5,
        "asset_types": [
            ("Wedding Dress", AssetType.TrackingMode.INDIVIDUAL, ["size", "color", "style", "dry_cleaning_included"]),
            ("Bridal Gown", AssetType.TrackingMode.INDIVIDUAL, ["size", "color", "style", "dry_cleaning_included"]),
            ("Bridal Makeup & Styling (Wapambaji)", AssetType.TrackingMode.INDIVIDUAL, ["service_type", "home_service", "trial_included", "hours_covered"]),
            ("Wedding Decoration (Kupamba)", AssetType.TrackingMode.QUANTITY, ["theme", "color_palette", "setup_included", "guest_capacity"]),
            ("Traditional Wedding Attire", AssetType.TrackingMode.QUANTITY, ["size", "color", "fabric", "accessories_included"]),
            ("Groom Suit", AssetType.TrackingMode.INDIVIDUAL, ["size", "color", "pieces_included", "dry_cleaning_included"]),
            ("Bridal Accessories", AssetType.TrackingMode.QUANTITY, ["item_type", "color", "pieces_count"]),
        ],
    },
    {
        "name": "Other Rentable Assets",
        "description": "Laptops, printers, cameras, office furniture, agricultural equipment, and other approved rentable items.",
        "icon_name": "Package",
        "display_order": 6,
        "asset_types": [
            ("Laptop", AssetType.TrackingMode.QUANTITY, ["brand", "processor", "ram_gb", "storage_gb"]),
            ("Printer", AssetType.TrackingMode.QUANTITY, ["brand", "printer_type", "color_support"]),
            ("Camera", AssetType.TrackingMode.INDIVIDUAL, ["brand", "model", "lenses_included", "video_resolution"]),
            ("Office Furniture", AssetType.TrackingMode.QUANTITY, ["item_type", "material", "dimensions"]),
            ("Agricultural Equipment", AssetType.TrackingMode.INDIVIDUAL, ["equipment_type", "power_source", "operator_included"]),
            ("Other Approved Item", AssetType.TrackingMode.QUANTITY, ["brand", "model", "condition"]),
        ],
    },
]


class Command(BaseCommand):
    help = "Seeds official Zanzibar locations (Unguja & Pemba) and the five RentZanzibar categories."

    @transaction.atomic
    def handle(self, *args, **options):
        for island_name, regions in ZANZIBAR_LOCATIONS.items():
            island, _ = Island.objects.get_or_create(name=island_name)
            for region_name, districts in regions.items():
                region, _ = Region.objects.get_or_create(island=island, name=region_name)
                for district_name, shehias in districts.items():
                    district, _ = District.objects.get_or_create(
                        region=region, name=district_name
                    )
                    for shehia_name in shehias:
                        Shehia.objects.get_or_create(
                            district=district, name=shehia_name
                        )

        for cat_data in RENTAL_CATEGORIES:
            category, _ = RentalCategory.objects.update_or_create(
                name=cat_data["name"],
                defaults={
                    "description": cat_data["description"],
                    "icon_name": cat_data["icon_name"],
                    "display_order": cat_data["display_order"],
                    "is_active": True,
                },
            )
            for type_name, tracking_mode, spec_fields in cat_data["asset_types"]:
                AssetType.objects.update_or_create(
                    category=category,
                    name=type_name,
                    defaults={
                        "tracking_mode": tracking_mode,
                        "specification_fields": spec_fields,
                        "is_active": True,
                    },
                )

        self.stdout.write(
            self.style.SUCCESS(
                f"Seeded {Island.objects.count()} islands, "
                f"{Region.objects.count()} regions, "
                f"{District.objects.count()} districts, "
                f"{Shehia.objects.count()} shehias, "
                f"{RentalCategory.objects.count()} categories, and "
                f"{AssetType.objects.count()} asset types."
            )
        )
