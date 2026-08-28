"""AI Assistant service for Book List application.

Coordinates conversational interactions using:
1. Static Knowledge Base (app_knowledge.md) for application features, roles, and architecture.
2. Dynamic read-only AI Tools (ai_tools.py) via Function/Tool Calling for live database queries.
3. Multi-model resilience across OpenRouter and Google Gemini APIs with an intelligent local ORM fallback.
"""

import os
import re
import json
import urllib.request
from typing import Any, Dict, List, Optional
from django.conf import settings

from books.services.ai_tools import (
    ALL_AI_TOOLS,
    TOOL_MAP,
    OPENROUTER_TOOL_DEFINITIONS,
    get_book,
    get_book_statistics,
    get_books_by_category,
    get_books_by_author,
    get_read_books,
    get_unread_books,
    search_books,
)
from books.services.knowledge_base import get_knowledge_base

SYSTEM_REFUSAL = "I can only answer questions related to this Book List application."

# Preferred Google Gemini models
GEMINI_MODELS = [
    "gemini-flash-latest",
    "gemini-1.5-flash-latest",
    "gemini-pro-latest",
]

# Preferred OpenRouter models
OPENROUTER_MODELS = [
    "openrouter/auto",
    "meta-llama/llama-3.3-70b-instruct:free",
    "deepseek/deepseek-r1:free",
    "google/gemini-2.0-flash-lite-001",
]


def build_system_instruction() -> str:
    """Build system instructions incorporating the static Knowledge Base and tool usage guidelines."""
    kb_content = get_knowledge_base()
    return f"""You are the official AI Assistant for the Book List Library Application.

STRICT DOMAIN BOUNDARIES:
1. You must ONLY answer questions directly related to this Book List application, its features, user roles, book inventory, authors, categories, prices, read status, and OpenLibrary imports.
2. If the user asks ANY question unrelated to this Book List application (such as general knowledge, sports, celebrities like Messi, capital cities, writing code in unrelated frameworks, weather, politics, recipes, etc.), you MUST reply with EXACTLY this string and NOTHING ELSE:
{SYSTEM_REFUSAL}

KNOWLEDGE SOURCES & RULES:
- STATIC KNOWLEDGE BASE: Use the documentation below to answer general questions about application architecture, features, user roles (Admin, Author, User), permissions, OpenLibrary imports, Redis/RQ background workers, and multi-image galleries.
- DYNAMIC DATABASE TOOLS: You have access to specialized read-only tools (search_books, get_book, get_book_statistics, get_books_by_category, get_books_by_author, get_read_books, get_unread_books). When the user asks about live database data (e.g., book counts, searching for books, specific book details, categories, authors, or read status), ALWAYS invoke the appropriate tool.
- NEVER invent book titles, authors, prices, or database statistics.
- If a tool returns no matching books or an error, clearly explain to the user that no matching records were found in the database.
- You have READ-ONLY access. You cannot create, edit, or delete books.

==================================================
APPLICATION STATIC KNOWLEDGE BASE:
==================================================
{kb_content}
==================================================
"""


