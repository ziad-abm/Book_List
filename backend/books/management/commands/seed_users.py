from django.core.management.base import BaseCommand
from django.contrib.auth.models import User
from books.models import UserProfile, Book


class Command(BaseCommand):
    help = "Seed initial users (admin, author, regular user) and assign ownership to existing books"

    def handle(self, *args, **options):
        # 1. Admin User
        admin, created_admin = User.objects.get_or_create(
            username="admin",
            defaults={
                "email": "admin@example.com",
                "first_name": "Admin",
                "last_name": "User",
                "is_staff": True,
                "is_superuser": True,
            },
        )
        if created_admin:
            admin.set_password("admin123")
            admin.save()
            self.stdout.write(self.style.SUCCESS("Created admin user ('admin' / 'admin123')"))
        
        admin_profile, _ = UserProfile.objects.get_or_create(user=admin)
        admin_profile.role = UserProfile.ROLE_ADMIN
        admin_profile.save()

        # 2. Author User
        author, created_author = User.objects.get_or_create(
            username="author1",
            defaults={
                "email": "author1@example.com",
                "first_name": "Author",
                "last_name": "One",
            },
        )
        if created_author:
            author.set_password("author123")
            author.save()
            self.stdout.write(self.style.SUCCESS("Created author user ('author1' / 'author123')"))

        author_profile, _ = UserProfile.objects.get_or_create(user=author)
        author_profile.role = UserProfile.ROLE_AUTHOR
        author_profile.save()

        # 3. Regular User
        user, created_user = User.objects.get_or_create(
            username="user1",
            defaults={
                "email": "user1@example.com",
                "first_name": "Regular",
                "last_name": "User",
            },
        )
        if created_user:
            user.set_password("user123")
            user.save()
            self.stdout.write(self.style.SUCCESS("Created regular user ('user1' / 'user123')"))

        user_profile, _ = UserProfile.objects.get_or_create(user=user)
        user_profile.role = UserProfile.ROLE_USER
        user_profile.save()

        # Assign existing unassigned books to author1 or admin if any exist
        unowned_books = Book.objects.filter(owner__isnull=True)
        if unowned_books.exists():
            count = unowned_books.update(owner=author)
            self.stdout.write(self.style.SUCCESS(f"Assigned {count} existing book(s) to 'author1'"))

        self.stdout.write(self.style.SUCCESS("User seeding complete."))
