from django.contrib.auth import authenticate
from django.contrib.auth.models import User
from ninja import Router
from ninja.errors import HttpError

from .models import UserProfile
from .auth import generate_token, get_user_role, JWTAuth
from .schemas import (
    LoginSchema,
    RegisterSchema,
    TokenSchema,
    UserOutSchema,
    ErrorSchema,
)

router = Router(tags=["Authentication"])


def _serialize_user(user: User) -> dict:
    role = get_user_role(user)
    return {
        "id": user.id,
        "username": user.username,
        "email": user.email or "",
        "first_name": user.first_name or "",
        "last_name": user.last_name or "",
        "role": role,
        "is_superuser": user.is_superuser,
        "is_active": user.is_active,
        "date_joined": user.date_joined,
    }


@router.post("/login", response={200: TokenSchema, 401: ErrorSchema})
def login(request, payload: LoginSchema):
    username_input = payload.username.strip()
    password_input = payload.password  # Do NOT strip password

    if not username_input or not password_input:
        return 401, {"detail": "Username and password are required"}

    # Look up user case-insensitively to get exact stored username
    user_obj = User.objects.filter(username__iexact=username_input).first()
    target_username = user_obj.username if user_obj else username_input

    user = authenticate(username=target_username, password=password_input)
    if not user or not user.is_active:
        return 401, {"detail": "Invalid username or password"}

    token = generate_token(user)
    user_data = _serialize_user(user)

    return 200, {
        "access_token": token,
        "token_type": "Bearer",
        "user": user_data,
    }


@router.post("/register", response={201: TokenSchema, 400: ErrorSchema})
def register(request, payload: RegisterSchema):
    username = payload.username.strip()
    password = payload.password
    email = payload.email.strip()
    role = payload.role.strip().lower()

    if not username or not password:
        return 400, {"detail": "Username and password are required"}

    if User.objects.filter(username__iexact=username).exists():
        return 400, {"detail": "Username is already taken"}

    if role == UserProfile.ROLE_ADMIN:
        return 400, {"detail": "Self-registering as Admin is forbidden. Only existing Admins can assign the Admin role."}

    valid_roles = [UserProfile.ROLE_AUTHOR, UserProfile.ROLE_USER]
    if role not in valid_roles:
        role = UserProfile.ROLE_USER

    is_superuser = False


    user = User.objects.create_user(
        username=username,
        email=email,
        password=password,
        first_name=payload.first_name.strip(),
        last_name=payload.last_name.strip(),
        is_staff=is_superuser,
        is_superuser=is_superuser,
    )

    profile, _ = UserProfile.objects.get_or_create(user=user)
    profile.role = role
    profile.save()
    user.profile = profile

    token = generate_token(user)
    user_data = _serialize_user(user)

    return 201, {
        "access_token": token,
        "token_type": "Bearer",
        "user": user_data,
    }


@router.get("/me", auth=JWTAuth(), response={200: UserOutSchema})
def get_me(request):
    user = request.auth
    return 200, _serialize_user(user)
