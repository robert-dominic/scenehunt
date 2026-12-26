import { createStore } from './createStore';

export interface Toast {
  id: number;
  message: string;
  tone: 'default' | 'error';
  action?: { label: string; run: () => void };
}

const DURATION = 4000;
let nextId = 1;
export const toastStore = createStore<Toast | null>(null);
let timer: ReturnType<typeof setTimeout> | undefined;

export const dismissToast = () => {
  clearTimeout(timer);
  toastStore.set(null);
};

/** Only one toast shows at a time; the newest replaces the last. */
export function toast(message: string, options: Partial<Pick<Toast, 'tone' | 'action'>> = {}) {
  clearTimeout(timer);
  toastStore.set({ id: nextId++, message, tone: 'default', ...options });
  timer = setTimeout(dismissToast, options.action ? DURATION * 1.75 : DURATION);
}
