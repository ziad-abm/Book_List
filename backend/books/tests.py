import json
from django.test import TestCase, Client
from django.contrib.auth.models import User
from books.models import Book, UserProfile
from books.auth import generate_token


class AuthAndRBACTestCase(TestCase):
    def setUp(self):
        self.client = Client()

        # Admin user
        self.admin = User.objects.create_superuser(
            username="testadmin",
            password="adminpassword123",
            email="admin@test.com"
        )
        self.admin.profile.role = UserProfile.ROLE_ADMIN
        self.admin.profile.save()
        self.admin_token = generate_token(self.admin)

        # Author user 1
        self.author1 = User.objects.create_user(
            username="testauthor1",
            password="authorpassword123",
            email="author1@test.com"
        )
        self.author1.profile.role = UserProfile.ROLE_AUTHOR
        self.author1.profile.save()
        self.author1_token = generate_token(self.author1)

        # Author user 2
        self.author2 = User.objects.create_user(
            username="testauthor2",
            password="authorpassword123",
            email="author2@test.com"
        )
        self.author2.profile.role = UserProfile.ROLE_AUTHOR
        self.author2.profile.save()
        self.author2_token = generate_token(self.author2)

        # Regular user
        self.user = User.objects.create_user(
            username="testuser",
            password="userpassword123",
            email="user@test.com"
        )
        self.user.profile.role = UserProfile.ROLE_USER
        self.user.profile.save()
        self.user_token = generate_token(self.user)

        # Books
        self.book_author1 = Book.objects.create(
            title="Author 1 Book",
            author="Test Author 1",
            category="Fiction",
            description="Book by author 1",
            year=2024,
            price=19.99,
            owner=self.author1,
        )

        self.book_author2 = Book.objects.create(
            title="Author 2 Book",
            author="Test Author 2",
            category="Non-Fiction",
            description="Book by author 2",
            year=2023,
            price=29.99,
            owner=self.author2,
        )

    def auth_header(self, token):
        return {"HTTP_AUTHORIZATION": f"Bearer {token}"}

    # --- 1. AUTH TESTS ---

    def test_login_success(self):
        response = self.client.post(
            "/api/auth/login",
            data=json.dumps({"username": "testuser", "password": "userpassword123"}),
            content_type="application/json",
        )
        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertIn("access_token", data)
        self.assertEqual(data["user"]["role"], "user")

    def test_login_invalid_credentials(self):
        response = self.client.post(
            "/api/auth/login",
            data=json.dumps({"username": "testuser", "password": "wrongpassword"}),
            content_type="application/json",
        )
        self.assertEqual(response.status_code, 401)

    def test_register_new_user(self):
        response = self.client.post(
            "/api/auth/register",
            data=json.dumps({
                "username": "newauthor",
                "password": "pass12345password",
                "email": "newauthor@test.com",
                "role": "author",
            }),
            content_type="application/json",
        )
        self.assertEqual(response.status_code, 201)
        data = response.json()
        self.assertEqual(data["user"]["role"], "author")

    def test_register_admin_forbidden(self):
        response = self.client.post(
            "/api/auth/register",
            data=json.dumps({
                "username": "fakeadmin",
                "password": "pass12345password",
                "role": "admin",
            }),
            content_type="application/json",
        )
        self.assertEqual(response.status_code, 400)


    def test_get_me(self):
        response = self.client.get(
            "/api/auth/me",
            **self.auth_header(self.author1_token),
        )
        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertEqual(data["username"], "testauthor1")
        self.assertEqual(data["role"], "author")

    # --- 2. BOOK READ PERMISSIONS (ALL ROLES & PUBLIC) ---

    def test_list_books_unauthenticated(self):
        response = self.client.get("/api/books/")
        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertEqual(data["total"], 2)

    def test_list_books_regular_user(self):
        response = self.client.get("/api/books/", **self.auth_header(self.user_token))
        self.assertEqual(response.status_code, 200)

    # --- 3. BOOK WRITE PERMISSIONS ---

    def test_regular_user_cannot_create_book(self):
        payload = {
            "title": "Forbidden Book",
            "author": "User",
            "category": "Tech",
            "year": 2025,
            "price": 10.00,
        }
        response = self.client.post(
            "/api/books/",
            data=json.dumps(payload),
            content_type="application/json",
            **self.auth_header(self.user_token),
        )
        self.assertEqual(response.status_code, 403)

    def test_author_can_create_book(self):
        payload = {
            "title": "Author Created Book",
            "author": "Test Author 1",
            "category": "Tech",
            "year": 2025,
            "price": 15.00,
        }
        response = self.client.post(
            "/api/books/",
            data=json.dumps(payload),
            content_type="application/json",
            **self.auth_header(self.author1_token),
        )
        self.assertEqual(response.status_code, 201)
        data = response.json()
        self.assertEqual(data["owner_username"], "testauthor1")

    def test_author_can_update_own_book(self):
        response = self.client.patch(
            f"/api/books/{self.book_author1.id}/",
            data=json.dumps({"title": "Updated Author 1 Book"}),
            content_type="application/json",
            **self.auth_header(self.author1_token),
        )
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()["title"], "Updated Author 1 Book")

    def test_author_cannot_update_other_author_book(self):
        response = self.client.patch(
            f"/api/books/{self.book_author2.id}/",
            data=json.dumps({"title": "Hacked Title"}),
            content_type="application/json",
            **self.auth_header(self.author1_token),
        )
        self.assertEqual(response.status_code, 403)

    def test_admin_can_update_any_book(self):
        response = self.client.patch(
            f"/api/books/{self.book_author2.id}/",
            data=json.dumps({"title": "Admin Overridden Title"}),
            content_type="application/json",
            **self.auth_header(self.admin_token),
        )
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()["title"], "Admin Overridden Title")

    def test_author_cannot_delete_other_author_book(self):
        response = self.client.delete(
            f"/api/books/{self.book_author2.id}/",
            **self.auth_header(self.author1_token),
        )
        self.assertEqual(response.status_code, 403)

    def test_author_cannot_delete_imported_book(self):
        imported_book = Book.objects.create(
            title="Imported OpenLibrary Book",
            author="External Author",
            category="Sci-Fi",
            description="Imported from OpenLibrary",
            year=2020,
            price=15.00,
            owner=None,
        )
        response = self.client.delete(
            f"/api/books/{imported_book.id}/",
            **self.auth_header(self.author1_token),
        )
        self.assertEqual(response.status_code, 403)

    def test_admin_cannot_delete_self(self):
        response = self.client.delete(
            f"/api/users/{self.admin.id}/",
            **self.auth_header(self.admin_token),
        )
        self.assertEqual(response.status_code, 400)


    # --- 5. AI ASSISTANT ENDPOINT TESTS ---

    def test_unauthenticated_ai_chat_rejected(self):
        response = self.client.post(
            "/api/books/ai/chat",
            data=json.dumps({"message": "What books are available?"}),
            content_type="application/json",
        )
        self.assertEqual(response.status_code, 401)

    def test_ai_chat_on_topic_query(self):
        response = self.client.post(
            "/api/books/ai/chat",
            data=json.dumps({"message": "What books are available?"}),
            content_type="application/json",
            **self.auth_header(self.user_token),
        )
        self.assertEqual(response.status_code, 200)
        self.assertIn("answer", response.json())
        self.assertTrue(len(response.json()["answer"]) > 0)

    def test_ai_chat_off_topic_query_refusal(self):
        response = self.client.post(
            "/api/books/ai/chat",
            data=json.dumps({"message": "Who is Messi?"}),
            content_type="application/json",
            **self.auth_header(self.user_token),
        )
        self.assertEqual(response.status_code, 200)
        self.assertEqual(
            response.json()["answer"],
            "I can only answer questions related to this Book List application."
        )



    # --- 4. USER MANAGEMENT PERMISSIONS (ADMIN ONLY) ---

    def test_regular_user_cannot_access_user_management(self):
        response = self.client.get("/api/users/", **self.auth_header(self.user_token))
        self.assertEqual(response.status_code, 403)

    def test_author_cannot_access_user_management(self):
        response = self.client.get("/api/users/", **self.auth_header(self.author1_token))
        self.assertEqual(response.status_code, 403)

    def test_admin_can_list_users(self):
        response = self.client.get("/api/users/", **self.auth_header(self.admin_token))
        self.assertEqual(response.status_code, 200)
        users = response.json()
        self.assertGreaterEqual(len(users), 4)

    def test_admin_can_create_user(self):
        response = self.client.post(
            "/api/users/",
            data=json.dumps({
                "username": "manageduser",
                "password": "password12345",
                "role": "author",
                "email": "managed@test.com",
            }),
            content_type="application/json",
            **self.auth_header(self.admin_token),
        )
        self.assertEqual(response.status_code, 201)
        data = response.json()
        self.assertEqual(data["username"], "manageduser")
        self.assertEqual(data["role"], "author")

    def test_admin_can_update_user_role(self):
        response = self.client.patch(
            f"/api/users/{self.user.id}/",
            data=json.dumps({"role": "author"}),
            content_type="application/json",
            **self.auth_header(self.admin_token),
        )
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()["role"], "author")
