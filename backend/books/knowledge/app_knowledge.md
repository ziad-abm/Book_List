# Book List Application - Static Knowledge Base

## 1. Application Overview
The **Book List Application** is a modern, full-stack library management system designed to catalog, explore, and manage book collections with granular Role-Based Access Control (RBAC), multi-image gallery support, asynchronous third-party book importing, and an intelligent conversational AI Assistant.

### Technology Stack
- **Frontend**: React 18, Vite, TanStack Query (React Query) v5 for state/server cache management, Lucide React icons, and modern Glassmorphic Vanilla CSS.
- **Backend**: Python 3.10+ / 3.14, Django 6.0, Django Ninja (Fast OpenAPI / Swagger framework).
- **Database**: SQLite with Django ORM for data modeling and transactions.
- **Authentication**: PyJWT (JSON Web Tokens) with a custom header-based authentication mechanism (`Authorization: Bearer <token>`).
- **Asynchronous Task Queue**: Redis with Django RQ (`rqworker`) for background API import jobs.
- **AI Assistant**: Google Gemini API and OpenRouter multi-model integration, backed by read-only AI tools that query the live Django ORM, and this static Knowledge Base.

---

## 2. Main Features

1. **Complete Book Catalog CRUD**: Create, read, update, and delete books with rich metadata (title, author, category, publication year, price, read status, cover image, and descriptions).
2. **Multi-Image Book Gallery & Carousel**:
   - Upload multiple gallery images per book.
   - Interactive modal carousel featuring full-size view, thumbnail navigation strip, image counter, and explicit save confirmations.
   - Direct cover browse navigation arrows on book cards with 2 or more images.
3. **Role-Based Access Control (RBAC)**:
   - Three distinct user roles: **Admin**, **Author**, and **User** (regular reader).
   - Strict ownership protection ensuring authors can only edit or delete their own books.
4. **Asynchronous OpenLibrary API Import**:
   - Search OpenLibrary API for real-world books by subject or keyword.
   - Processed in the background using Redis and RQ workers to prevent blocking the main server.
   - Imported books are assigned to the 'Imported' category with a standard default price ($19.99) and no individual owner.
5. **Admin System Dashboard & Analytics**:
   - Real-time business metrics: total books, read vs unread counts, unique categories, total page value, and user role distribution.
6. **User Management Portal**:
   - Dedicated administrative panel for creating users, updating user roles (`admin`, `author`, `user`), and removing user accounts.
7. **Advanced Search & Filtering**:
   - Search by title, author, or description.
   - Filter by category, publication year, or read/unread status.
   - Built-in pagination support.
8. **Animated Logout & Clean Session Teardown**:
   - Polished glassmorphism logout transition overlay that smoothly clears JWT state and redirects to the home catalog.
9. **Interactive AI Assistant**:
   - Floating widget in the bottom-right corner.
   - Uses static knowledge for application features and dynamic read-only tools for live database queries.

---

## 3. User Roles & Permissions

The application implements a strict Role-Based Access Control (RBAC) model:

### 👑 Admin (`admin`)
- **System Scope**: Full system-wide administrative control.
- **Book Permissions**: Can create books, view all books, update ANY book, and delete ANY book (including imported books and books created by other authors).
- **Import Permissions**: Only Admins can launch asynchronous OpenLibrary API imports.
- **User Management**: Exclusive access to the User Management page (`/users`) to list users, create new accounts, modify roles, and delete user accounts (Admins cannot delete their own account).
- **Analytics**: Full access to the Admin Dashboard (`/dashboard`).
- **AI Assistant**: Full access when authenticated.

### ✍️ Author (`author`)
- **System Scope**: Content creator.
- **Book Permissions**: Can create new books. Can update and delete ONLY books that they personally created (`book.owner == user`).
- **Gallery Permissions**: Can upload and remove gallery images for their own created books.
- **Restrictions**: CANNOT edit or delete books created by other authors. CANNOT edit or delete imported OpenLibrary books (`owner is None`). Cannot access User Management or the Admin Dashboard.
- **AI Assistant**: Full access when authenticated.

### 👤 User / Regular Reader (`user`)
- **System Scope**: Library visitor and reader.
- **Book Permissions**: Read-only access. Can browse the book catalog, filter, search, and open the detailed book consultation modal.
- **Restrictions**: CANNOT create, update, or delete books. CANNOT upload images. CANNOT access User Management or the Admin Dashboard.
- **AI Assistant**: Full access when authenticated.

### 🌐 Unauthenticated Visitors
- Can browse the public book collection on the home page.
- Restricted from viewing book details consultation modal (login required).
- Restricted from chatting with the AI Assistant (login required).

---

## 4. Book Management & Data Model

Each book in the database contains the following attributes:
- **ID (`id`)**: Unique integer identifier.
- **Title (`title`)**: Book title (maximum 200 characters).
- **Author (`author`)**: Author name (maximum 150 characters).
- **Category (`category`)**: Classification genre (e.g., Computer Science, Fiction, Design, History, etc.).
- **Publication Year (`year`)**: Positive integer representing the publication year.
- **Price (`price`)**: Decimal value representing book price in USD ($).
- **Read Status (`is_read`)**: Boolean indicating whether the book has been marked as read (`True`) or unread (`False`).
- **Description (`description`)**: Detailed text description or synopsis.
- **Cover Image (`image`)**: Main cover image file stored in media storage.
- **Gallery Images (`images`)**: Related `BookImage` models supporting multiple additional gallery photos.
- **Owner (`owner`)**: Foreign key referencing the `User` who created the book (set to `NULL` for imported OpenLibrary books).
- **Created At (`created_at`)**: Timestamp when the book record was created.

