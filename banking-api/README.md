# Enterprise Banking REST API

A production-style Spring Boot REST API for core banking operations.

## Tech Stack
- Java 17, Spring Boot 3.2.3
- Spring Security + JWT (stateless)
- Spring Data JPA / Hibernate
- MySQL 8+
- Jackson (JSON + XML content negotiation)

## Setup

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

## Content Negotiation
All endpoints support both JSON and XML. Use the `Accept` header:
```
Accept: application/json   → JSON response
Accept: application/xml    → XML response
```

## Authentication
```bash
# Register
curl -X POST http://localhost:8080/api/v1/auth/register \
  -H "Content-Type: application/json" \
  -d '{"username":"john","password":"pass123","email":"john@bank.com","fullName":"John Doe"}'

# Login → get token
curl -X POST http://localhost:8080/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username":"john","password":"pass123"}'

# Use token
curl -H "Authorization: Bearer <token>" http://localhost:8080/api/v1/accounts
```

## Architecture
```
Controller → Service → Repository → Entity/DB
```
- **Controller**: HTTP handling, input validation, response mapping
- **Service**: Business logic, @Transactional boundaries
- **Repository**: JPA interfaces, custom JPQL queries
- **Entity**: JPA-mapped domain objects
- **Security**: JWT filter chain, RBAC via Spring Security
