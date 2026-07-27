from ninja import NinjaAPI

from books.api import router as books_router


api = NinjaAPI(
    title="Book List API",
    version="1.0.0",
    description="Book management API with Django Ninja",
)

api.add_router("/books/", books_router)
