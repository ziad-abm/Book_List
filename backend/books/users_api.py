from django.contrib.auth.models import User
from django.shortcuts import get_object_or_404
from ninja import Router
from ninja.errors import HttpError

from .models import UserProfile
from .auth import JWTAuth, require_role, get_user_role
from .schemas import (
    UserOutSchema,
    UserCreateSchema,
    UserUpdateSchema,
    ErrorSchema,
)

router = Router(tags=["User Management"])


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


@router.get("/", auth=JWTAuth(), response=list[UserOutSchema])
def list_users(request):
    require_role(request.auth, [UserProfile.ROLE_ADMIN])
    users = User.objects.select_related("profile").all().order_by("id")
    return [_serialize_user(u) for u in users]


@router.post("/", auth=JWTAuth(), response={201: UserOutSchema, 400: ErrorSchema})
def create_user(request, payload: UserCreateSchema):
    require_role(request.auth, [UserProfile.ROLE_ADMIN])

    username = payload.username.strip()
    if not username or not payload.password:
        return 400, {"detail": "Username and password are required"}

    if User.objects.filter(username=username).exists():
        return 400, {"detail": "Username already exists"}

    role = payload.role.strip().lower()
    valid_roles = [UserProfile.ROLE_ADMIN, UserProfile.ROLE_AUTHOR, UserProfile.ROLE_USER]
    if role not in valid_roles:
        role = UserProfile.ROLE_USER

    is_superuser = (role == UserProfile.ROLE_ADMIN)

    user = User.objects.create_user(
        username=username,
        email=payload.email.strip(),
        password=payload.password,
        first_name=payload.first_name.strip(),
        last_name=payload.last_name.strip(),
        is_staff=is_superuser,
        is_superuser=is_superuser,
    )

    profile, _ = UserProfile.objects.get_or_create(user=user)
    profile.role = role
    profile.save()
    user.profile = profile

    return 201, _serialize_user(user)


@router.get("/{user_id}/", auth=JWTAuth(), response={200: UserOutSchema, 404: ErrorSchema})
def get_user(request, user_id: int):
    require_role(request.auth, [UserProfile.ROLE_ADMIN])
    user = get_object_or_404(User.objects.select_related("profile"), id=user_id)
    return 200, _serialize_user(user)


@router.patch("/{user_id}/", auth=JWTAuth(), response={200: UserOutSchema, 400: ErrorSchema, 404: ErrorSchema})
def update_user(request, user_id: int, payload: UserUpdateSchema):
    require_role(request.auth, [UserProfile.ROLE_ADMIN])
    user = get_object_or_404(User.objects.select_related("profile"), id=user_id)

    if payload.email is not None:
        user.email = payload.email.strip()
    if payload.first_name is not None:
        user.first_name = payload.first_name.strip()
    if payload.last_name is not None:
        user.last_name = payload.last_name.strip()
    if payload.is_active is not None:
        user.is_active = payload.is_active
    if payload.password:
        user.set_password(payload.password)

    if payload.role is not None:
        new_role = payload.role.strip().lower()
        valid_roles = [UserProfile.ROLE_ADMIN, UserProfile.ROLE_AUTHOR, UserProfile.ROLE_USER]
        if new_role in valid_roles:
            profile, _ = UserProfile.objects.get_or_create(user=user)
            profile.role = new_role
            profile.save()
            user.profile = profile
            user.is_staff = (new_role == UserProfile.ROLE_ADMIN)
            user.is_superuser = (new_role == UserProfile.ROLE_ADMIN)

    user.save()
    user.refresh_from_db()
    return 200, _serialize_user(user)


@router.delete("/{user_id}/", auth=JWTAuth(), response={204: None, 400: ErrorSchema, 404: ErrorSchema})
def delete_user(request, user_id: int):
    require_role(request.auth, [UserProfile.ROLE_ADMIN])
    if request.auth.id == user_id:
        return 400, {"detail": "You cannot delete your own admin account"}

    user = get_object_or_404(User, id=user_id)
    user.delete()
    return 204, None
