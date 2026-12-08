import csv

from django.core.management.base import BaseCommand, CommandError
from django.db import transaction

from booking_app.models import Amenity, Property, PropertyAmenity
from core.models import UserProfile

from decimal import Decimal


class Command(BaseCommand):
    help = "Load properties from a CSV file into the database"

    def add_arguments(self, parser):
        parser.add_argument("csv_file", type=str, help="Path to the CSV file")
        parser.add_argument(
            "--host",
            type=str,
            default=None,
            help="Username of the host to assign properties to (defaults to first superuser)",
        )

    def handle(self, *args, **options):
        # TODO: Implement the property loader:
        # 1. Resolve the host: use options["host"] username if provided, else fall back to the first superuser.
        #    Raise CommandError if the user does not exist or no superuser is found.
        host_username = options["host"]

        if (host_username):
            try:
                host = UserProfile.objects.get(username = host_username)
            except UserProfile.DoesNotExist:
                raise CommandError(f"Host with username {host_username} doesn't exist")

        else:
            host = UserProfile.objects.filter(is_superuser = True).order_by("pk").first()
            if not host:
                raise CommandError("No host specified and no superuser exists")

        self.stdout.write(f"Resolved Host: {host}")

        # 2. Open the CSV at options["csv_file"] (raise CommandError if not found).
        csv_path = options["csv_file"]
        try:
            f = open(csv_path, mode="r", encoding="utf-8", newline="")
        except FileNotFoundError:
            raise CommandError(f"CSV file not found: {csv_path}")
        
        created_count = 0
        skipped_count = 0

        with f:
            reader = csv.DictReader(f)
            # 3. Inside a transaction.atomic() block, iterate rows with csv.DictReader.
            with transaction.atomic():
                for row in reader:
                #For each row, use Property.objects.get_or_create(title, city) with all other fields as defaults.
                    property, created = Property.objects.get_or_create(title = row["title"].strip(), city = row["city"].strip(),
                                                                   defaults = {
                                                                       "host": host,
                                                                       "description": row["description"],
                                                                       "property_type": row["property_type"],
                                                                       "address": row["address"],
                                                                       "state_province": row.get("state_province", "").strip(),
                                                                       "postal_code": row.get("postal_code", "").strip(),
                                                                       "country": row["country"],
                                                                       "bedrooms": int(row["bedrooms"]),
                                                                       "bathrooms": Decimal(row["bathrooms"]),
                                                                       "max_guests": int(row["max_guests"]),
                                                                       "price_per_night": Decimal(row["price_per_night"]),
                                                                       "status": row.get("status", "").strip() or "draft",
                                                                       "average_rating": (Decimal(row["average_rating"])
                                                                                          if row.get("average_rating","").strip()
                                                                                          else Decimal("0.00")),
                                                                        
                                                                        "total_reviews": (int(row["total_reviews"])
                                                                                          if row.get("total_reviews","").strip() 
                                                                                          else 0),
                                                                   })
                    if created:
                        #If the property was newly created, parse the pipe-separated "amenities" column and
                        #use get_or_create for each Amenity and PropertyAmenity.
                        created_count += 1
                        raw_amenities = row.get("amenities","")

                        amenity_names = [name.strip() for name in raw_amenities.split("|") if name.strip()]

                        for name in amenity_names:
                            amenity, _ = Amenity.objects.get_or_create(name = name)
                            PropertyAmenity.objects.get_or_create(property = property, amenity = amenity)
                    else:
                        skipped_count += 1
                    
        # 4. Print a success summary with the count of created vs. skipped properties.
        self.stdout.write(self.style.SUCCESS(f"Created {created_count} Properties\nSkipped {skipped_count} Properties"))
        
