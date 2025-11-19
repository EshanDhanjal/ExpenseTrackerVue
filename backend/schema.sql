-- Schema for vue-project backend
-- Run this once against your Postgres database to create required tables.

-- Users table
CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  username VARCHAR(50) NOT NULL UNIQUE,
  password VARCHAR(255) NOT NULL,
  full_name VARCHAR(100) NOT NULL,
  email VARCHAR(100) NOT NULL UNIQUE
);

-- Expenses table
CREATE TABLE IF NOT EXISTS expenses (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expense_type VARCHAR(100) NOT NULL,
  amount NUMERIC(12,2) NOT NULL,
  description VARCHAR(280),
  month INTEGER NOT NULL,
  day INTEGER NOT NULL,
  year INTEGER NOT NULL
);

-- Helpful indexes
CREATE INDEX IF NOT EXISTS idx_expenses_user ON expenses(user_id);
CREATE INDEX IF NOT EXISTS idx_expenses_date ON expenses(year, month, day);
