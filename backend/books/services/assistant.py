import os
import re
from django.conf import settings
from books.models import Book, UserProfile

SYSTEM_REFUSAL = "I can only answer questions related to this Book List application."

# Keywords related to the app domain
ALLOWED_KEYWORDS = [
    "book", "livre", "author", "auteur", "category", "catégorie", "price", "prix",
    "year", "année", "description", "read", "unread", "lu", "import", "openlibrary",
    "redis", "worker", "rq", "role", "rôle", "admin", "user", "utilisateur",
    "login", "connexion", "register", "inscription", "jwt", "auth", "library",
    "bibliothèque", "collection", "dashboard", "list", "liste", "search", "recherche",
    "gallery", "photo", "image", "cover", "couverture", "available", "disponible",
    "recommend", "recommander", "how", "comment", "what", "que", "qui", "show", "montrer"
]

# Off-topic patterns to explicitly reject
OFF_TOPIC_PATTERNS = [
    r"\bmessi\b", r"\bcapital\b", r"\bfrance\b", r"\bpython\b", r"\bjava\b",
    r"\bfootball\b", r"\bsoccer\b", r"\bpresident\b", r"\bweather\b", r"\bmovie\b",
    r"\bactor\b", r"\bsong\b", r"\bmusic\b", r"\bprogram\b", r"\bcode\b"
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

    for b in books[:30]:  # Limit context payload size
        owner_info = f" (Added by: {b.owner.username})" if b.owner else " (Imported OpenLibrary Book)"
        status = "Read" if b.is_read else "Unread"
        desc = (b.description[:120] + "...") if b.description and len(b.description) > 120 else (b.description or "No description")
        context_lines.append(
            f"- ID #{b.id}: '{b.title}' by {b.author} | Category: {b.category} | Year: {b.year} | Price: ${b.price} | Status: {status}{owner_info} | Desc: {desc}"
        )

    return "\n".join(context_lines)


def is_off_topic_query(message: str) -> bool:
    """Pre-check if the query is explicitly off-topic."""
    msg_lower = message.lower().strip()
    
    # Check off-topic keywords
    for pattern in OFF_TOPIC_PATTERNS:
        if re.search(pattern, msg_lower):
            # Check if it's NOT asking about a book in our DB with that title/author
            if "book" not in msg_lower and "livre" not in msg_lower:
                return True

    return False


def get_assistant_response(message: str) -> str:
    """Process user message and generate Gemini API response."""
    if not message or not message.strip():
        return "Please ask a question related to the Book List application."

    msg_clean = message.strip()

    # Early refusal check for obvious off-topic prompts
    if is_off_topic_query(msg_clean):
        return SYSTEM_REFUSAL

    db_context = build_database_context()

    api_key = os.getenv("GEMINI_API_KEY") or getattr(settings, "GEMINI_API_KEY", None)

    prompt = f"""You are the official AI Assistant for the Book List Library Application.
Your ONLY purpose is to answer questions strictly related to this application, its book inventory, user roles, features, and OpenLibrary imports.

RULES:
1. You must ONLY answer questions about the books in the database, authors, categories, prices, descriptions, import features, authentication, user roles, and application features.
2. If the user asks ANY question unrelated to this Book List application (such as general knowledge, celebrities like Messi, capitals, writing Java/Python code, sports, geography, history, etc.), you MUST reply with EXACTLY this string and NOTHING ELSE:
{SYSTEM_REFUSAL}

DATABASE & APPLICATION CONTEXT:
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
            response = client.models.generate_content(
                model='gemini-2.5-flash',
                contents=prompt,
            )
            text = response.text.strip() if response and response.text else ""
            if text:
                return text
        except Exception as e:
            print(f"Gemini API Exception: {e}")

    # Fallback intelligent responder enforcing rules if API key is not set or call failed
    msg_lower = msg_clean.lower()
    
    # Check if query is about books available
    if any(k in msg_lower for k in ["available", "available books", "what books", "quels livres"]):
        books = Book.objects.all()[:5]
        titles = ", ".join([f"'{b.title}'" for b in books])
        return f"Currently, there are {Book.objects.count()} books available in the library, including: {titles}."

    # Search book by title
    if "search" in msg_lower or "chercher" in msg_lower or "find" in msg_lower:
        words = [w for w in msg_lower.split() if w not in ["search", "a", "book", "by", "title", "find", "for"]]
        query = " ".join(words).strip()
        if query:
            matches = Book.objects.filter(title__icontains=query)
            if matches.exists():
                b = matches.first()
                return f"I found '{b.title}' by {b.author} in category '{b.category}' (${b.price})."
            return f"No book matching '{query}' was found in the database."
        return "You can search for any book by typing its title or author in the search bar!"

    # Recommend programming book
    if "recommend" in msg_lower or "programming" in msg_lower or "code" in msg_lower or "recommander" in msg_lower:
        prog_books = Book.objects.filter(category__icontains="Program") | Book.objects.filter(title__icontains="Python") | Book.objects.filter(title__icontains="Code")
        if prog_books.exists():
            b = prog_books.first()
            return f"I recommend '{b.title}' by {b.author} in the '{b.category}' category (${b.price})."
        return "I recommend checking out our technology and programming books available in the collection."

    # OpenLibrary import
    if "import" in msg_lower or "openlibrary" in msg_lower:
        return "The OpenLibrary import feature allows Admins to search for books online. The task is queued in Redis and processed asynchronously by the Django RQ Worker in the background."

    # Default off-topic refusal for unrelated queries
    if not any(k in msg_lower for k in ALLOWED_KEYWORDS):
        return SYSTEM_REFUSAL

    return f"We have {Book.objects.count()} books across various categories in our library. You can browse, filter, or import new books using the top bar!"
