export const STORAGE_KEYS = {
  employees: 'escalacerta:employees',
  shifts: 'escalacerta:shifts',
  theme: 'escalacerta:theme',
} as const;

export function loadFromStorage<T>(key: string, fallback: T, validate?: (value: unknown) => value is T): T {
  try {
    const raw = localStorage.getItem(key);
    if (raw === null) return fallback;
    const parsed: unknown = JSON.parse(raw);
    if (validate && !validate(parsed)) return fallback;
    return parsed as T;
  } catch {
    return fallback;
  }
}

export function saveToStorage(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // armazenamento indisponível (modo privado, cota excedida): segue apenas em memória
  }
}

export const isArray: (value: unknown) => value is unknown[] = Array.isArray;
