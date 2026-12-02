from django.contrib.auth import get_user_model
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

