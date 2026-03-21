# Enterprise Banking Application

A full-stack banking application with a production-style Spring Boot REST API and a React frontend, covering core banking operations — account management, fund transfers, and transaction history.

## Project Structure

```
banking-api/
├── src/                        ← Spring Boot backend source
│   └── main/
│       ├── java/com/banking/   ← Controllers, Services, Repositories, Security
│       └── resources/          ← application.properties
├── pom.xml
├── README.md
└── banking-frontend/           ← React frontend source
    ├── public/
    ├── src/
    │   ├── components/         ← Layout, Sidebar
    │   ├── context/            ← AuthContext (JWT state)
    │   ├── pages/              ← Auth, Dashboard, Accounts, Transactions, Admin
    │   └── services/           ← Axios API calls
    └── package.json
```

---

## Tech Stack

### Backend
- Java 17, Spring Boot 3.2.3
- Spring Security + JWT (stateless)
- Spring Data JPA / Hibernate
- MySQL 8+
- Jackson (JSON + XML content negotiation)
- Lombok

### Frontend
- React 18
- React Router v6
- Axios (API calls)
- React Hot Toast (notifications)
- Lucide React (icons)
- CSS Variables (dark theme)

---

## Backend Setup

### 1. Create MySQL Database
```sql
CREATE DATABASE banking_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

### 2. Configure credentials
Edit `src/main/resources/application.properties`:
```properties
spring.datasource.url=jdbc:mysql://localhost:3306/banking_db?useSSL=false&serverTimezone=UTC
spring.datasource.username=root
spring.datasource.password=your_password
```

### 3. Build & Run
```bash
mvn clean install
mvn spring-boot:run
```
The API starts at `http://localhost:8080`

---

## Frontend Setup

### 1. Navigate to the frontend folder
```bash
cd banking-frontend
```

### 2. Install dependencies
```bash
npm install
```

### 3. Start the development server
```bash
npm start
```
The app opens at `http://localhost:3000`

> Make sure the Spring Boot backend is running on port 8080 before starting the frontend.

---

## Frontend Pages

| Page | Route | Access | Description |
|------|-------|--------|-------------|
| Login | /login | Public | Sign in with JWT |
| Register | /register | Public | Create a new account |
| Dashboard | /dashboard | Auth | Balance overview, recent activity |
| Accounts | /accounts | Auth | Create, freeze, unfreeze, close accounts |
| Transactions | /transactions | Auth | Deposit, withdraw, transfer funds |
| History | /history | Auth | Paginated transaction history with filters |
| Admin Panel | /admin | Admin only | System-wide account management |

---

## API Endpoints

### Auth
| Method | Endpoint | Access |
|--------|----------|--------|
| POST | /api/v1/auth/register | Public |
| POST | /api/v1/auth/login | Public |

### Accounts
| Method | Endpoint | Access |
|--------|----------|--------|
| POST | /api/v1/accounts | CUSTOMER/ADMIN |
| GET | /api/v1/accounts | CUSTOMER/ADMIN |
| GET | /api/v1/accounts/{accountNumber} | CUSTOMER/ADMIN |
| PATCH | /api/v1/accounts/{accountNumber}/status | CUSTOMER/ADMIN |

### Transactions
| Method | Endpoint | Access |
|--------|----------|--------|
| POST | /api/v1/transactions/transfer | CUSTOMER/ADMIN |
| POST | /api/v1/transactions/accounts/{acct}/deposit | CUSTOMER/ADMIN |
| POST | /api/v1/transactions/accounts/{acct}/withdraw | CUSTOMER/ADMIN |
| GET | /api/v1/transactions/accounts/{acct}/history | CUSTOMER/ADMIN |
| GET | /api/v1/transactions/my | CUSTOMER/ADMIN |

### Admin
| Method | Endpoint | Access |
|--------|----------|--------|
| GET | /api/v1/admin/accounts | ADMIN only |
| GET | /api/v1/admin/accounts/user/{userId} | ADMIN only |
| PATCH | /api/v1/admin/accounts/{acct}/freeze | ADMIN only |

---

## Content Negotiation

All endpoints support both JSON and XML. Use the `Accept` header:
```
Accept: application/json   → JSON response
Accept: application/xml    → XML response
```

---

## Authentication

```bash
# Register
curl -X POST http://localhost:8080/api/v1/auth/register \
  -H "Content-Type: application/json" \
  -d '{"username":"john","password":"pass12345","email":"john@bank.com","fullName":"John Doe"}'

# Login → get token
curl -X POST http://localhost:8080/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username":"john","password":"pass12345"}'

# Use token
curl -H "Authorization: Bearer <token>" http://localhost:8080/api/v1/accounts
```

---

## Architecture

```
React Frontend (port 3000)
        ↓  HTTP / REST
Spring Boot Backend (port 8080)
        ↓
Controller → Service → Repository → MySQL DB
```

- **Controller**: HTTP handling, input validation, response mapping
- **Service**: Business logic, @Transactional boundaries
- **Repository**: JPA interfaces, custom JPQL queries
- **Entity**: JPA-mapped domain objects
- **Security**: JWT filter chain, RBAC via Spring Security
- **Frontend**: React SPA with protected routes, JWT stored in localStorage
