import os
import re
from django.conf import settings
from books.models import Book

SYSTEM_REFUSAL = "I can only answer questions related to this Book List application."

# Preferred Gemini models list
GEMINI_MODELS = [
    "gemini-flash-latest",
    "gemini-1.5-flash-latest",
    "gemini-2.0-flash-lite",
    "gemini-2.5-flash-lite",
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

    for b in books[:50]:
        owner_info = f" (Added by: {b.owner.username})" if b.owner else " (Imported OpenLibrary Book)"
        status = "Read" if b.is_read else "Unread"
        desc = (b.description[:150] + "...") if b.description and len(b.description) > 150 else (b.description or "No description")
        context_lines.append(
            f"- ID #{b.id}: '{b.title}' by {b.author} | Category: {b.category} | Year: {b.year} | Price: ${b.price} | Status: {status}{owner_info} | Desc: {desc}"
        )

    return "\n".join(context_lines)


def intelligent_local_fallback(message: str) -> str:
    """Intelligent ORM query engine when Gemini API free tier rate limit (429) is active."""
    msg_lower = message.lower().strip()

    # Off-topic check
    off_topic_words = ["messi", "football", "soccer", "capital", "france", "weather", "president", "movie", "song"]
    if any(w in msg_lower for w in off_topic_words) and not any(k in msg_lower for k in ["book", "livre"]):
        return SYSTEM_REFUSAL

    # OpenLibrary Import
    if "import" in msg_lower or "openlibrary" in msg_lower:
        return (
            "**OpenLibrary Import Feature:**\n\n"
            "- Only users with the **Admin** role can trigger OpenLibrary imports.\n"
            "- Searches for real books on OpenLibrary API based on your query.\n"
            "- Tasks are processed asynchronously in the background using **Redis** and **RQ Workers**.\n"
            "- Imported books are assigned the 'Imported' category and set to $19.99."
        )

    # User Roles
    if "role" in msg_lower or "admin" in msg_lower or "author" in msg_lower or "permission" in msg_lower:
        return (
            "**Application User Roles & Permissions:**\n\n"
            "- **Admin**: Full access to dashboard, user management, OpenLibrary import, and creating/deleting all books.\n"
            "- **Author**: Can create books and edit/delete their OWN created books. Cannot modify or delete imported books.\n"
            "- **User**: Read-only access to browse the library collection."
        )

    # Category Specific Search (e.g. "Computer Science", "Design", "Python", "Drama")
    all_books = list(Book.objects.all())
    
    # Check if asking for specific category or author
    for b in all_books:
        if b.category and b.category.lower() in msg_lower:
            matching = [bk for bk in all_books if bk.category and bk.category.lower() == b.category.lower()]
            lines = [f"Here are the books in the **{b.category}** category:\n"]
            for m in matching:
                lines.append(f"- **{m.title}** by {m.author} ({m.year or 'N/A'}) — ${m.price}")
            return "\n".join(lines)

    # Search by Author / Keyword in query
    query_words = [w for w in re.findall(r"\w+", msg_lower) if w not in ["what", "books", "do", "we", "have", "in", "the", "search", "for", "by", "is", "a", "of", "available"]]
    if query_words:
        matches = []
        for word in query_words:
            found = Book.objects.filter(title__icontains=word) | Book.objects.filter(author__icontains=word) | Book.objects.filter(category__icontains=word)
            matches.extend(list(found))
        
        # Deduplicate
        unique_matches = {b.id: b for b in matches}.values()
        if unique_matches:
            lines = ["Here are the matching books found in the database:\n"]
            for m in list(unique_matches)[:10]:
                lines.append(f"- **{m.title}** by {m.author} | Category: {m.category} | Price: ${m.price}")
            return "\n".join(lines)

    # Available / Recommendation / Default Summary
    read_count = sum(1 for b in all_books if b.is_read)
    categories = sorted(list(set(b.category for b in all_books if b.category)))
    sample_titles = ", ".join([f"'{b.title}'" for b in all_books[:5]])
    
    return (
        f"We currently have **{len(all_books)} books** in the library across categories: {', '.join(categories)}.\n\n"
        f"**Sample Books:** {sample_titles}.\n"
        f"*(Read: {read_count} | Unread: {len(all_books) - read_count})*"
    )


def get_assistant_response(message: str) -> str:
    """Send user query to Google Gemini AI Model with intelligent fallback on rate limits."""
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
                    # Log rate limit / availability error and try next model
                    continue

        except Exception as err:
            pass

    # Intelligent ORM engine fallback when Gemini free-tier quota is reached
    return intelligent_local_fallback(msg_clean)
