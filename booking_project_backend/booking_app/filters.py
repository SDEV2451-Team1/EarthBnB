from django import forms
import django_filters

from booking_app.models import Amenity, Booking, Property


class PropertyFilterForm(forms.Form):
    """Form class for PropertyFilter to validate check_in and check_out together."""

    def clean(self):
        cleaned_data = super().clean()

        # Skip cross-field checks if either date already failed format validation
        if "check_in" in self.errors or "check_out" in self.errors:
            return cleaned_data

        check_in = cleaned_data.get("check_in")
        check_out = cleaned_data.get("check_out")

        if check_in and not check_out:
            self.add_error(
                "check_out",
                "Both check_in and check_out dates are required to filter by availability.",
            )
        elif check_out and not check_in:
            self.add_error(
                "check_in",
                "Both check_in and check_out dates are required to filter by availability.",
            )
        elif check_in and check_out and check_out <= check_in:
            self.add_error(
                "check_out",
                "Check-out date must be after check-in date.",
            )

        return cleaned_data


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
    check_in = django_filters.DateFilter(method="pass_through")
    check_out = django_filters.DateFilter(method="pass_through")

    class Meta:
        model = Property
        form = PropertyFilterForm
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
            "check_in",
            "check_out",
        ]

    def pass_through(self, queryset, name, value):
        # Availability requires both dates together, so filtering happens in filter_queryset
        return queryset

    def filter_queryset(self, queryset):
        queryset = super().filter_queryset(queryset)

        check_in = self.form.cleaned_data.get("check_in")
        check_out = self.form.cleaned_data.get("check_out")

        if check_in and check_out:
            overlapping_property_ids = Booking.objects.filter(
                status__in=["pending", "confirmed"],
                check_in_date__lte=check_out,
                check_out_date__gte=check_in,
            ).values("property_id")
            queryset = queryset.exclude(id__in=overlapping_property_ids)

        return queryset
