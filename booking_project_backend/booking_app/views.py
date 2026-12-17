from django_filters.rest_framework import DjangoFilterBackend
from rest_framework import mixins, viewsets
from rest_framework.filters import SearchFilter
from rest_framework.permissions import AllowAny, BasePermission, IsAuthenticated
from rest_framework.decorators import action
from rest_framework.response import Response

from datetime import timedelta
from django.utils import timezone

from decimal import Decimal
from django.db.models import Sum

from booking_app.filters import PropertyFilter
from booking_app.models import Amenity, Booking, Property
from booking_app.pagination import PropertyPagination
from booking_app.serializers import (
    AmenitySerializer,
    BookingSerializer,
    CreateUpdatePropertySerializer,
    ReadOnlyPropertySerializer,
)
from core.permissions import IsHostUser


class IsPropertyOwner(BasePermission):
    """Allow write access only to the host who owns the property."""

    message = "You do not have permission to modify or delete this property."

    def has_object_permission(self, request, view, obj):
        return obj.host == request.user


class PropertyViewSet(viewsets.ModelViewSet):
    """CRUD viewset for properties with per-action serializers and permissions."""

    filter_backends = [DjangoFilterBackend, SearchFilter]
    filterset_class = PropertyFilter
    search_fields = ["title", "description", "city", "country"]
    pagination_class = PropertyPagination

    def get_queryset(self):
        queryset = Property.objects.select_related("host").prefetch_related(
            "amenities"
        )
        if self.action == "list":
            return queryset.filter(status="published")
        if self.action == "host_properties":
            return queryset.filter(host = self.request.user)
        return queryset

    def get_serializer_class(self):
        if self.action in ("create", "update", "partial_update"):
            return CreateUpdatePropertySerializer
        return ReadOnlyPropertySerializer

    def get_permissions(self):
        if self.action == "list":
            permission_classes = [AllowAny]
        elif self.action == "retrieve":
            permission_classes = [IsAuthenticated]
        elif self.action in ("create", "host_properties", "host_stats"):
            permission_classes = [IsAuthenticated, IsHostUser]
        elif self.action in ("update", "partial_update", "destroy"):
            permission_classes = [IsAuthenticated, IsHostUser, IsPropertyOwner]
        else:
            permission_classes = [IsAuthenticated]
        return [permission() for permission in permission_classes]

    def perform_create(self, serializer):
        serializer.save(host=self.request.user)

    @action(detail = False, methods = ["get"], url_path= "host_properties", pagination_class = PropertyPagination )
    def host_properties(self, request):
        queryset = self.filter_queryset(self.get_queryset())
        page = self.paginate_queryset(queryset)
        if page is not None:
            serializer = self.get_serializer(page, many = True)
            return self.get_paginated_response(serializer.data)

        serializer = self.get_serializer(queryset, many = True)
        return Response(serializer.data)

    @action(detail = False, methods = ["get"], url_path= "host_stats")
    def host_stats(self, request):
        thirty_days_ago = timezone.now() - timedelta(days= 30)

        total_listings = Property.objects.filter(host = request.user).count()

        recent_bookings = Booking.objects.filter(
            property__host=request.user,
            created_at__gte=thirty_days_ago,
        ).exclude(status="cancelled")
        bookings_last_30_days = recent_bookings.count()
        earnings_last_30_days = (
            recent_bookings.aggregate(total=Sum("total_price"))["total"]
            or Decimal("0.00")
        )
        return Response(
        {
            "total_listings": total_listings,
            "bookings_last_30_days": bookings_last_30_days,
            "earnings_last_30_days": earnings_last_30_days,
        })   

class BookingViewSet(
    mixins.ListModelMixin,
    mixins.RetrieveModelMixin,
    mixins.CreateModelMixin,
    viewsets.GenericViewSet,
):
    serializer_class = BookingSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return Booking.objects.filter(guest=self.request.user)

    def perform_create(self, serializer):
        serializer.save(guest = self.request.user)


class AmenityViewSet(viewsets.ReadOnlyModelViewSet):
    """Read-only viewset for listing available property amenities."""

    queryset = Amenity.objects.all()
    serializer_class = AmenitySerializer
    permission_classes = [AllowAny]
    pagination_class = None
