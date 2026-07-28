from ninja import NinjaAPI

from books.api import router as books_router
from books.auth_api import router as auth_router
from books.users_api import router as users_router


api = NinjaAPI(
    title="Book List API",
    version="1.0.0",
    description="Book management API with Django Ninja, JWT Authentication, and RBAC",
)

api.add_router("/auth/", auth_router)
api.add_router("/users/", users_router)
api.add_router("/books/", books_router)
