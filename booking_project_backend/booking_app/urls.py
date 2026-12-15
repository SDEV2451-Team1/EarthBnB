from rest_framework.routers import DefaultRouter

from booking_app.views import PropertyViewSet, BookingViewSet

router = DefaultRouter()
router.register(r"properties", PropertyViewSet, basename="property")
router.register(r"bookings", BookingViewSet, basename="booking")

urlpatterns = router.urls

