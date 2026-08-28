"""AI Tools for Book List application.

Provides read-only query tools that interact with the SQLite database via Django ORM.
These tools are exposed to the AI Assistant via function/tool calling.
"""

from typing import Any, Dict, List, Optional
from django.db.models import Q
from books.models import Book

MAX_BOOKS_LIMIT = 15


def _serialize_book(book: Book) -> Dict[str, Any]:
    """Serialize a Django Book ORM instance into a clean JSON-serializable dictionary."""
    desc = book.description or ""
    if len(desc) > 200:
        desc = desc[:200] + "..."

    return {
        "id": book.id,
        "title": book.title,
        "author": book.author,
        "category": book.category or "Uncategorized",
        "year": book.year,
        "price": float(book.price),
        "is_read": book.is_read,
        "description": desc,
        "owner": book.owner.username if book.owner else "Imported (OpenLibrary)",
        "has_images": book.images.exists() if hasattr(book, "images") else bool(book.image),
    }


def search_books(query: str) -> Dict[str, Any]:
    """Search for books matching a keyword in title, author, category, or description.

    Args:
        query: The search term to match against books.

    Returns:
        A dictionary containing the query, total matching count, and a list of matching books.
    """
    if not query or not str(query).strip():
        return {
            "error": "Search query cannot be empty.",
            "count": 0,
            "books": [],
        }

    clean_query = str(query).strip()
    queryset = Book.objects.filter(
        Q(title__icontains=clean_query)
        | Q(author__icontains=clean_query)
        | Q(category__icontains=clean_query)
        | Q(description__icontains=clean_query)
    ).order_by("-id")

    total_count = queryset.count()
    books = [_serialize_book(b) for b in queryset[:MAX_BOOKS_LIMIT]]

    return {
        "query": clean_query,
        "count": total_count,
        "limit_applied": total_count > MAX_BOOKS_LIMIT,
        "books": books,
    }


def get_book(book_id: int) -> Dict[str, Any]:
    """Retrieve detailed information about a specific book by its unique ID.

    Args:
        book_id: The integer ID of the book to retrieve.

    Returns:
        A dictionary containing the book details, or an error message if not found.
    """
    try:
        int_id = int(book_id)
        if int_id <= 0:
            return {"error": f"Invalid book ID: {book_id}. Book ID must be a positive integer."}
    except (ValueError, TypeError):
        return {"error": f"Invalid book ID format: '{book_id}'. Must be an integer."}

    try:
        book = Book.objects.get(id=int_id)
        return {
            "found": True,
            "book": _serialize_book(book),
        }
    except Book.DoesNotExist:
        return {
            "found": False,
            "error": f"Book with ID {book_id} does not exist in the database.",
        }


def get_book_statistics() -> Dict[str, Any]:
    """Retrieve overall statistics about the library catalog from the database.

    Returns:
        A dictionary containing total books count, read books count, unread books count,
        available categories, and author statistics.
    """
    total_books = Book.objects.count()
    read_books = Book.objects.filter(is_read=True).count()
    unread_books = total_books - read_books

    categories = sorted(
        list(
            Book.objects.exclude(category="")
            .exclude(category__isnull=True)
            .values_list("category", flat=True)
            .distinct()
        )
    )

    authors = sorted(
        list(
            Book.objects.exclude(author="")
            .exclude(author__isnull=True)
            .values_list("author", flat=True)
            .distinct()
        )
    )

    return {
        "total_books": total_books,
        "read_books": read_books,
        "unread_books": unread_books,
        "total_categories": len(categories),
        "categories": categories,
        "total_authors": len(authors),
        "authors_sample": authors[:15],
    }


def get_books_by_category(category: str) -> Dict[str, Any]:
    """Retrieve books that belong to a specific category or genre.

    Args:
        category: The category or genre name to filter by (e.g. 'Computer Science', 'Fiction').

    Returns:
        A dictionary containing the category name, total count, and matching books.
    """
    if not category or not str(category).strip():
        return {
            "error": "Category name cannot be empty.",
            "count": 0,
            "books": [],
        }

    clean_category = str(category).strip()
    queryset = Book.objects.filter(category__icontains=clean_category).order_by("-id")
    total_count = queryset.count()
    books = [_serialize_book(b) for b in queryset[:MAX_BOOKS_LIMIT]]

    return {
        "category": clean_category,
        "count": total_count,
        "limit_applied": total_count > MAX_BOOKS_LIMIT,
        "books": books,
    }


