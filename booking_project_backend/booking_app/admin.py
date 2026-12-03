from django.contrib import admin
from booking_app.models import Amenity, Booking, Property, PropertyAmenity

admin.site.register(Property)
admin.site.register(Amenity)
admin.site.register(PropertyAmenity)
admin.site.register(Booking)