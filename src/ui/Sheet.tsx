import { useLayoutEffect, useRef, type ReactNode } from 'react';
import { t } from '../i18n';

interface Props { label: string; className?: string; onClose: () => void; /** The button the sheet is for, always in sight at the lower edge. */ action?: ReactNode; children: ReactNode }

/** A panel from the bottom edge, with its title and a cross in the same place in all of them. Esc and a tap outside close it too. */
export function Sheet({ label, className = '', onClose, action, children }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const d = ref.current!;
    if (!d.open) d.showModal();
    d.focus();  // otherwise the first button inside gets the focus ring
    d.scrollTop = 0;  // and may already have been scrolled to
    // Slides up only once it has been drawn: on a phone drawing took the first steps of the slide
    let frame = requestAnimationFrame(() => { frame = requestAnimationFrame(() => d.classList.add('drawn')); });
    return () => cancelAnimationFrame(frame);
  }, []);
  return (
    <dialog className={`sheet ${className}`} aria-label={label} tabIndex={-1} ref={ref} onClose={onClose} onClick={(e) => { if (e.target === ref.current) ref.current.close(); }}>
      <div className="sheet-body">
        <div className="sheet-head"><h2>{label}</h2><button className="round-btn" onClick={() => ref.current!.close()} aria-label={t.close}>✕</button></div>
        {children}
        {action && <div className="sheet-foot">{action}</div>}
      </div>
    </dialog>
  );
}
