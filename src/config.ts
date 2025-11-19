// Global frontend config sourced from Vite env with sensible defaults
export const MIN_PASSWORD_LENGTH: number = Number((import.meta as unknown as { env?: Record<string, string> }).env?.VITE_MIN_PASSWORD_LENGTH) || 8;
export const API_BASE_URL: string = (import.meta as unknown as { env?: Record<string, string> }).env?.VITE_BACKEND_URL || 'http://localhost:5000/api';
