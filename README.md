# FleetDocs

FleetDocs is a compliance document management web application for small transport and logistics businesses in India. It tracks compliance documents (RC, insurance, PUC, permits, driving licences, GST, etc.) for vehicles, drivers, and companies, and sends alerts before documents expire.

## Tech Stack
- **Backend (`/backend`)**: Java 17 LTS, Spring Boot 3.x, Maven, Spring Data JPA, Spring Security, Flyway, PostgreSQL
- **Frontend (`/frontend`)**: React 18+, TypeScript, Vite, Tailwind CSS, shadcn/ui, React Router, TanStack Query, React Hook Form + Zod

## Prerequisites
- Java 17 LTS
- Maven 3.9+
- Node.js 20+ and npm
- PostgreSQL 16+ running locally

## Environment Setup
1. Copy `backend/.env.example` to `backend/.env` and fill in your local PostgreSQL, JWT, mail, storage, and dev seed credentials.
2. Copy `frontend/.env.example` to `frontend/.env` and set `VITE_API_BASE_URL` (e.g. `http://localhost:8080`).

## Running Locally

### Backend
```bash
cd backend
mvn spring-boot:run -Dspring-boot.run.profiles=dev
```

### Frontend
```bash
cd frontend
npm install
npm run dev
```

## Running All Tests
From the repository root:
```powershell
./test-all.ps1
```
