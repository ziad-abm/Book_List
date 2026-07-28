# 📚 Book List - Library Management System

A modern, full-stack **Library Management Web Application** built with **React (Vite)**, **Django Ninja**, and **Redis/RQ Background Workers**.

Featuring Role-Based Access Control (RBAC), JWT Authentication, Multi-Image Book Gallery with Carousels, Asynchronous OpenLibrary API Import, Admin System Dashboard, and User Management.

---

## 🌟 Key Features

- 📖 **Complete CRUD Operations**: Create, view, edit, and delete books seamlessly.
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

## 🛠️ Technology Stack

### Frontend
- **Framework**: React 18, Vite
- **Styling**: Modern Glassmorphic Vanilla CSS
- **Icons**: Lucide React
- **HTTP Client**: Axios with JWT interceptors

### Backend
- **Framework**: Python 3.14 / 3.10+, Django 6.0
- **REST API**: Django Ninja (Fast OpenAPI / Swagger Framework)
- **Auth**: PyJWT (JSON Web Tokens)
- **Database**: SQLite (development)
- **Task Queue & Async Worker**: Redis, Django RQ (`rqworker`)

---

## 🚀 Local Installation & Setup Guide

### 📋 Prerequisites

Ensure you have the following installed on your system:
- **Node.js** (v18.x or v20.x+) and **npm**
- **Python** (v3.10+) and `venv`
- **Redis Server** (for background worker tasks)

---

### Step 1: Start Redis Server

Start your local Redis service required for background worker tasks:

```bash
# Ubuntu/Debian Linux:
sudo service redis-server start

# Verify Redis is running:
redis-cli ping
# Output: PONG
```

---

### Step 2: Backend Setup (Django Ninja API)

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

4. Apply database migrations:
   ```bash
   python manage.py migrate
   ```

5. Run the Django development server:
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

### Step 4: Frontend Setup (React + Vite)

Open a **third terminal tab/window** and navigate to the `frontend/` directory:

```bash
cd frontend
npm install
npm run dev
```

> 💻 The frontend web app will run locally at **`http://localhost:5173`**

---

## 🔑 Demo Accounts Credentials

You can log in using these pre-configured roles or create new accounts:

| Role | Username | Password | Permissions |
| :--- | :--- | :--- | :--- |
| **Admin** | `admin` | `admin123` | Full control, User Management, Dashboard, Import API, Book CRUD |
| **Author** | `author1` | `author123` | Create & edit owned books, upload & manage gallery photos |
| **User** | `user1` | `user123` | Read-only library collection view & details consultation |

---

## 🧪 Running Unit Tests

To run the backend test suite (19 unit tests covering Auth, RBAC, Gallery, CRUD):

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