def intelligent_local_fallback(message: str) -> str:
    """Intelligent fallback engine that reuses ai_tools functions when external AI APIs are unavailable.

    Args:
        message: The user's input question.

    Returns:
        A Markdown-formatted response derived from static KB or live ORM tools.
    """
    msg_lower = message.lower().strip()

    # 1. Off-topic check & exact refusal
    off_topic_words = [
        "messi", "ronaldo", "football", "soccer", "nba", "basketball", "tennis",
        "capital", "france", "weather", "president", "movie", "song", "recipe",
        "joke", "crypto", "bitcoin", "stock"
    ]
    if any(w in msg_lower for w in off_topic_words) and not any(k in msg_lower for k in ["book", "livre"]):
        return SYSTEM_REFUSAL

    # 2. Static Knowledge Base queries (Imports, Roles, Gallery)
    if "import" in msg_lower or "openlibrary" in msg_lower:
        return (
            "### ⚡ OpenLibrary Import Feature\n\n"
            "- **Permission:** Only users with the **Admin** role can trigger OpenLibrary imports.\n"
            "- **Mechanism:** Searches OpenLibrary API for real books based on your search query.\n"
            "- **Asynchronous Queue:** Jobs are queued in **Redis** and processed by **Django RQ workers** in the background.\n"
            "- **Cataloging:** Imported books are assigned to the **'Imported'** category with a default price of **$19.99** and `owner=None`."
        )

    if any(w in msg_lower for w in ["role", "admin", "author", "permission", "rbac"]):
        return (
            "### 👥 User Roles & Permissions (RBAC)\n\n"
            "- **👑 Admin:** Full control over books (create, edit, delete all books), user management, dashboard analytics, and OpenLibrary imports.\n"
            "- **✍️ Author:** Can create books and edit/delete ONLY their own created books. Can upload gallery photos for owned books. Cannot edit imported books.\n"
            "- **👤 User:** Read-only access to browse the collection and view book details.\n"
            "- **🌐 Visitor:** Public catalog view (must log in to view book details or chat with the AI Assistant)."
        )

    if any(w in msg_lower for w in ["gallery", "photo", "image", "carousel"]):
        return (
            "### 🖼️ Multi-Image Book Gallery\n\n"
            "- Books have a main cover and can have multiple additional gallery photos.\n"
            "- Authors (for their own books) and Admins can upload photos with an explicit **Save Photo** confirmation.\n"
            "- The book details modal features an interactive carousel with thumbnail navigation and image counters.\n"
            "- Book cards with 2+ images display left/right navigation arrows to browse covers directly on the grid."
        )

    # 3. Dynamic Tool Invocations via ai_tools
    # Check for single book ID lookup (e.g. "book 12", "book #4")
    book_id_match = re.search(r"\bbook\s*(?:id|#)?\s*(\d+)\b", msg_lower)
    if book_id_match:
        b_id = int(book_id_match.group(1))
        res = get_book(b_id)
        if res.get("found"):
            bk = res["book"]
            return (
                f"### 📖 Book #{bk['id']}: **{bk['title']}**\n\n"
                f"- **Author:** {bk['author']}\n"
                f"- **Category:** {bk['category']}\n"
                f"- **Year:** {bk['year']}\n"
                f"- **Price:** ${bk['price']:.2f}\n"
                f"- **Status:** {'Read' if bk['is_read'] else 'Unread'}\n"
                f"- **Owner:** {bk['owner']}\n"
                f"- **Description:** {bk['description'] or 'No description available.'}"
            )
        return res.get("error", f"Book #{b_id} was not found.")

    # Check for read / unread queries
    if "unread" in msg_lower:
        unread_data = get_unread_books()
        lines = [f"We currently have **{unread_data['count']} unread books** in the library:\n"]
        for b in unread_data["books"][:8]:
            lines.append(f"- **{b['title']}** by {b['author']} ({b['category']}) — ${b['price']:.2f}")
        return "\n".join(lines)

    if "read books" in msg_lower or "marked as read" in msg_lower:
        read_data = get_read_books()
        lines = [f"We currently have **{read_data['count']} read books** in the library:\n"]
        for b in read_data["books"][:8]:
            lines.append(f"- **{b['title']}** by {b['author']} ({b['category']}) — ${b['price']:.2f}")
        return "\n".join(lines)

    # Check for category-specific search
    stats = get_book_statistics()
    for cat in stats.get("categories", []):
        if cat and cat.lower() in msg_lower:
            cat_data = get_books_by_category(cat)
            if cat_data["count"] > 0:
                lines = [f"Here are the books in the **{cat}** category ({cat_data['count']} found):\n"]
                for b in cat_data["books"]:
                    lines.append(f"- **{b['title']}** by {b['author']} ({b['year'] or 'N/A'}) — ${b['price']:.2f}")
                return "\n".join(lines)

    # Check for author query (e.g. "by Mark Lutz", "written by...")
    author_match = re.search(r"(?:by|author|written by)\s+([A-Za-z\s]+)", message, re.IGNORECASE)
    if author_match:
        author_query = author_match.group(1).strip()
        if len(author_query) > 2 and author_query.lower() not in ["the", "this", "our"]:
            author_data = get_books_by_author(author_query)
            if author_data["count"] > 0:
                lines = [f"Books by **{author_query}** ({author_data['count']} found):\n"]
                for b in author_data["books"]:
                    lines.append(f"- **{b['title']}** ({b['year'] or 'N/A'}) | Category: {b['category']} | ${b['price']:.2f}")
                return "\n".join(lines)

    # Keyword search across database
    search_keywords = [
        w for w in re.findall(r"\w+", msg_lower)
        if len(w) > 2 and w not in [
            "what", "books", "have", "show", "tell", "about", "list", "find",
            "search", "available", "there", "with", "from", "many", "give"
        ]
    ]

    if search_keywords:
        search_term = " ".join(search_keywords)
        search_res = search_books(search_term)
        if search_res["count"] > 0:
            lines = [f"Found **{search_res['count']} matching books** for '{search_term}':\n"]
            for b in search_res["books"][:8]:
                lines.append(f"- **{b['title']}** by {b['author']} | {b['category']} | ${b['price']:.2f}")
            return "\n".join(lines)

    # Overall Catalog Statistics summary fallback
    cats_str = ", ".join(stats.get("categories", [])) or "None"
    return (
        f"We currently have **{stats['total_books']} books** in the library:\n\n"
        f"- **Read:** {stats['read_books']} | **Unread:** {stats['unread_books']}\n"
        f"- **Categories:** {cats_str}\n"
        f"- **Total Authors:** {stats['total_authors']}\n\n"
        f"You can ask me to search books, filter by category/author, or explain application features!"
    )


