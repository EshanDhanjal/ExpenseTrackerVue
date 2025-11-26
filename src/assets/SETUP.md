# Setup Instructions

## Prerequisites

1. Install [Node.js 18+](https://nodejs.org/) (includes npm)
2. Get database credentials from team (DATABASE_URL, JWT_SECRET)
3. Install git(https://git-scm.com/install/ or winget install --id Git.Git -e --source winget if on windows)
4. GitHub repo link: https://github.com/zostenberg/vue-project
5. If execution policy issues are encountered(Windows): https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.core/about/about_execution_policies?view=powershell-7.5

## Installation Steps

### 1. Clone/copy the repository

```bash
git clone https://github.com/zostenberg/vue-project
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

### 4. Configure environment variables(should be unnecessary)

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
