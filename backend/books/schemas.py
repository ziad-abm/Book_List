from datetime import datetime
from decimal import Decimal

from ninja import Schema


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
    year: int
    price: Decimal
    is_read: bool
    created_at: datetime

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