def _execute_openrouter_chat(openrouter_key: str, user_message: str, system_instruction: str) -> Optional[str]:
    """Execute OpenRouter chat with full tool-calling support."""
    messages = [
        {"role": "system", "content": system_instruction},
        {"role": "user", "content": user_message},
    ]

    for model in OPENROUTER_MODELS:
        try:
            req_data = json.dumps({
                "model": model,
                "messages": messages,
                "tools": OPENROUTER_TOOL_DEFINITIONS,
                "tool_choice": "auto",
            }).encode("utf-8")

            req = urllib.request.Request(
                "https://openrouter.ai/api/v1/chat/completions",
                data=req_data,
                headers={
                    "Authorization": f"Bearer {openrouter_key}",
                    "Content-Type": "application/json",
                    "HTTP-Referer": "http://localhost:5173",
                    "X-Title": "Book List App",
                },
            )

            with urllib.request.urlopen(req, timeout=15) as resp:
                res_data = json.loads(resp.read().decode("utf-8"))
                if not res_data.get("choices") or len(res_data["choices"]) == 0:
                    continue

                msg = res_data["choices"][0]["message"]

                # Case A: Model called one or more tools
                if msg.get("tool_calls"):
                    messages.append(msg)
                    for tc in msg["tool_calls"]:
                        fn_name = tc["function"]["name"]
                        fn_args = json.loads(tc["function"]["arguments"]) if tc["function"].get("arguments") else {}

                        if fn_name in TOOL_MAP:
                            tool_result = TOOL_MAP[fn_name](**fn_args)
                        else:
                            tool_result = {"error": f"Tool '{fn_name}' not found."}

                        messages.append({
                            "role": "tool",
                            "tool_call_id": tc["id"],
                            "name": fn_name,
                            "content": json.dumps(tool_result),
                        })

                    # Second turn to generate final answer with tool outputs
                    req2_data = json.dumps({
                        "model": model,
                        "messages": messages,
                    }).encode("utf-8")

                    req2 = urllib.request.Request(
                        "https://openrouter.ai/api/v1/chat/completions",
                        data=req2_data,
                        headers={
                            "Authorization": f"Bearer {openrouter_key}",
                            "Content-Type": "application/json",
                            "HTTP-Referer": "http://localhost:5173",
                            "X-Title": "Book List App",
                        },
                    )

                    with urllib.request.urlopen(req2, timeout=15) as resp2:
                        res2_data = json.loads(resp2.read().decode("utf-8"))
                        if res2_data.get("choices") and len(res2_data["choices"]) > 0:
                            final_text = res2_data["choices"][0]["message"].get("content")
                            if final_text and final_text.strip():
                                return final_text.strip()

                # Case B: Model answered directly using Knowledge Base
                direct_content = msg.get("content")
                if direct_content and direct_content.strip():
                    return direct_content.strip()

        except Exception as or_err:
            continue

    return None


def _execute_gemini_chat(gemini_key: str, user_message: str, system_instruction: str) -> Optional[str]:
    """Execute Google Gemini chat using the google-genai SDK with tool calling."""
    try:
        from google import genai
        from google.genai import types

        client = genai.Client(api_key=gemini_key)
        config = types.GenerateContentConfig(
            tools=ALL_AI_TOOLS,
            system_instruction=system_instruction,
        )

        for model in GEMINI_MODELS:
            try:
                response = client.models.generate_content(
                    model=model,
                    contents=user_message,
                    config=config,
                )
                if response and response.text:
                    text = response.text.strip()
                    if text:
                        return text
            except Exception:
                continue
    except Exception:
        pass

    return None


def get_assistant_response(message: str) -> str:
    """Main entry point for processing AI Assistant queries.

    Uses static Knowledge Base and dynamic AI Tools with fallback to local ORM engine.

    Args:
        message: The user's input string.

    Returns:
        A Markdown-formatted assistant response.
    """
    if not message or not message.strip():
        return "Please ask a question related to the Book List application."

    msg_clean = message.strip()
    system_instruction = build_system_instruction()

    # 1. Try OpenRouter API with Tool Calling if configured
    openrouter_key = os.getenv("OPENROUTER_API_KEY") or getattr(settings, "OPENROUTER_API_KEY", None)
    if openrouter_key:
        openrouter_response = _execute_openrouter_chat(openrouter_key, msg_clean, system_instruction)
        if openrouter_response:
            return openrouter_response

    # 2. Try Google Gemini API with Tool Calling if configured
    gemini_key = os.getenv("GEMINI_API_KEY") or getattr(settings, "GEMINI_API_KEY", None)
    if gemini_key:
        gemini_response = _execute_gemini_chat(gemini_key, msg_clean, system_instruction)
        if gemini_response:
            return gemini_response

    # 3. Fallback to local intelligent ORM engine
    return intelligent_local_fallback(msg_clean)
