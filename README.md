# SpendWise – Personal Expense Tracker

A full-stack personal finance management application that helps users track income, manage expenses, set monthly budgets, and analyze their spending habits.

## 🚀 Features

- User registration and login
- JWT-based authentication
- Add, edit, and delete transactions
- Income and expense tracking
- Monthly budget management
- Dashboard with financial summaries
- Expense analytics and charts
- Transaction search and filters
- CSV and PDF report exports
- PostgreSQL database integration

## 🛠️ Tech Stack

**Frontend**
- React.js
- JavaScript
- HTML5
- CSS3
- Axios
- Recharts

**Backend**
- Java
- Spring Boot
- Spring Security
- JWT Authentication
- Spring Data JPA
- Maven

**Database**
- PostgreSQL

**Tools**
- VS Code
- IntelliJ IDEA
- Postman
- Git and GitHub

## 📁 Project Structure

```text
SpendWise/
├── expense-tracker-frontend/
│   ├── src/
│   ├── public/
│   └── package.json
│
├── expense-tracker-backend/
│   ├── src/
│   ├── pom.xml
│   └── mvnw
│
└── README.md
```

## ⚙️ Installation and Setup

### 1. Clone the repository

```bash
git clone https://github.com/AmulyaYM/SpendWise-Expense-Tracker.git
cd SpendWise-Expense-Tracker
```

### 2. Backend Setup

- Make sure Java, Maven wrapper support, and PostgreSQL are available.
- Create a PostgreSQL database named `expense_tracker`.
- Create `expense-tracker-backend/src/main/resources/application-local.properties`.

Add your own local database configuration and JWT secret:

```properties
spring.datasource.url=jdbc:postgresql://localhost:5432/expense_tracker
spring.datasource.username=YOUR_DB_USERNAME
spring.datasource.password=YOUR_DB_PASSWORD
app.jwt.secret=YOUR_PRIVATE_JWT_SECRET
```

Run the backend:

```bash
cd expense-tracker-backend
.\mvnw.cmd spring-boot:run
```

Backend URL: `http://localhost:8080`

### 3. Frontend Setup

Open another terminal:

```bash
cd expense-tracker-frontend
npm install
npm run dev
```

Frontend URL: `http://localhost:5173`

## 🔐 Security

- JWT-based authentication.
- Password encryption.
- Private database credentials and JWT secrets are excluded from GitHub.

## 👩‍💻 Developer

**Amulya Y M**

- GitHub: [AmulyaYM](https://github.com/AmulyaYM)
- LinkedIn: [Amulya Y M](https://linkedin.com/in/amulya-y-m-73b11a385)

---

⭐ If you find this project interesting, feel free to explore the repository!