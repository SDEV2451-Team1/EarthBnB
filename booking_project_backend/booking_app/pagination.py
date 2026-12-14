from rest_framework.pagination import PageNumberPagination


class PropertyPagination(PageNumberPagination):
    """Paginate property listings at 10 results per page."""

    page_size = 10