def get_books_by_author(author: str) -> Dict[str, Any]:
    """Retrieve books written by a specific author.

    Args:
        author: The author name to search for (e.g. 'Mark Lutz', 'Alex Chen').

    Returns:
        A dictionary containing the author name, total count, and matching books.
    """
    if not author or not str(author).strip():
        return {
            "error": "Author name cannot be empty.",
            "count": 0,
            "books": [],
        }

    clean_author = str(author).strip()
    queryset = Book.objects.filter(author__icontains=clean_author).order_by("-id")
    total_count = queryset.count()
    books = [_serialize_book(b) for b in queryset[:MAX_BOOKS_LIMIT]]

    return {
        "author": clean_author,
        "count": total_count,
        "limit_applied": total_count > MAX_BOOKS_LIMIT,
        "books": books,
    }


def get_read_books() -> Dict[str, Any]:
    """Retrieve books that have been marked as read in the library.

    Returns:
        A dictionary containing the total read books count and the list of read books.
    """
    queryset = Book.objects.filter(is_read=True).order_by("-id")
    total_count = queryset.count()
    books = [_serialize_book(b) for b in queryset[:MAX_BOOKS_LIMIT]]

    return {
        "filter": "read",
        "count": total_count,
        "limit_applied": total_count > MAX_BOOKS_LIMIT,
        "books": books,
    }


def get_unread_books() -> Dict[str, Any]:
    """Retrieve books that have not yet been marked as read in the library.

    Returns:
        A dictionary containing the total unread books count and the list of unread books.
    """
    queryset = Book.objects.filter(is_read=False).order_by("-id")
    total_count = queryset.count()
    books = [_serialize_book(b) for b in queryset[:MAX_BOOKS_LIMIT]]

    return {
        "filter": "unread",
        "count": total_count,
        "limit_applied": total_count > MAX_BOOKS_LIMIT,
        "books": books,
    }


# Export list of all tool functions
ALL_AI_TOOLS = [
    search_books,
    get_book,
    get_book_statistics,
    get_books_by_category,
    get_books_by_author,
    get_read_books,
    get_unread_books,
]

# Function lookup map
TOOL_MAP = {func.__name__: func for func in ALL_AI_TOOLS}

# OpenAPI Tool Definitions (JSON Schema) for function calling across AI providers
OPENROUTER_TOOL_DEFINITIONS = [
    {
        "type": "function",
        "function": {
            "name": "search_books",
            "description": "Search for books in the library database by matching a keyword in title, author, category, or description.",
            "parameters": {
                "type": "object",
                "properties": {
                    "query": {
                        "type": "string",
                        "description": "Keyword or search phrase to match against books."
                    }
                },
                "required": ["query"]
            }
        }
    },
    {
        "type": "function",
        "function": {
            "name": "get_book",
            "description": "Retrieve detailed information about a specific book using its numeric book ID.",
            "parameters": {
                "type": "object",
                "properties": {
                    "book_id": {
                        "type": "integer",
                        "description": "The unique integer ID of the book."
                    }
                },
                "required": ["book_id"]
            }
        }
    },
    {
        "type": "function",
        "function": {
            "name": "get_book_statistics",
            "description": "Retrieve overall library catalog statistics including total book count, read/unread counts, available categories, and authors list.",
            "parameters": {
                "type": "object",
                "properties": {}
            }
        }
    },
    {
        "type": "function",
        "function": {
            "name": "get_books_by_category",
            "description": "Retrieve books that belong to a specific category or genre (e.g. 'Computer Science', 'Drama', 'Fiction').",
            "parameters": {
                "type": "object",
                "properties": {
                    "category": {
                        "type": "string",
                        "description": "Category or genre name."
                    }
                },
                "required": ["category"]
            }
        }
    },
    {
        "type": "function",
        "function": {
            "name": "get_books_by_author",
            "description": "Retrieve books written by a specific author name (e.g. 'Mark Lutz', 'Alex Chen').",
            "parameters": {
                "type": "object",
                "properties": {
                    "author": {
                        "type": "string",
                        "description": "Author name or part of author name."
                    }
                },
                "required": ["author"]
            }
        }
    },
    {
        "type": "function",
        "function": {
            "name": "get_read_books",
            "description": "Retrieve books from the library that are currently marked as read (is_read=True).",
            "parameters": {
                "type": "object",
                "properties": {}
            }
        }
    },
    {
        "type": "function",
        "function": {
            "name": "get_unread_books",
            "description": "Retrieve books from the library that are currently unread (is_read=False).",
            "parameters": {
                "type": "object",
                "properties": {}
            }
        }
    }
]
