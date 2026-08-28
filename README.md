# 📚 Book List - Library Management System

A modern, full-stack **Library Management Web Application** built with **React (Vite)**, **TanStack Query (React Query)**, **Django Ninja**, **Google Gemini & OpenRouter AI (with Tool Calling & Static Knowledge Base)**, and **Redis/RQ Background Workers**.

Featuring Role-Based Access Control (RBAC), JWT Authentication, AI Assistant with Function Calling, Multi-Image Book Gallery with Carousels, Asynchronous OpenLibrary API Import, Admin System Dashboard, and User Management.

---

## 🌟 Key Features

- 📖 **Complete CRUD Operations**: Create, view, edit, and delete books seamlessly.
- 🤖 **AI Library Assistant (Tool Calling & Static Knowledge Base)**:
  - Floating bottom-right chat widget with welcome screen and 4 interactive suggestion cards.
  - **Static Knowledge Base**: Uses cached application documentation (`app_knowledge.md`) for general questions (features, roles, permissions, OpenLibrary import, architecture, FAQ) without querying the database.
  - **Dynamic AI Tools**: Invokes 7 read-only Django ORM tools for live database queries (searching books, filtering by category/author, reading catalog statistics, retrieving book details, checking read/unread status).
  - **Dual Engine / Multi-Model Support**: Google Gemini API (`gemini-flash-latest`) and OpenRouter multi-model tool calling (`openrouter/auto`, `llama-3.3-70b`, `deepseek-r1`).
  - **Rate-Limit Resilience**: Intelligent local ORM fallback engine that reuses AI tools directly when API quotas are exceeded.
  - **Strict Domain Boundary**: Refuses off-topic questions with exact standard refusal: `"I can only answer questions related to this Book List application."`
  - **Security**: Strict JWT authentication required to chat; read-only data access with zero raw SQL execution.
- ⚡ **TanStack Query (React Query) Integration**:
  - Clean custom hook structure (`src/hooks/books`, `src/hooks/users`, `src/hooks/auth`, `src/hooks/ai`, `src/hooks/common`).
  - Integrated `@tanstack/react-query-devtools` for development debugging.
- 🔐 **JWT & Role-Based Access Control (RBAC)**:
  - **👑 Admin**: Full system control, user & role management, background API imports, book CRUD.
  - **✍️ Author**: Create and edit owned book collection, upload & manage gallery photos.
  - **👤 User / Visitor**: Read-only collection view. Detailed consultation modal restricted to registered users.
- 🖼️ **Multi-Image Book Gallery & Carousel**:
  - Upload multiple gallery photos per book.
  - Interactive modal carousel with thumbnail strip, image counter, and explicit **Save Photo** upload confirmation.
  - Direct cover browse arrows on book cards with 2+ photos.
- ⚡ **Asynchronous OpenLibrary API Import**:
  - Background worker processing via **Django RQ & Redis** to import real book collections without blocking the server.
- 📊 **Admin Dashboard & Analytics**:
  - Real-time statistics: Total Books, Read Count, Categories, Total Page Value, and User Role Breakdown.
- 👥 **User Management Page**:
  - Admins can create accounts, promote/demote roles (`User`, `Author`, `Admin`), and manage user accounts.
- 🎬 **Animated Logout & Auto-Refresh**:
  - Smooth glassmorphism logout transition overlay returning cleanly to the initial library home page.
- 🔍 **Advanced Filtering & Sorting**:
  - Search by title, author, or description. Filter by category, year, or read status. Custom pagination.

---

## 🧠 AI Assistant Architecture & Tool Calling

### Architecture Diagram

```
User (React Widget)
       ↓  POST /api/books/ai/chat (JWT Auth)
Django Ninja API (api.py)
       ↓
assistant.py (get_assistant_response)
       ├── 📖 Static Knowledge Base (knowledge_base.py → app_knowledge.md)
       │      └── Answers: Roles, Permissions, Features, OpenLibrary, FAQ
       │
       └── 🛠️ AI Tools Engine (ai_tools.py)
              │   Called via Gemini / OpenRouter Function Calling
              ↓
           Django ORM
              ↓
           SQLite Database
```

### Available AI Tools (`backend/books/services/ai_tools.py`)

| Tool Name | Parameters | Description |
| :--- | :--- | :--- |
| `search_books` | `query: str` | Search books by keyword in title, author, category, or description |
| `get_book` | `book_id: int` | Retrieve detailed information about a single book by ID |
| `get_book_statistics` | *None* | Get total books count, read/unread counts, categories list, and authors |
| `get_books_by_category` | `category: str` | Filter books by category name (e.g. 'Computer Science', 'Fiction') |
| `get_books_by_author` | `author: str` | Filter books by author name (e.g. 'Mark Lutz', 'Alex Chen') |
| `get_read_books` | *None* | Retrieve books marked as read (`is_read=True`) |
| `get_unread_books` | *None* | Retrieve books marked as unread (`is_read=False`) |

### Separation: Static Knowledge Base vs Dynamic Data

- **Static Knowledge Base (`app_knowledge.md`)**: Contains immutable application documentation (architecture, features, roles, permissions, OpenLibrary import, FAQ). Loaded and cached in memory by `knowledge_base.py`.
- **Dynamic Database Data (`ai_tools.py`)**: The prompt no longer dumps the entire SQLite database into context. Instead, the AI agent dynamically invokes tool functions only when it needs live database data.

### How to Add a New AI Tool
1. Define the tool function in `backend/books/services/ai_tools.py` using Django ORM and type annotations.
2. Add the function to `ALL_AI_TOOLS` and `OPENROUTER_TOOL_DEFINITIONS`.
3. Add a unit test in `backend/books/tests.py`.

