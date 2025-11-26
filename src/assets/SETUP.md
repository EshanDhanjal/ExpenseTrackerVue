# Setup Instructions

## Prerequisites

1. Install [Node.js 18+](https://nodejs.org/) (includes npm)
2. Get database credentials from team (DATABASE_URL, JWT_SECRET)
3. Install git(https://git-scm.com/install/ or winget install --id Git.Git -e --source winget if on windows)

## Installation Steps

### 1. Clone/copy the repository

```bash
cd path/to/vue-project
```

### 2. Install frontend dependencies

```bash
npm install
```

### 3. Install backend dependencies

```bash
cd backend
npm install
cd ..
```

### 4. Configure environment variables

Create `backend/.env`:

```env
DATABASE_URL=postgres://USER:PASSWORD@HOST/DB?sslmode=require
JWT_SECRET=your-secret-key-here
MIN_PASSWORD_LENGTH=8
```

### 5. Run the application

```bash
npm run dev:full
```

Frontend: http://localhost:5173  
Backend: http://localhost:5000