---

## 5. Search, Filtering & Pagination

- **Search Query (`search`)**: Case-insensitive substring matching against book title, author, and description.
- **Category Filter (`category`)**: Exact or case-insensitive category matching.
- **Read Status Filter (`is_read`)**: Filters for read (`true`) or unread (`false`) books.
- **Pagination**: Configurable page limit and offset returning total record count and paginated items.

---

## 6. OpenLibrary Asynchronous Import

- **Purpose**: Allows Admins to automatically populate the library catalog with real books from OpenLibrary.
- **Workflow**:
  1. An Admin submits a search query (e.g., "Python", "Science Fiction", "Cybersecurity").
  2. The Django backend queues an asynchronous job in Redis.
  3. A background **Django RQ worker** executes the job, queries the OpenLibrary API (`https://openlibrary.org/search.json`), extracts book metadata (title, author, first publish year, cover), and creates new `Book` records.
  4. Imported books are assigned to the **'Imported'** category, given a default price of **$19.99**, and have `owner = None`.
  5. The frontend polls `/api/books/import/{job_id}/` to show live progress and updates the library once complete.

---

## 7. Multi-Image Book Gallery

- Each book has a primary cover image (`Book.image`) and can have multiple associated gallery images (`BookImage`).
- **Uploading Photos**: Authors (for their own books) and Admins can upload photos. The UI includes an explicit "Save Photo" button for confirmation.
- **Interactive Carousel**: Clicking a book opens the details modal featuring a full carousel, left/right navigation controls, a bottom thumbnail strip, and image count indicators.
- **Card Carousel**: Book cards on the main grid with 2 or more images display left/right navigation arrows to browse photos directly without opening the modal.

---

## 8. Authentication & Security

- **JWT Authentication**: Secure authentication using JSON Web Tokens.
- **Endpoints**:
  - `POST /api/auth/register`: Public registration for new users (role can be `user` or `author`; self-registering as `admin` is blocked).
  - `POST /api/auth/login`: Validates username/password and returns a signed JWT access token and user profile.
  - `GET /api/auth/me`: Validates token and returns the current user profile and role.
- **Token Transmission**: Sent via the HTTP header `Authorization: Bearer <token>`.
- **RBAC Enforcement**: The backend enforces role permissions on every sensitive route using `require_role()` and `can_modify_book()`.

---

## 9. AI Assistant Architecture & Behavior

- **UI Widget**: A floating circular trigger located in the bottom-right corner of the screen. Clicking opens a drawer with chat history, suggestion cards, and a message composer.
- **Authentication**: JWT authentication is strictly required (`POST /api/books/ai/chat`). Unauthenticated users see a lock screen prompting them to log in.
- **Dual Knowledge Engine**:
  1. **Static Knowledge Base**: Uses this document to answer all questions about application features, user roles, permissions, imports, gallery, and architecture.
  2. **Dynamic AI Tools**: When the user asks about live database data (book counts, titles, authors, categories, prices, read status, or searching books), the AI invokes read-only tools (`search_books`, `get_book`, `get_book_statistics`, etc.) that query the SQLite database via Django ORM.
- **Domain Guardrails & Refusal Rule**:
  - The AI Assistant is strictly restricted to the Book List application domain.
  - If a user asks questions unrelated to the Book List application (e.g., general knowledge, sports, celebrities like Messi, writing arbitrary code in other languages, weather, politics), the AI Assistant MUST respond with EXACTLY:
    `"I can only answer questions related to this Book List application."`
- **Current AI Limitations**:
  - **Read-Only**: The AI Assistant CANNOT create, update, or delete books, upload images, trigger imports, or modify user roles.
  - **No Raw SQL**: The AI Assistant does not execute arbitrary SQL; all data access goes through safe Django ORM tools.
  - **Rate-Limit Resilience**: If external AI APIs (Gemini/OpenRouter) are rate-limited, an intelligent local fallback engine answers queries using the Django ORM tools.

---

## 10. Frequently Asked Questions (FAQ)

**Q: Who can import books from OpenLibrary?**  
A: Only users with the **Admin** role can trigger OpenLibrary imports.

**Q: Why can't an Author edit an imported book?**  
A: Imported books have no owner (`owner=None`). To preserve catalog integrity, only **Admins** can modify or delete imported books.

**Q: How do I become an Admin?**  
A: You cannot register directly as an Admin. An existing Admin must promote your account in the User Management page (`/users`), or an administrator must create a superuser via Django CLI (`python manage.py createsuperuser`).

**Q: How do I add multiple photos to a book?**  
A: Open the book's edit modal or details modal as an Admin or the book's Author, select an image file, and click "Save Photo".

**Q: What happens if I search for a book that does not exist?**  
A: The system or AI Assistant will notify you that no matching books were found in the database.

**Q: Can the AI Assistant delete or edit books for me?**  
A: No, the AI Assistant is strictly read-only. To modify books, use the web interface with appropriate permissions.
