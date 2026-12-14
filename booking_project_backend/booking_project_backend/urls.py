"""
URL configuration for booking_project_backend project.
"""

from django.contrib import admin
from django.urls import include, path

urlpatterns = [
    path("admin/", admin.site.urls),
    path("api/v1/auth/", include("core.urls")),
    path("api/v1/", include("booking_app.urls")),
]
