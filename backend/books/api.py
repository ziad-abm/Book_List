from pathlib import Path
from django.shortcuts import get_object_or_404
from ninja import File, Router, Query
from ninja.files import UploadedFile
from django.db.models import Q
import math
import uuid
import threading
import django_rq
from ninja.errors import HttpError

from .models import Book
from .tasks import import_books_from_api
from .schemas import (
    BookCreateSchema,
    BookOutSchema,
    BookUpdateSchema,
    ErrorSchema,
    PaginatedBooksSchema,
    ImportResponseSchema,
    ImportJobStatusSchema,
)

_fallback_jobs = {}

router = Router(tags=["Books"])


@router.get("/", response=PaginatedBooksSchema)
def list_books(
    request,
    search: str | None = None,
    category: str | None = None,
    year: int | None = None,
    is_read: bool | None = None,
    ordering: str | None = None,
    page: int = 1,
    page_size: int = 8,
):
    books = Book.objects.all()

    if search:
        books = books.filter(
            Q(title__icontains=search)
            | Q(author__icontains=search)
            | Q(description__icontains=search)
        )

    if category:
        books = books.filter(category__iexact=category)

    if year is not None:
        books = books.filter(year=year)

    if is_read is not None:
        books = books.filter(is_read=is_read)

    allowed_fields = {
        "title",
        "-title",
        "author",
        "-author",
        "price",
        "-price",
        "year",
        "-year",
        "created_at",
        "-created_at",
    }

    if ordering in allowed_fields:
        books = books.order_by(ordering)
    else:
        books = books.order_by("-created_at")

    page = max(page, 1)
    page_size = max(1, min(page_size, 100))

    total = books.count()
    pages = math.ceil(total / page_size) if total else 0

    start = (page - 1) * page_size
    end = start + page_size

    return {
        "items": books[start:end],
        "page": page,
        "page_size": page_size,
        "total": total,
        "pages": pages,
    }


# Static import routes defined BEFORE /{book_id}/ to prevent route collisions
@router.post("/import/", response=ImportResponseSchema)
def import_books(request, query: str = Query(...), limit: int = Query(10)):
    try:
        queue = django_rq.get_queue("default")
        job = queue.enqueue(
            import_books_from_api,
            query,
            limit,
        )

        return {
            "message": "Import started",
            "job_id": job.id,
            "status": job.get_status(),
        }
    except Exception:
        job_id = str(uuid.uuid4())
        _fallback_jobs[job_id] = {
            "status": "started",
            "result": None,
        }

        def run_task():
            res = import_books_from_api(query, limit)
            _fallback_jobs[job_id] = {
                "status": "finished",
                "result": res,
            }

        threading.Thread(target=run_task, daemon=True).start()

        return {
            "message": "Import started",
            "job_id": job_id,
            "status": "started",
        }


@router.get("/import/{job_id}/", response=ImportJobStatusSchema)
def get_import_status(request, job_id: str):
    try:
        queue = django_rq.get_queue("default")
        job = queue.fetch_job(job_id)

        if job is not None:
            return {
                "job_id": job.id,
                "status": job.get_status(refresh=True),
                "result": job.result,
            }
    except Exception:
        pass

    if job_id in _fallback_jobs:
        f_job = _fallback_jobs[job_id]
        return {
            "job_id": job_id,
            "status": f_job["status"],
            "result": f_job["result"],
        }

    raise HttpError(404, "Import job not found")


@router.get("/{book_id}/", response=BookOutSchema)
def get_book(request, book_id: int):
    return get_object_or_404(Book, id=book_id)


@router.post("/", response={201: BookOutSchema})
def create_book(request, payload: BookCreateSchema):
    book = Book.objects.create(**payload.model_dump())

    return 201, book


@router.patch("/{book_id}/", response=BookOutSchema)
def update_book(
    request,
    book_id: int,
    payload: BookUpdateSchema,
):
    book = get_object_or_404(Book, id=book_id)

    update_data = payload.model_dump(exclude_unset=True)

    for field, value in update_data.items():
        setattr(book, field, value)

    book.save()

    return book


@router.delete("/{book_id}/", response={204: None})
def delete_book(request, book_id: int):
    book = get_object_or_404(Book, id=book_id)
    book.delete()

    return 204, None


@router.post(
    "/{book_id}/image/",
    response={
        200: BookOutSchema,
        400: ErrorSchema,
        404: ErrorSchema,
    },
)
def upload_book_image(
    request,
    book_id: int,
    image: File[UploadedFile],
):
    try:
        book = Book.objects.get(id=book_id)
    except Book.DoesNotExist:
        return 404, {"detail": "Book not found."}

    allowed_extensions = {".jpg", ".jpeg", ".png", ".webp"}
    extension = Path(image.name).suffix.lower()

    if extension not in allowed_extensions:
        return 400, {
            "detail": "Invalid format. Use JPG, PNG, or WEBP."
        }

    if image.size > 5 * 1024 * 1024:
        return 400, {
            "detail": "Image size must not exceed 5 MB."
        }

    if book.image:
        book.image.delete(save=False)

    book.image.save(image.name, image)

    return 200, book