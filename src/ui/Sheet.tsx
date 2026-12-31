import { useLayoutEffect, useRef, type ReactNode } from 'react';
import { t } from '../i18n';

/** A panel from the bottom edge. Closed with its button, Esc or a tap outside it. */
export function Sheet({ label, onClose, children }: { label: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const d = ref.current!;
    if (!d.open) d.showModal();
    d.focus();  // otherwise the first button inside gets the focus ring
  }, []);
  return (
    <dialog className="sheet" aria-label={label} tabIndex={-1} ref={ref} onClose={onClose} onClick={(e) => { if (e.target === ref.current) ref.current.close(); }}>
      <div className="sheet-body">
        {children}
        <button className="secondary" onClick={() => ref.current!.close()}>{t.done}</button>
      </div>
    </dialog>
  );
}
