from rest_framework.routers import DefaultRouter

from booking_app.views import PropertyViewSet

router = DefaultRouter()
router.register(r"properties", PropertyViewSet, basename="property")

urlpatterns = router.urls

