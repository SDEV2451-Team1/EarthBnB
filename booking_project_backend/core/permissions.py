from rest_framework.permissions import BasePermission

class IsHostUser(BasePermission):
    """Allow access only to authenticated users with the 'host' role."""

    message = "Only host users are allowed to perform this action."

    # Check that there is a user object, that the user is logged in, 
    # and that the user has the host role, returning a boolean. 
    def has_permission(self, request, view):
        return bool(
            request.user
            and request.user.is_authenticated
            and getattr(request.user, "role", None) == "host"
        )
