import { cleanup } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import 'fake-indexeddb/auto';
import { afterEach } from 'vitest';

let nextObjectUrl = 0;

Object.defineProperty(URL, 'createObjectURL', {
  configurable: true,
  value: () => `blob:vitest-${++nextObjectUrl}`,
});

Object.defineProperty(URL, 'revokeObjectURL', {
  configurable: true,
  value: () => undefined,
});

afterEach(() => {
  cleanup();
});
