from rest_framework.routers import DefaultRouter

from booking_app.views import AmenityViewSet, BookingViewSet, PropertyViewSet

router = DefaultRouter()
router.register(r"properties", PropertyViewSet, basename="property")
router.register(r"bookings", BookingViewSet, basename="booking")
router.register(r"amenities", AmenityViewSet, basename="amenity")

urlpatterns = router.urls

