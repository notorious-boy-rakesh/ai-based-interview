import axios from 'axios';

/**
 * Centralized API Client
 * Configured with Axios so replacing mock services with real REST API endpoints
 * requires only updating service adapters and setting VITE_API_BASE_URL.
 */
export const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || '/api/v1',
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

export const USE_MOCK_API = true;

/**
 * Simulates realistic network latency and optional simulated network errors
 * for testing loading states, error boundaries, and retry flows.
 */
export async function simulateApiCall(fn, { delayMs = 220, simulateFailure = false } = {}) {
  await new Promise((resolve) => setTimeout(resolve, delayMs));
  if (simulateFailure) {
    throw new Error('Simulated network error: unable to reach SkillNex demo service. Please retry.');
  }
  return fn();
}
