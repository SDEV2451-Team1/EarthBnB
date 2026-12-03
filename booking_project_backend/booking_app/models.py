from decimal import Decimal
from django.conf import settings
from django.db import models
from django.utils import timezone


class Amenity(models.Model):
    """Features or perks a property can offer (e.g., Wi-Fi, Pool, Parking)."""

    name = models.CharField(max_length=100, unique=True)
    description = models.TextField(blank=True, default="")

    class Meta:
        # Fix Django's default "Amenitys" pluralization in Admin
        verbose_name_plural = "amenities"
        ordering = ["name"]

    def __str__(self):
        return self.name


class Property(models.Model):
    """A rental listing owned by a host user."""

    PROPERTY_TYPE_CHOICES = [
        ("apartment", "Apartment"),
        ("house", "House"),
        ("villa", "Villa"),
        ("condo", "Condo"),
        ("townhouse", "Townhouse"),
        ("cottage", "Cottage"),
        ("studio", "Studio"),
        ("room", "Room"),
        ("other", "Other"),
    ]

    STATUS_CHOICES = [
        ("published", "Published"),
        ("draft", "Draft"),
        ("paused", "Paused"),
        ("archived", "Archived"),
    ]

    host = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="properties",
    )
    title = models.CharField(max_length=255)
    description = models.TextField()
    property_type = models.CharField(max_length=20, choices=PROPERTY_TYPE_CHOICES)
    address = models.CharField(max_length=255)
    city = models.CharField(max_length=100)
    state_province = models.CharField(max_length=100, blank=True, default="")
    postal_code = models.CharField(max_length=20, blank=True, default="")
    country = models.CharField(max_length=100)
    bedrooms = models.IntegerField()
    # Allow half-bathrooms (e.g., 2.5)
    bathrooms = models.DecimalField(max_digits=4, decimal_places=1)
    max_guests = models.IntegerField()
    price_per_night = models.DecimalField(max_digits=10, decimal_places=2)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default="draft")
    average_rating = models.DecimalField(max_digits=3, decimal_places=2, default=Decimal("0.00"))
    total_reviews = models.IntegerField(default=0)
    # Linked via the explicit PropertyAmenity join table
    amenities = models.ManyToManyField(
        Amenity,
        through="PropertyAmenity",
        related_name="properties",
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name_plural = "properties"
        # Default to newest listings first 
        ordering = ["-created_at"]

    def __str__(self):
        return f"{self.title} ({self.city})"


class PropertyAmenity(models.Model):
    """Join table linking properties and amenities."""

    property = models.ForeignKey(Property, on_delete=models.CASCADE)
    amenity = models.ForeignKey(Amenity, on_delete=models.CASCADE)

    class Meta:
        verbose_name_plural = "property amenities"
        # Prevent linking the same amenity to the same property more than once
        unique_together = ("property", "amenity")

    def __str__(self):
        return f"{self.property.title} - {self.amenity.name}"


class Booking(models.Model):
    """A guest reservation for a property over a check-in/check-out date range."""

    STATUS_CHOICES = [
        ("pending", "Pending"),
        ("confirmed", "Confirmed"),
        ("cancelled", "Cancelled"),
        ("completed", "Completed"),
    ]

    property = models.ForeignKey(
        Property,
        on_delete=models.CASCADE,
        related_name="bookings",
    )
    guest = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="bookings",
    )
    check_in_date = models.DateField()
    check_out_date = models.DateField()
    num_guests = models.IntegerField()
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default="pending")
    nightly_rate = models.DecimalField(max_digits=10, decimal_places=2, blank=True, null=True)
    num_nights = models.IntegerField(blank=True, null=True)
    subtotal = models.DecimalField(max_digits=10, decimal_places=2, blank=True, null=True)
    total_price = models.DecimalField(max_digits=10, decimal_places=2, blank=True, null=True)
    # Use default=timezone.now instead of auto_now_add so CSV imports can preserve historical timestamps
    created_at = models.DateTimeField(default=timezone.now)
    updated_at = models.DateTimeField(auto_now=True)
    confirmed_at = models.DateTimeField(null=True, blank=True)
    cancelled_at = models.DateTimeField(null=True, blank=True)
    completed_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ["-created_at"]

    def save(self, *args, **kwargs):
        # Auto-calculate night count and pricing when creating bookings via the API,
        # while preserving values passed explicitly 
        if self.check_in_date and self.check_out_date:
            nights = (self.check_out_date - self.check_in_date).days
            if self.num_nights is None:
                self.num_nights = max(nights, 0)
            if self.nightly_rate is None and self.property_id:
                self.nightly_rate = self.property.price_per_night
            if self.subtotal is None and self.nightly_rate is not None:
                self.subtotal = self.nightly_rate * self.num_nights
            if self.total_price is None:
                self.total_price = self.subtotal
        super().save(*args, **kwargs)

    def __str__(self):
        return f"Booking #{self.id} - {self.property.title} ({self.guest.username})"