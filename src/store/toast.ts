import { createStore } from './createStore';

export interface Toast {
  id: number;
  message: string;
  tone: 'default' | 'error';
  action?: { label: string; run: () => void };
}

let nextId = 1;
export const toastStore = createStore<Toast | null>(null);

export const dismissToast = (id: number) => {
  if (toastStore.get()?.id === id) toastStore.set(null);
};

/** Only one toast shows at a time; the newest replaces the last. */
export const toast = (message: string, options: Partial<Pick<Toast, 'tone' | 'action'>> = {}) =>
  toastStore.set({ id: nextId++, message, tone: 'default', ...options });
