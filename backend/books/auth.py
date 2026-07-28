import jwt
from datetime import datetime, timedelta, timezone
from django.conf import settings
from django.contrib.auth.models import User
from ninja.security import HttpBearer
from ninja.errors import HttpError
from .models import UserProfile

JWT_SECRET = getattr(settings, "SECRET_KEY", "django-insecure-development-secret-key")
JWT_ALGORITHM = "HS256"
JWT_EXPIRATION_DAYS = 7


def generate_token(user: User) -> str:
    role = get_user_role(user)
    payload = {
        "user_id": user.id,
        "username": user.username,
        "email": user.email,
        "role": role,
        "exp": datetime.now(timezone.utc) + timedelta(days=JWT_EXPIRATION_DAYS),
        "iat": datetime.now(timezone.utc),
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)


def decode_token(token: str) -> dict:
    try:
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        return payload
    except jwt.ExpiredSignatureError:
        raise HttpError(401, "Token has expired")
    except jwt.InvalidTokenError:
        raise HttpError(401, "Invalid token")


def get_user_role(user: User) -> str:
    if not user or not user.is_authenticated:
        return UserProfile.ROLE_USER
    if user.is_superuser:
        return UserProfile.ROLE_ADMIN
    try:
        profile = UserProfile.objects.get(user=user)
        return profile.role
    except UserProfile.DoesNotExist:
        profile, _ = UserProfile.objects.get_or_create(user=user, defaults={"role": UserProfile.ROLE_USER})
        return profile.role


class JWTAuth(HttpBearer):
    def authenticate(self, request, token: str):
        try:
            payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
            user_id = payload.get("user_id")
            user = User.objects.select_related("profile").get(id=user_id, is_active=True)
            user.role = get_user_role(user)
            return user
        except (jwt.InvalidTokenError, User.DoesNotExist):
            return None


class OptionalJWTAuth(HttpBearer):
    def __call__(self, request):
        headers = request.headers
        auth_header = headers.get("Authorization") or headers.get("HTTP_AUTHORIZATION")
        if not auth_header:
            return True
        return super().__call__(request)

    def authenticate(self, request, token: str):
        try:
            payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
            user_id = payload.get("user_id")
            user = User.objects.select_related("profile").get(id=user_id, is_active=True)
            user.role = get_user_role(user)
            return user
        except (jwt.InvalidTokenError, User.DoesNotExist):
            return True


def get_optional_user(request):
    auth_header = request.headers.get("Authorization") or request.headers.get("HTTP_AUTHORIZATION")
    if not auth_header:
        return None
    parts = auth_header.split()
    if len(parts) != 2 or parts[0].lower() != "bearer":
        return None
    token = parts[1]
    try:
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        user_id = payload.get("user_id")
        user = User.objects.select_related("profile").get(id=user_id, is_active=True)
        user.role = get_user_role(user)
        return user
    except Exception:
        return None


def require_role(user: User, allowed_roles: list[str]):
    if not user or not user.is_authenticated:
        raise HttpError(401, "Authentication required")
    role = get_user_role(user)
    if role not in allowed_roles:
        raise HttpError(403, f"Access denied. Requires one of roles: {', '.join(allowed_roles)}")


def can_modify_book(user: User, book) -> bool:
    if not user or not user.is_authenticated:
        return False
    role = get_user_role(user)
    if role == UserProfile.ROLE_ADMIN:
        return True
    if role == UserProfile.ROLE_AUTHOR:
        # Authors can only modify/delete books they explicitly created/own.
        # Imported books (owner_id is None) can only be deleted/modified by Admins!
        return book.owner_id is not None and book.owner_id == user.id
    return False

