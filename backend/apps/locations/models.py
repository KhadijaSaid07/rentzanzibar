from django.db import models
from django.utils.text import slugify


class Island(models.Model):
    """Top-level Zanzibar island: Unguja or Pemba."""

    name = models.CharField(max_length=100, unique=True)
    slug = models.SlugField(max_length=120, unique=True, blank=True)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["name"]
        verbose_name = "Island"
        verbose_name_plural = "Islands"

    def save(self, *args, **kwargs):
        if not self.slug:
            self.slug = slugify(self.name)
        super().save(*args, **kwargs)

    def __str__(self):
        return self.name


class Region(models.Model):
    """Official Zanzibar administrative region belonging to an island."""

    island = models.ForeignKey(
        Island,
        on_delete=models.PROTECT,
        related_name="regions",
    )
    name = models.CharField(max_length=100)
    slug = models.SlugField(max_length=120, blank=True)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["island__name", "name"]
        constraints = [
            models.UniqueConstraint(
                fields=["island", "name"],
                name="unique_region_per_island",
            )
        ]

    def save(self, *args, **kwargs):
        if not self.slug:
            self.slug = slugify(self.name)
        super().save(*args, **kwargs)

    def __str__(self):
        return f"{self.name}, {self.island.name}"


class District(models.Model):
    """Official Zanzibar district (Wilaya) belonging to a region."""

    region = models.ForeignKey(
        Region,
        on_delete=models.PROTECT,
        related_name="districts",
    )
    name = models.CharField(max_length=100)
    slug = models.SlugField(max_length=120, blank=True)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["region__name", "name"]
        constraints = [
            models.UniqueConstraint(
                fields=["region", "name"],
                name="unique_district_per_region",
            )
        ]

    def save(self, *args, **kwargs):
        if not self.slug:
            self.slug = slugify(self.name)
        super().save(*args, **kwargs)

    def __str__(self):
        return f"{self.name} ({self.region.name})"


class Shehia(models.Model):
    """Local administrative area (Shehia) belonging to a district."""

    district = models.ForeignKey(
        District,
        on_delete=models.PROTECT,
        related_name="shehias",
    )
    name = models.CharField(max_length=120)
    slug = models.SlugField(max_length=140, blank=True)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["district__name", "name"]
        verbose_name = "Shehia"
        verbose_name_plural = "Shehias"
        constraints = [
            models.UniqueConstraint(
                fields=["district", "name"],
                name="unique_shehia_per_district",
            )
        ]

    def save(self, *args, **kwargs):
        if not self.slug:
            self.slug = slugify(self.name)
        super().save(*args, **kwargs)

    def __str__(self):
        return f"{self.name}, {self.district.name}"
