from django.contrib.auth import get_user_model
from rest_framework import serializers

from booking_app.models import Amenity, Property

User = get_user_model()

class HostSerializer(serializers.ModelSerializer):
    """Basic host info for property listings."""

    class Meta:
        model = User
        fields = ("id", "username", "email")


class AmenitySerializer(serializers.ModelSerializer):
    """Serializer for property amenities."""

    class Meta:
        model = Amenity
        fields = ("id", "name", "description")


class ReadOnlyPropertySerializer(serializers.ModelSerializer):
    """Read-only serializer for a property and its nested details."""

    host = HostSerializer(read_only=True)
    amenities = AmenitySerializer(many=True, read_only=True)
    photos = serializers.SerializerMethodField()

    class Meta:
        model = Property
        fields = (
            "id",
            "host",
            "title",
            "description",
            "property_type",
            "address",
            "city",
            "state_province",
            "postal_code",
            "country",
            "bedrooms",
            "bathrooms",
            "max_guests",
            "price_per_night",
            "status",
            "average_rating",
            "total_reviews",
            "amenities",
            "photos",
            "created_at",
            "updated_at",
        )
        read_only_fields = fields

    def get_photos(self, obj):
        # PropertyPhoto is an optional challenge, so return [] for now so the frontend
        # renders its "No photo available" placeholder. Swap for PropertyPhotoSerializer if added later.
        return []