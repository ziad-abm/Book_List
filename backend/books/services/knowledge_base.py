"""Knowledge Base service for Book List application.

Loads and caches static markdown documentation about application features,
user roles, permissions, architecture, OpenLibrary import, and FAQ.
"""

from pathlib import Path
from typing import Optional

_KB_CACHE: Optional[str] = None
_KB_FILE_PATH = Path(__file__).resolve().parent.parent / "knowledge" / "app_knowledge.md"


def get_knowledge_base() -> str:
    """Retrieve the static application knowledge base as a markdown string.

    Uses an in-memory cache to avoid reading from disk on every request.
    """
    global _KB_CACHE
    if _KB_CACHE is not None:
        return _KB_CACHE

    return reload_knowledge_base()


def reload_knowledge_base() -> str:
    """Reload the knowledge base from disk, update the in-memory cache, and return content."""
    global _KB_CACHE
    try:
        if _KB_FILE_PATH.exists():
            with open(_KB_FILE_PATH, "r", encoding="utf-8") as f:
                _KB_CACHE = f.read().strip()
        else:
            _KB_CACHE = (
                "# Book List Application Knowledge Base\n\n"
                "A full-stack library management application built with Django Ninja and React."
            )
    except Exception as err:
        _KB_CACHE = f"# Book List Application Knowledge Base\n\nError loading KB: {err}"

    return _KB_CACHE
