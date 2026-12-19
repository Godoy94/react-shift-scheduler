import type { Shift } from '../types';
import { SHIFT_LABELS } from '../data/shifts';

interface ShiftChipProps {
  shift: Shift;
  flag?: 'error' | 'warning';
  onClick?: () => void;
  draggable?: boolean;
  ariaLabel?: string;
}

export function ShiftChip({ shift, flag, onClick, draggable = true, ariaLabel }: ShiftChipProps) {
  const isOff = shift.type === 'folga';
  const label = SHIFT_LABELS[shift.type];
  return (
    <button
      type="button"
      className={`chip chip--${shift.type}${flag ? ` chip--flag-${flag}` : ''}`}
      draggable={draggable}
      onDragStart={(e) => {
        e.dataTransfer.setData('application/x-escalacerta-shift', shift.id);
        e.dataTransfer.effectAllowed = 'move';
      }}
      onClick={(e) => {
        e.stopPropagation();
        onClick?.();
      }}
      aria-label={ariaLabel}
      title={shift.notes || undefined}
    >
      <span className="chip__label">
        {flag && (
          <span className="chip__flag" aria-hidden="true">
            ⚠
          </span>
        )}
        {label}
      </span>
      {!isOff && (
        <span className="chip__time">
          {shift.start}–{shift.end}
        </span>
      )}
      {shift.notes && (
        <span className="chip__note" aria-hidden="true">
          ✎
        </span>
      )}
    </button>
  );
}
