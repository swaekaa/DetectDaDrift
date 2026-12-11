# DetectDaDrift (DriftDetect)

An Infrastructure Configuration Drift Detection and Monitoring Platform built with the MERN stack (MongoDB, Express, React, Node.js).

DriftDetect compares **desired** and **observed** infrastructure configuration snapshots deterministically, classifies security and operational risk with explainable rules, and tracks scan and configuration history over time.

> **Current Status:** Repository initialization (monorepo foundation, Express health API, and React + Tailwind SaaS shell). Core modules (authentication, project management, HCL parsing, drift engine, and scan workflows) are scheduled in subsequent tasks.

## Tech Stack

- **Frontend:** React, Vite, Tailwind CSS, React Router, Axios, Lucide React
- **Backend:** Node.js (ES Modules), Express, Mongoose, Helmet, CORS, Morgan, dotenv
- **Database:** MongoDB Atlas (via Mongoose)

## Project Structure

```text
DetectDaDrift/
├── client/          # React + Vite + Tailwind frontend
├── server/          # Express + Mongoose backend
├── docs/            # Architecture, API, and Code0 usage documentation
├── .env.example     # Environment variable placeholders
├── .gitignore
└── package.json     # Root workspace orchestration scripts
```

## Quick Start

### 1. Install Dependencies

```bash
npm run install:all
```

### 2. Configure Environment Variables

Copy `.env.example` values into `server/.env` (and `client/.env` if overriding defaults):

- `PORT` (default: `5000`)
- `CLIENT_URL` (default: `http://localhost:5173`)
- `MONGODB_URI` (optional during initial boot; API starts and reports database unavailable if omitted)

### 3. Run Development Servers

```bash
npm run dev
```

- **Frontend:** http://localhost:5173
- **Backend:** http://localhost:5000
- **Health Check:** `GET http://localhost:5000/api/health`

