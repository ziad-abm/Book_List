import os
from django.conf import settings
from books.models import Book

SYSTEM_REFUSAL = "I can only answer questions related to this Book List application."

# Working Gemini models ordered by preference
GEMINI_MODELS = [
    "gemini-flash-latest",
    "gemini-2.0-flash-lite",
    "gemini-pro-latest",
]

def build_database_context() -> str:
    """Retrieve current book inventory and app stats from Django ORM."""
    books = list(Book.objects.all().order_by("-created_at"))
    
    total_books = len(books)
    read_count = sum(1 for b in books if b.is_read)
    unread_count = total_books - read_count
    categories = sorted(list(set(b.category for b in books if b.category)))
    authors = sorted(list(set(b.author for b in books if b.author)))
    
    context_lines = [
        f"APP STATS: Total Books={total_books}, Read={read_count}, Unread={unread_count}",
        f"CATEGORIES: {', '.join(categories) if categories else 'None'}",
        f"AUTHORS: {', '.join(authors) if authors else 'None'}",
        "",
        "FEATURES:",
        "- OpenLibrary Import: Asynchronous background import of real books using OpenLibrary API, queued with Redis & RQ Workers.",
        "- User Roles & RBAC:",
        "  * Admin: Full control, user management, system dashboard, OpenLibrary import, book CRUD.",
        "  * Author: Create & edit owned books, upload & manage gallery photos. Cannot modify/delete imported books.",
        "  * User: Read-only library collection view & details consultation.",
        "- Multi-Image Gallery: Books can have multiple gallery photos with interactive carousel.",
        "",
        "BOOK INVENTORY IN DATABASE:"
    ]

    for b in books[:50]:  # Payload size limit
        owner_info = f" (Added by: {b.owner.username})" if b.owner else " (Imported OpenLibrary Book)"
        status = "Read" if b.is_read else "Unread"
        desc = (b.description[:150] + "...") if b.description and len(b.description) > 150 else (b.description or "No description")
        context_lines.append(
            f"- ID #{b.id}: '{b.title}' by {b.author} | Category: {b.category} | Year: {b.year} | Price: ${b.price} | Status: {status}{owner_info} | Desc: {desc}"
        )

    return "\n".join(context_lines)


def get_assistant_response(message: str) -> str:
    """Send user query to Google Gemini AI Model and return response."""
    if not message or not message.strip():
        return "Please ask a question related to the Book List application."

    msg_clean = message.strip()
    db_context = build_database_context()

    api_key = (
        os.getenv("GEMINI_API_KEY")
        or getattr(settings, "GEMINI_API_KEY", None)
    )




    prompt = f"""You are the official AI Assistant for the Book List Library Application.
Your ONLY purpose is to answer questions strictly related to this application, its book inventory, user roles, features, and OpenLibrary imports.

STRICT INSTRUCTION & BOUNDARIES:
1. You must ONLY answer questions about the books in the database, authors, categories, prices, publication years, descriptions, import features, authentication, user roles, and application features.
2. If the user asks ANY question unrelated to this Book List application (such as general knowledge, sports, celebrities like Messi, capital cities, writing arbitrary code in Python/Java, weather, movies, etc.), you MUST reply with EXACTLY this string and NOTHING ELSE:
{SYSTEM_REFUSAL}

CURRENT DATABASE & APPLICATION CONTEXT:
---
{db_context}
---

USER QUESTION:
{msg_clean}
"""

    if api_key:
        try:
            from google import genai
            client = genai.Client(api_key=api_key)
            
            for model in GEMINI_MODELS:
                try:
                    response = client.models.generate_content(
                        model=model,
                        contents=prompt,
                    )
                    if response and response.text:
                        text = response.text.strip()
                        if text:
                            return text
                except Exception as model_err:
                    print(f"Gemini Model '{model}' failed: {model_err}")
                    continue

        except Exception as err:
            print(f"Gemini API Client Exception: {err}")

    # Safety fallback if API key is not configured or all requests fail
    return f"We currently have {Book.objects.count()} books in our database. You can search, filter, or import new books using the top controls!"
