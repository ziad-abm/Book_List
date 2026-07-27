# 📚 Book List

A modern **full-stack web application** for managing a personal book collection. The application provides a responsive React frontend and a powerful Django backend with a RESTful API, asynchronous background processing, and complete CRUD functionality.

---

## 🚀 Features

* 📖 Create, Read, Update and Delete (CRUD) books
* 🔍 Search books by title, author, or description
* 🏷️ Filter books by category, publication year, and reading status
* ↕️ Sort books by multiple fields
* 📄 Pagination with customizable page size
* 🖼️ Upload and manage book cover images
* 📚 Import books asynchronously from the OpenLibrary API
* 📊 Dashboard statistics
* 📱 Responsive user interface
* 📑 Interactive API documentation with OpenAPI/Swagger

---

# 🛠️ Technologies Used

## Frontend

* React
* Vite
* Axios
* CSS3
* Lucide React Icons

## Backend

* Python
* Django
* Django Ninja
* Django ORM

## Database

* SQLite (development)

## Background Processing

* Redis
* RQ (Redis Queue)
* RQ Worker

## API

* REST API
* OpenAPI / Swagger Documentation

## DevOps

* Docker
* Docker Compose
* Railway

## Version Control

* Git
* GitHub

---

# 📂 Project Structure

```text
Book List/
│
├── backend/
│   ├── books/
│   ├── config/
│   ├── requirements.txt
│   ├── Dockerfile
│   └── manage.py
│
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── services/
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── package.json
│   └── Dockerfile
│
├── docker-compose.yml
└── README.md
```

---

# ⚙️ Architecture

```text
                 +----------------------+
                 |      React + Vite    |
                 |      Frontend        |
                 +----------+-----------+
                            |
                       Axios (HTTP)
                            |
                            ▼
                 +----------------------+
                 | Django Ninja REST API|
                 +----------+-----------+
                            |
                    Django ORM
                            |
                            ▼
                      SQLite Database
                            |
           +----------------+----------------+
           |                                 |
           ▼                                 ▼
 OpenLibrary API                    Redis + RQ Worker
 (Book Import)                  (Asynchronous Processing)
```

---

# 🔄 Application Workflow

```text
User
   │
   ▼
React Frontend
   │
   ▼
Axios HTTP Requests
   │
   ▼
Django Ninja REST API
   │
   ▼
Django ORM
   │
   ▼
SQLite Database
   │
   ▼
JSON Response
   │
   ▼
React Updates the User Interface
```

---

# 📚 REST API

| Method | Endpoint                       | Description                   |
| ------ | ------------------------------ | ----------------------------- |
| GET    | `/api/books/`                  | Retrieve all books            |
| GET    | `/api/books/{id}`              | Retrieve a single book        |
| POST   | `/api/books/`                  | Create a new book             |
| PUT    | `/api/books/{id}`              | Update a book                 |
| DELETE | `/api/books/{id}`              | Delete a book                 |
| POST   | `/api/books/{id}/upload-image` | Upload a cover image          |
| POST   | `/api/books/import`            | Import books from OpenLibrary |

---

# 📖 API Documentation

Interactive API documentation is automatically generated with Django Ninja.

```
/api/docs
```

---

# 🚀 Installation

## Clone the repository

```bash
git clone https://github.com/yourusername/book-list.git
cd book-list
```

## Backend

```bash
cd backend

python -m venv venv

source venv/bin/activate      # Linux / macOS

# or

venv\Scripts\activate         # Windows

pip install -r requirements.txt

python manage.py migrate

python manage.py runserver
```

---

## Frontend

```bash
cd frontend

npm install

npm run dev
```

---

## Docker

```bash
docker compose up --build
```

---

# 🌐 Deployment

The application is fully containerized with Docker and deployed on **Railway**.

---


# Future Improvements

* PostgreSQL support
* JWT Authentication
* User accounts and roles
* Favorite books
* Book ratings and reviews
* Cloud image storage (AWS S3 / Cloudinary)
* CI/CD with GitHub Actions
* Unit and integration testing

---

# 👨‍💻 Author

**Ziad**
Bachelor's Student in Applied Computer Science | Full-Stack Web Developer | Junior Penetration Tester | Cybersecurity Enthusiast

---

## 📄 License

This project is licensed under the MIT License.
