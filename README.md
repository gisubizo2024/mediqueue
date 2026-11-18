# MediQueue — Clinic Appointment and Queue Management Platform

A web-based clinic appointment and queue management platform built for the DSE
(Digital Skills for Employability) project assignment.

## Project Structure

```
mediqueue/
├── frontend/   # React + TypeScript + Tailwind CSS (Vite)
├── backend/    # Node.js + Express + TypeScript (Prisma + MySQL)
└── README.md
```

## Recommended Technologies

- UI/UX: Figma
- Frontend: React, TypeScript, Tailwind CSS, shadcn/ui
- Backend: Node.js, Express
- Database: MySQL
- ORM: Prisma (optional)
- Testing: Vitest, React Testing Library, Supertest
- Version control: Git and GitHub

## Getting Started

### Backend

```bash
cd backend
cp .env.example .env
npm install
npx prisma generate
npx prisma migrate dev
npm run dev
```

The API runs on http://localhost:4000 by default. Health check: GET /api/health

### API Documentation (Swagger)

Interactive API documentation and testing UI is available at:

- Swagger UI: http://localhost:4000/api-docs
- OpenAPI JSON: http://localhost:4000/api-docs.json

All new endpoints must be documented with `@openapi` JSDoc comments in the route
files so they appear in Swagger. Developers should use the Swagger UI to test
and document API changes before merging.

### Frontend

```bash
cd frontend
npm install
npm run dev
```

The frontend runs on http://localhost:5173 and proxies `/api` requests to the backend.

## Scripts

### Backend
- `npm run dev` — start dev server with hot reload
- `npm run build` — compile TypeScript
- `npm start` — run compiled server
- `npm test` — run tests
- `npm run prisma:migrate` — run database migrations

### Frontend
- `npm run dev` — start Vite dev server
- `npm run build` — type-check and build
- `npm run preview` — preview production build

## Notes

- All patient records used in development and demonstrations must be fictional.
- MediQueue is a scheduling and queue management application, not a medical
  records, diagnosis, prescription, or clinical decision-making system.
