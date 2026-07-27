import requests
from django.core.files.base import ContentFile
from books.models import Book


def import_books_from_api(query: str, limit: int = 10) -> dict:
    url = "https://openlibrary.org/search.json"

    try:
        response = requests.get(
            url,
            params={
                "q": query,
                "limit": limit,
            },
            timeout=15,
        )
        response.raise_for_status()

        data = response.json()
        imported = 0
        skipped = 0

        for item in data.get("docs", []):
            title = item.get("title")
            authors = item.get("author_name", [])
            year = item.get("first_publish_year")
            cover_i = item.get("cover_i")
            isbn = item.get("isbn")

            if not title:
                skipped += 1
                continue

            author = ", ".join(authors[:3]) if authors else "Unknown"
            category = "Imported"

            # Check if book already exists
            book, created = Book.objects.get_or_create(
                title=title,
                author=author,
                defaults={
                    "category": category,
                    "description": f"Imported from OpenLibrary for search query '{query}'.",
                    "year": year if isinstance(year, int) and year > 0 else 2024,
                    "price": 19.99,
                    "is_read": False,
                },
            )

            if created:
                imported += 1

                # Fetch and attach cover image from OpenLibrary if available
                cover_url = None
                if cover_i:
                    cover_url = f"https://covers.openlibrary.org/b/id/{cover_i}-L.jpg"
                elif isbn and len(isbn) > 0:
                    cover_url = f"https://covers.openlibrary.org/b/isbn/{isbn[0]}-L.jpg"

                if cover_url:
                    try:
                        img_res = requests.get(cover_url, timeout=6)
                        # OpenLibrary returns 1x1 43-byte image if cover is missing
                        if img_res.status_code == 200 and len(img_res.content) > 1000:
                            clean_filename = f"openlibrary_{book.id}_{cover_i or 'cover'}.jpg"
                            book.image.save(clean_filename, ContentFile(img_res.content), save=True)
                    except Exception as img_err:
                        print(f"Error fetching cover for {title}: {img_err}")
            else:
                skipped += 1

        return {
            "query": query,
            "imported": imported,
            "skipped": skipped,
        }
    except Exception as e:
        return {
            "query": query,
            "error": str(e),
            "imported": 0,
            "skipped": 0,
        }
