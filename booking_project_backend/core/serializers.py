from django.contrib.auth import get_user_model
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError as DjangoValidationError
from rest_framework import serializers

User = get_user_model()


class UserSerializer(serializers.ModelSerializer):

    class Meta:
        model = User
        fields = ("id", "username", "email", "role")
        read_only_fields = ["id", "role"]
        extra_kwargs = {
            "email": {"required": True},
            "role": {"required": False},
        }


class UserRegistrationSerializer(serializers.ModelSerializer):
    """Validate and create a new public user account (guest or host only)."""

    ALLOWED_ROLES = [
        (User.ROLE_GUEST, "Guest"),
        (User.ROLE_HOST, "Host"),
    ]

    email = serializers.EmailField(required=True, allow_blank=False)
    password = serializers.CharField(
        write_only=True,
        required=True,
        allow_blank=False,
        style={"input_type": "password"},
    )
    role = serializers.ChoiceField(choices=ALLOWED_ROLES, required=True)

    class Meta:
        model = User
        fields = ("id", "username", "email", "password", "role")
        read_only_fields = ("id",)

    def validate_email(self, value):
        normalized_email = value.strip().lower()
        if User.objects.filter(email__iexact=normalized_email).exists():
            raise serializers.ValidationError(
                "A user with this email already exists."
            )
        return normalized_email

    def validate(self, attrs):
        password = attrs.get("password")
        temp_user = User(
            username=attrs.get("username", ""),
            email=attrs.get("email", ""),
            role=attrs.get("role", User.ROLE_GUEST),
        )
        try:
            validate_password(password, user=temp_user)
        except DjangoValidationError as exc:
            raise serializers.ValidationError({"password": list(exc.messages)})
        return attrs

    def create(self, validated_data):
        return User.objects.create_user(
            username=validated_data["username"],
            email=validated_data["email"],
            password=validated_data["password"],
            role=validated_data["role"],
        )

