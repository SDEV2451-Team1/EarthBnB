from django_filters.rest_framework import DjangoFilterBackend
from rest_framework import viewsets
from rest_framework.filters import SearchFilter
from rest_framework.permissions import AllowAny, BasePermission, IsAuthenticated

from booking_app.filters import PropertyFilter
from booking_app.models import Property
from booking_app.serializers import (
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

    def get_queryset(self):
        queryset = Property.objects.select_related("host").prefetch_related(
            "amenities"
        )
        if self.action == "list":
            return queryset.filter(status="published")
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
        elif self.action == "create":
            permission_classes = [IsAuthenticated, IsHostUser]
        elif self.action in ("update", "partial_update", "destroy"):
            permission_classes = [IsAuthenticated, IsHostUser, IsPropertyOwner]
        else:
            permission_classes = [IsAuthenticated]
        return [permission() for permission in permission_classes]

    def perform_create(self, serializer):
        serializer.save(host=self.request.user)

