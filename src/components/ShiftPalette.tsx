import { SHIFT_TEMPLATES } from '../data/shifts';

export function ShiftPalette() {
  return (
    <section className="palette no-print" aria-labelledby="palette-title">
      <h2 id="palette-title" className="palette__title">
        Modelos de turno
      </h2>
      <p className="palette__hint">Arraste um modelo para uma célula ou clique em uma célula para abrir o editor.</p>
      <ul className="palette__list">
        {SHIFT_TEMPLATES.map((t) => (
          <li key={t.type}>
            <span
              className={`chip chip--${t.type} chip--template`}
              draggable
              onDragStart={(e) => {
                e.dataTransfer.setData('application/x-escalacerta-template', t.type);
                e.dataTransfer.effectAllowed = 'copy';
              }}
            >
              <span className="chip__label">{t.label}</span>
              {t.start && (
                <span className="chip__time">
                  {t.start}–{t.end}
                </span>
              )}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