### How to Update the Knowledge Base
Edit `backend/books/knowledge/app_knowledge.md`. The service will automatically load the updated content.

---

## 🛠️ Technology Stack

### Frontend
- **Framework**: React 18, Vite
- **State & Server Management**: TanStack Query (`@tanstack/react-query`) & Devtools
- **Styling**: Modern Glassmorphic Vanilla CSS
- **Icons**: Lucide React
- **HTTP Client**: Axios with JWT interceptors

### Backend
- **Framework**: Python 3.14 / 3.10+, Django 6.0
- **REST API**: Django Ninja (Fast OpenAPI / Swagger Framework)
- **AI Integration**: Google GenAI SDK (`google-genai`), OpenRouter Multi-Model API
- **Auth**: PyJWT (JSON Web Tokens)
- **Database**: SQLite (development)
- **Task Queue & Async Worker**: Redis, Django RQ (`rqworker`)

---

## 🔌 API Endpoints Reference

| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/register` | Public | Register a new user account (User/Author) |
| `POST` | `/api/auth/login` | Public | Authenticate user and receive JWT token |
| `GET` | `/api/auth/me` | JWT | Fetch current authenticated user profile |
| `GET` | `/api/books/` | Optional JWT | List all books with filtering, searching & pagination |
| `GET` | `/api/books/{id}` | Optional JWT | Retrieve single book details and gallery images |
| `POST` | `/api/books/` | Admin / Author | Create a new book |
| `PUT` | `/api/books/{id}` | Admin / Author | Update book details (Authors edit owned books only) |
| `DELETE` | `/api/books/{id}` | Admin / Author | Delete a book (Authors delete owned books only) |
| `POST` | `/api/books/{id}/images` | Admin / Author | Upload gallery photo for a book |
| `DELETE` | `/api/books/{id}/images/{img_id}` | Admin / Author | Remove gallery photo from a book |
| `POST` | `/api/books/import/` | Admin | Queue asynchronous OpenLibrary API import task |
| `GET` | `/api/books/import/{job_id}/` | Admin | Check status of background import job |
| `POST` | `/api/books/ai/chat` | JWT | Chat with the AI Library Assistant (Tool calling & KB) |
| `GET` | `/api/users/` | Admin | List all registered users |
| `POST` | `/api/users/` | Admin | Create new user account from admin panel |
| `PUT` | `/api/users/{id}` | Admin | Update user details and role (`User`, `Author`, `Admin`) |
| `DELETE` | `/api/users/{id}` | Admin | Delete user account (Admin cannot delete self) |

---

## 🚀 Local Installation & Setup Guide

### 📋 Prerequisites

Ensure you have the following installed on your system:
- **Node.js** (v18.x or v20.x+) and **npm**
- **Python** (v3.10+) and `venv`
- **Redis Server** (for background worker tasks)

---

### Step 1: Start Redis Server

```bash
# Ubuntu/Debian Linux:
sudo service redis-server start

# Verify Redis is running:
redis-cli ping
# Output: PONG
```

---

### Step 2: Backend Setup (Django Ninja API & AI Assistant)

1. Open a terminal and navigate to the `backend/` directory:
   ```bash
   cd backend
   ```

2. Create and activate a Python virtual environment:
   ```bash
   python3 -m venv venv
   source venv/bin/activate
   ```

3. Install backend dependencies:
   ```bash
   pip install -r requirements.txt
   ```

4. Create a `.env` file in the `backend/` directory (optional for Gemini / OpenRouter API Keys):
   ```env
   GEMINI_API_KEY="your_actual_gemini_api_key_here"
   OPENROUTER_API_KEY="your_actual_openrouter_api_key_here"
   ```

5. Apply database migrations:
   ```bash
   python manage.py migrate
   ```

6. Run the Django development server:
   ```bash
   python manage.py runserver
   ```
   > 🌐 Backend API available at **`http://127.0.0.1:8000`**  
   > 📖 Swagger Interactive API Docs at **`http://127.0.0.1:8000/api/docs`**

---

### Step 3: Background Worker Setup (Django RQ Worker)

Open a **new terminal tab/window**, activate the virtual environment, and start the RQ worker process for asynchronous API imports:

```bash
cd backend
source venv/bin/activate
python manage.py rqworker default
```
> ⚙️ The worker will process background import jobs sent from the **Import API** modal.

---

### Step 4: Frontend Setup (React + Vite + TanStack Query)

Open a **third terminal tab/window** and navigate to the `frontend/` directory:

```bash
cd frontend
npm install
npm run dev
```

> 💻 The frontend web app will run locally at **`http://localhost:5173`**

---

## 🔑 Demo Accounts Credentials

| Role | Username | Password | Permissions |
| :--- | :--- | :--- | :--- |
| **Admin** | `admin` | `admin123` | Full control, User Management, Dashboard, Import API, Book CRUD, AI Assistant |
| **Author** | `author1` | `author123` | Create & edit owned books, upload & manage gallery photos, AI Assistant |
| **User** | `user1` | `user123` | Read-only library collection view, details consultation, AI Assistant |

---

## 🧪 Running Unit Tests

To run the full backend test suite (**39 unit tests** covering Auth, RBAC, Gallery, AI Tools, Knowledge Base, User Management, and OpenLibrary imports):

```bash
cd backend
source venv/bin/activate
python manage.py test
```

---

## 👨‍💻 Author

**Ziad**  
Full-Stack Web Developer & Applied Computer Science Student  
GitHub: [@ziad-abm](https://github.com/ziad-abm)

---

## 📄 License

This project is licensed under the [MIT License](LICENSE).
