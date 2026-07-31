from datetime import datetime
from decimal import Decimal
from ninja import Schema


# --- Auth & User Schemas ---

class LoginSchema(Schema):
    username: str
    password: str


class RegisterSchema(Schema):
    username: str
    password: str
    email: str = ""
    first_name: str = ""
    last_name: str = ""
    role: str = "user"  # "admin", "author", "user"


class UserOutSchema(Schema):
    id: int
    username: str
    email: str
    first_name: str
    last_name: str
    role: str
    is_superuser: bool
    is_active: bool
    date_joined: datetime


class UserCreateSchema(Schema):
    username: str
    password: str
    email: str = ""
    first_name: str = ""
    last_name: str = ""
    role: str = "user"


class UserUpdateSchema(Schema):
    email: str | None = None
    first_name: str | None = None
    last_name: str | None = None
    role: str | None = None
    password: str | None = None
    is_active: bool | None = None


class TokenSchema(Schema):
    access_token: str
    token_type: str = "Bearer"
    user: UserOutSchema


# --- Book Schemas ---

class BookImageOutSchema(Schema):
    id: int
    image_url: str

    @staticmethod
    def resolve_image_url(obj):
        return obj.image.url if obj.image else ""


class BookCreateSchema(Schema):
    title: str
    author: str
    category: str
    description: str = ""
    year: int
    price: Decimal
    is_read: bool = False


class BookUpdateSchema(Schema):
    title: str | None = None
    author: str | None = None
    category: str | None = None
    description: str | None = None
    year: int | None = None
    price: Decimal | None = None
    is_read: bool | None = None


class BookOutSchema(Schema):
    id: int
    title: str
    author: str
    category: str
    description: str
    image: str | None = None
    images: list[BookImageOutSchema] = []
    year: int
    price: Decimal
    is_read: bool
    created_at: datetime
    owner_id: int | None = None
    owner_username: str | None = None

    @staticmethod
    def resolve_owner_username(obj):
        return obj.owner.username if obj.owner else None

    @staticmethod
    def resolve_images(obj):
        return list(obj.images.all())


class ErrorSchema(Schema):
    detail: str


class PaginatedBooksSchema(Schema):
    items: list[BookOutSchema]
    page: int
    page_size: int
    total: int
    pages: int


class ImportResponseSchema(Schema):
    message: str
    job_id: str
    status: str


class ImportJobStatusSchema(Schema):
    job_id: str
    status: str
    result: dict | None = None


# --- AI Assistant Schemas ---

class AIChatRequestSchema(Schema):
    message: str


class AIChatResponseSchema(Schema):
    answer: str