import '@testing-library/jest-dom/vitest';
import { vi } from 'vitest';

// Ensure localStorage is cleanly available under Node 26 + jsdom
const memStorage = new Map<string, string>();
const mockLocalStorage = {
  getItem: (key: string) => memStorage.get(key) ?? null,
  setItem: (key: string, val: string) => {
    memStorage.set(key, String(val));
  },
  removeItem: (key: string) => {
    memStorage.delete(key);
  },
  clear: () => memStorage.clear(),
  key: (idx: number) => Array.from(memStorage.keys())[idx] ?? null,
  get length() {
    return memStorage.size;
  },
};

Object.defineProperty(window, 'localStorage', {
  value: mockLocalStorage,
  configurable: true,
});

// Mock HTMLCanvasElement.getContext for Aurora / colorExtractor in jsdom
Object.defineProperty(HTMLCanvasElement.prototype, 'getContext', {
  value: vi.fn(() => ({
    fillStyle: '',
    fillRect: vi.fn(),
    setTransform: vi.fn(),
    createRadialGradient: vi.fn(() => ({
      addColorStop: vi.fn(),
    })),
    drawImage: vi.fn(),
    getImageData: vi.fn(() => ({ data: new Uint8ClampedArray(40 * 40 * 4) })),
    globalCompositeOperation: 'source-over',
  })),
});

Object.defineProperty(window, 'matchMedia', {
  writable: true,
  value: vi.fn().mockImplementation((query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  })),
});
