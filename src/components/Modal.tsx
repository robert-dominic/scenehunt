import { useEffect, useRef, type ReactNode } from 'react';
import { X } from 'lucide-react';

interface ModalProps {
  title: string;
  onClose: () => void;
  className?: string;
  children: ReactNode;
}

/** Native dialog: focus trapping, Escape and focus return come from the browser. */
export function Modal({ title, onClose, className = 'max-w-lg', children }: ModalProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = dialog.current;
    el?.showModal();
    return () => el?.close();
  }, []);

  return (
    <dialog
      ref={dialog}
      aria-label={title}
      onCancel={onClose}
      onClick={(e) => { if (e.target === dialog.current) onClose(); }}
      className={`modal w-[calc(100%-1.5rem)] rounded-xl border border-line bg-surface p-0 ${className}`}
    >
      <div className="flex items-center justify-between gap-4 py-2 pr-2 pl-5">
        <h2 className="heading truncate py-1">{title}</h2>
        <button className="icon-btn hover:bg-raised" onClick={onClose} aria-label="Close"><X /></button>
      </div>
      {children}
    </dialog>
  );
}
