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

from .models import Book, BookImage, UserProfile
from .auth import (
    JWTAuth,
    OptionalJWTAuth,
    get_optional_user,
    require_role,
    can_modify_book,
    get_user_role,
)
from .tasks import import_books_from_api
from .services.assistant import get_assistant_response
from .schemas import (
    BookCreateSchema,
    BookOutSchema,
    BookUpdateSchema,
    ErrorSchema,
    PaginatedBooksSchema,
    ImportResponseSchema,
    ImportJobStatusSchema,
    AIChatRequestSchema,
    AIChatResponseSchema,
)

_fallback_jobs = {}

router = Router(tags=["Books"])


@router.get("/", response=PaginatedBooksSchema, auth=OptionalJWTAuth())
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
    books = Book.objects.select_related("owner").prefetch_related("images").all()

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
@router.post("/import/", auth=JWTAuth(), response={200: ImportResponseSchema, 403: ErrorSchema})
def import_books(request, query: str = Query(...), limit: int = Query(10)):
    user = request.auth
    require_role(user, [UserProfile.ROLE_ADMIN])

    try:
        queue = django_rq.get_queue("default")
        job = queue.enqueue(
            import_books_from_api,
            query,
            limit,
        )

        return 200, {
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

        return 200, {
            "message": "Import started",
            "job_id": job_id,
            "status": "started",
        }


@router.get("/import/{job_id}/", auth=JWTAuth(), response=ImportJobStatusSchema)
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


@router.get("/{book_id}/", auth=JWTAuth(), response=BookOutSchema)
def get_book(request, book_id: int):
    return get_object_or_404(Book.objects.select_related("owner").prefetch_related("images"), id=book_id)


@router.post("/", auth=JWTAuth(), response={201: BookOutSchema, 403: ErrorSchema})
def create_book(request, payload: BookCreateSchema):
    user = request.auth
    require_role(user, [UserProfile.ROLE_ADMIN, UserProfile.ROLE_AUTHOR])

    book_data = payload.model_dump()
    book = Book.objects.create(**book_data, owner=user)

    return 201, book


@router.patch("/{book_id}/", auth=JWTAuth(), response={200: BookOutSchema, 403: ErrorSchema, 404: ErrorSchema})
def update_book(
    request,
    book_id: int,
    payload: BookUpdateSchema,
):
    user = request.auth
    require_role(user, [UserProfile.ROLE_ADMIN, UserProfile.ROLE_AUTHOR])

    book = get_object_or_404(Book, id=book_id)

    if not can_modify_book(user, book):
        raise HttpError(403, "Authors can only modify books they own.")

    update_data = payload.model_dump(exclude_unset=True)

    for field, value in update_data.items():
        setattr(book, field, value)

    book.save()

    return 200, book


@router.delete("/{book_id}/", auth=JWTAuth(), response={204: None, 403: ErrorSchema, 404: ErrorSchema})
def delete_book(request, book_id: int):
    user = request.auth
    require_role(user, [UserProfile.ROLE_ADMIN, UserProfile.ROLE_AUTHOR])

    book = get_object_or_404(Book, id=book_id)

    if not can_modify_book(user, book):
        raise HttpError(403, "Authors can only delete books they own.")

    book.delete()

    return 204, None


@router.post(
    "/{book_id}/image/",
    auth=JWTAuth(),
    operation_id="upload_book_image_single",
    response={
        200: BookOutSchema,
        400: ErrorSchema,
        403: ErrorSchema,
        404: ErrorSchema,
    },
)
@router.post(
    "/{book_id}/images/",
    auth=JWTAuth(),
    operation_id="upload_book_image_plural",
    response={
        200: BookOutSchema,
        400: ErrorSchema,
        403: ErrorSchema,
        404: ErrorSchema,
    },
)
def upload_book_image(
    request,
    book_id: int,
    image: File[UploadedFile],
):
    user = request.auth
    require_role(user, [UserProfile.ROLE_ADMIN, UserProfile.ROLE_AUTHOR])

    try:
        book = Book.objects.get(id=book_id)
    except Book.DoesNotExist:
        return 404, {"detail": "Book not found."}

    if not can_modify_book(user, book):
        return 403, {"detail": "Authors can only modify books they own."}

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

    book_img = BookImage.objects.create(book=book, image=image)

    if not book.image:
        book.image = book_img.image
        book.save()

    return 200, book


@router.delete(
    "/{book_id}/images/{image_id}/",
    auth=JWTAuth(),
    response={
        200: BookOutSchema,
        403: ErrorSchema,
        404: ErrorSchema,
    },
)
def delete_book_image(request, book_id: int, image_id: int):
    user = request.auth
    require_role(user, [UserProfile.ROLE_ADMIN, UserProfile.ROLE_AUTHOR])

    book = get_object_or_404(Book, id=book_id)

    if not can_modify_book(user, book):
        return 403, {"detail": "Authors can only modify books they own."}

    book_img = get_object_or_404(BookImage, id=image_id, book=book)
    
    if book.image and book.image == book_img.image:
        book_img.image.delete(save=False)
        book_img.delete()
        next_img = book.images.first()
        book.image = next_img.image if next_img else None
        book.save()
    else:
        book_img.image.delete(save=False)
        book_img.delete()

    return 200, book


@router.post(
    "/ai/chat/",
    auth=JWTAuth(),
    operation_id="ai_chat_slash",
    response={200: AIChatResponseSchema, 400: ErrorSchema, 401: ErrorSchema},
)
@router.post(
    "/ai/chat",
    auth=JWTAuth(),
    operation_id="ai_chat",
    response={200: AIChatResponseSchema, 400: ErrorSchema, 401: ErrorSchema},
)
def ai_chat(request, payload: AIChatRequestSchema):
    user = request.auth
    if not user or not user.is_authenticated:
        return 401, {"detail": "Authentication required to use AI Assistant."}

    message = payload.message
    if not message or not message.strip():
        return 400, {"detail": "Message is required."}

    answer = get_assistant_response(message)
    return 200, {"answer": answer}