import axios from 'axios';

export const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || '/api/v1',
  timeout: 10000,
  headers: { 'Content-Type': 'application/json' },
});

export const USE_MOCK_SERVICES = true;

export async function simulateRequest<T>(
  resolver: () => T,
  options: { delayMs?: number; fail?: boolean } = {}
): Promise<T> {
  const { delayMs = 160, fail = false } = options;
  await new Promise((resolve) => setTimeout(resolve, delayMs));
  if (fail) {
    throw new Error('Simulated service interruption. Please retry.');
  }
  return resolver();
}
