import django_filters

from booking_app.models import Amenity, Property


class PropertyFilter(django_filters.FilterSet):
    """FilterSet for filtering Property listings via query parameters."""

    city = django_filters.CharFilter(field_name="city", lookup_expr="icontains")
    country = django_filters.CharFilter(field_name="country", lookup_expr="icontains")
    property_type = django_filters.ChoiceFilter(choices=Property.PROPERTY_TYPE_CHOICES)
    status = django_filters.ChoiceFilter(choices=Property.STATUS_CHOICES)
    min_price = django_filters.NumberFilter(
        field_name="price_per_night", lookup_expr="gte"
    )
    max_price = django_filters.NumberFilter(
        field_name="price_per_night", lookup_expr="lte"
    )
    bedrooms = django_filters.NumberFilter(field_name="bedrooms", lookup_expr="gte")
    max_guests = django_filters.NumberFilter(
        field_name="max_guests", lookup_expr="gte"
    )
    amenities = django_filters.ModelMultipleChoiceFilter(
        field_name="amenities",
        queryset=Amenity.objects.all(),
        conjoined=True,
        distinct=True,
    )
    host = django_filters.NumberFilter(field_name="host_id")

    class Meta:
        model = Property
        fields = [
            "city",
            "country",
            "property_type",
            "status",
            "min_price",
            "max_price",
            "bedrooms",
            "max_guests",
            "amenities",
            "host",
        ]
