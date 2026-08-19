# CID/GTF Investigation Database Website

A comprehensive investigative intelligence management system for the Los Santos Police Department's Criminal Investigations Division (CID) and Gang Task Force (GTF).

## Table of Contents

- [Project Overview](#project-overview)
- [Features](#features)
- [Tech Stack](#tech-stack)
- [Quick Start](#quick-start)
- [Project Structure](#project-structure)
- [Development](#development)
- [Documentation](#documentation)

## Project Overview

This is a full-stack web application designed to manage criminal investigations, personnel, evidence, intelligence, and more for CID/GTF operations. It features:

- 8 role-based permission levels
- Comprehensive case management
- Personnel tracking and training
- Confidential informant system
- Undercover operations management
- Interactive intelligence map
- Evidence chain of custody
- Complete audit logging

## Features

✅ **Public Website** - Welcome, FAQ, tip submission
✅ **Authentication** - Username/password with auto-generated usernames
✅ **Role-Based Access** - 8 permission levels (Public, Officer, Trainee, Member, Lead Agent, CID 01/02)
✅ **Case Management** - Create, assign, track cases
✅ **Personnel Management** - Track officers, training, competencies
✅ **Person Database** - Permanent records with affiliations
✅ **Organization Database** - Gang/criminal orgs with hierarchy
✅ **Intelligence Reports** - Classified with version history
✅ **CI System** - Secure confidential informant management
✅ **UC Operations** - Undercover alias and operation tracking
✅ **Interactive Map** - Multi-layer intelligence mapping
✅ **Evidence Management** - Chain of custody tracking
✅ **Advanced Search** - Global search with filtering
✅ **Audit Logging** - Complete activity tracking

## Tech Stack

- **Backend**: Node.js + Express.js
- **Database**: PostgreSQL
- **Frontend**: React + TypeScript
- **Styling**: Tailwind CSS + custom dark theme
- **Authentication**: JWT tokens + secure sessions

## Quick Start

### Prerequisites

- Node.js v18+
- PostgreSQL 12+
- Git

### Installation

```bash
# 1. Clone repository
git clone https://github.com/RustyCuffs/cid-gtf-website.git
cd cid-gtf-website

# 2. Install dependencies
cd backend && npm install && cd ..
cd frontend && npm install && cd ..

# 3. Configure environment
cp .env.example .env
# Edit .env with your database credentials

# 4. Setup database
cd backend
npm run migrate:up
npm run seed
cd ..

# 5. Start development
npm run dev
```

### Access

- **Public Site**: http://localhost:3000
- **Admin Panel**: http://localhost:3000/admin
- **API Docs**: http://localhost:5000/api/docs
- **Default Login**: Admin01 / ChangeMe123!

## Project Structure

```
cid-gtf-website/
├── backend/                 # Express server
│   ├── src/
│   │   ├── config/         # Configuration
│   │   ├── middleware/     # Express middleware
│   │   ├── routes/         # API routes
│   │   ├── controllers/    # Business logic
│   │   ├── services/       # Database services
│   │   ├── models/         # Database models
│   │   ├── auth/           # Authentication
│   │   ├── permissions/    # Permission system
│   │   ├── audit/          # Audit logging
│   │   └── app.js
│   ├── migrations/         # Database migrations
│   ├── seeds/              # Seed data
│   └── server.js
│
├── frontend/                # React application
│   ├── src/
│   │   ├── components/     # React components
│   │   ├── pages/          # Page components
│   │   ├── services/       # API services
│   │   ├── styles/         # Global styles
│   │   ├── types/          # TypeScript types
│   │   └── App.tsx
│   └── public/
│
└── docs/                    # Documentation
    ├── SETUP.md            # Setup guide
    ├── API.md              # API documentation
    ├── DATABASE.md         # Database schema
    └── PERMISSIONS.md      # Permission system
```

## Development

```bash
# Run development servers
npm run dev

# Run backend only
npm run dev:backend

# Run frontend only
npm run dev:frontend

# Run tests
npm test

# Build for production
npm run build
```

## Documentation

See the `docs/` folder for:
- **SETUP.md** - Detailed setup and troubleshooting
- **API.md** - Complete API documentation
- **DATABASE.md** - Database schema and relationships
- **PERMISSIONS.md** - Role and permission system guide

## Security

- Passwords hashed with bcrypt
- JWT tokens for authentication
- Secure session management
- Comprehensive audit logging
- Classification-based access control
- Separated CI and UC systems

## License

Internal LSPD Use Only

---

**Created**: 2026-08-19
