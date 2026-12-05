import csv

from django.core.management.base import BaseCommand, CommandError
from django.db import transaction

from booking_app.models import Booking, Property
from core.models import UserProfile

from decimal import Decimal
from django.utils.dateparse import parse_datetime

from datetime import date


class Command(BaseCommand):
    help = "Load bookings from a CSV file into the database"

    def add_arguments(self, parser):
        parser.add_argument("csv_file", type=str, help="Path to the CSV file")
        parser.add_argument(
            "--guest",
            type=str,
            required=True,
            help="Username of the guest to associate with all bookings",
        )

    def handle(self, *args, **options):
        # 1. Look up the guest by options["guest"] username. Raise CommandError if not found.
        guest_username = options["guest"]
        try:
            guest = UserProfile.objects.get(username=guest_username)
        except UserProfile.DoesNotExist:
            raise CommandError(f"Guest user '{guest_username}' does not exist.")

        # 2. Open the CSV at options["csv_file"] (raise CommandError if not found).
        csv_path = options["csv_file"]
        try:
            f = open(csv_path, mode="r", encoding="utf-8", newline="")
        except FileNotFoundError:
            raise CommandError(f"CSV file not found: {csv_path}")

        def parse_dt(value):
            val = (value or "").strip()
            return parse_datetime(val) if val else None

        created_count = 0
        skipped_count = 0

        with f:
            reader = csv.DictReader(f)
            # 3. Inside a transaction.atomic() block, iterate rows with csv.DictReader.
            with transaction.atomic():
                for row in reader:
                    property_id = int(row["property_id"])
                    try:
                        # For each row, look up the Property by property_id (warn and skip if not found).
                        prop = Property.objects.get(id=property_id)
                    except Property.DoesNotExist:
                        self.stdout.write(
                            self.style.WARNING(
                                f"Property id={property_id} not found; skipping booking."
                            )
                        )
                        skipped_count += 1
                        continue
                        # Use Booking.objects.get_or_create(property, guest, check_in_date, check_out_date)
                    _, created = Booking.objects.get_or_create(
                        property=prop,
                        guest=guest,
                        check_in_date= date.fromisoformat(row["check_in_date"]),
                        check_out_date= date.fromisoformat(row["check_out_date"]),
                        # with all other fields as defaults. Handle nullable timestamp fields (empty string → None).
                        defaults={
                            "num_guests": int(row["num_guests"]),
                            "status": row["status"].strip(),
                            "nightly_rate": Decimal(row["nightly_rate"]),
                            "num_nights": int(row["num_nights"]),
                            "subtotal": Decimal(row["subtotal"]),
                            "total_price": Decimal(row["total_price"]),
                            "created_at": parse_dt(row.get("created_at")),
                            "confirmed_at": parse_dt(row.get("confirmed_at")),
                            "cancelled_at": parse_dt(row.get("cancelled_at")),
                            "completed_at": parse_dt(row.get("completed_at")),
                        },
                    )

                    if created:
                        created_count += 1
                    else:
                        skipped_count += 1

        # 4. Print a success summary with the count of created vs. skipped bookings.
        self.stdout.write(
            self.style.SUCCESS(
                f"Loaded bookings: {created_count} created, {skipped_count} skipped."
            )
        )
