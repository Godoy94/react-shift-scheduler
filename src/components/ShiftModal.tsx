import { useState, type FormEvent } from 'react';
import type { Employee, Shift, ShiftType } from '../types';
import { SHIFT_LABELS, SHIFT_TEMPLATES } from '../data/shifts';
import { Modal } from './Modal';
import { WEEKDAY_LONG, durationMinutes, formatDayMonth, isValidTime, parseISODate, weekdayOf } from '../utils/time';

export interface ShiftModalProps {
  employee: Employee;
  date: string;
  /** Turnos já existentes nesta célula. */
  existing: Shift[];
  /** Turno em edição, se houver. */
  editing?: Shift;
  onSave: (shift: Omit<Shift, 'id'> & { id?: string }) => void;
  onDelete: (id: string) => void;
  onClose: () => void;
}

const TYPE_OPTIONS: ShiftType[] = ['manha', 'tarde', 'noite', 'comercial', 'personalizado', 'folga'];

function inferType(start: string, end: string): ShiftType {
  const match = SHIFT_TEMPLATES.find((t) => t.start === start && t.end === end && t.type !== 'folga');
  return match ? match.type : 'personalizado';
}

export function ShiftModal({ employee, date, existing, editing, onSave, onDelete, onClose }: ShiftModalProps) {
  const initial = editing ?? existing[0];
  const [selectedId, setSelectedId] = useState<string | undefined>(editing?.id ?? (existing.length === 1 ? existing[0].id : undefined));
  const [type, setType] = useState<ShiftType>(initial?.type ?? 'manha');
  const [start, setStart] = useState(initial?.start || '06:00');
  const [end, setEnd] = useState(initial?.end || '14:00');
  const [notes, setNotes] = useState(initial?.notes ?? '');
  const [error, setError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const loadShift = (shift: Shift | undefined) => {
    setSelectedId(shift?.id);
    setType(shift?.type ?? 'manha');
    setStart(shift?.start || '06:00');
    setEnd(shift?.end || '14:00');
    setNotes(shift?.notes ?? '');
    setError(null);
    setConfirmDelete(false);
  };

  const handleTypeChange = (next: ShiftType) => {
    setType(next);
    const template = SHIFT_TEMPLATES.find((t) => t.type === next);
    if (template && template.start) {
      setStart(template.start);
      setEnd(template.end);
    }
  };

  const handleTimeChange = (which: 'start' | 'end', value: string) => {
    const nextStart = which === 'start' ? value : start;
    const nextEnd = which === 'end' ? value : end;
    if (which === 'start') setStart(value);
    else setEnd(value);
    if (type !== 'folga') setType(inferType(nextStart, nextEnd));
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (type !== 'folga') {
      if (!isValidTime(start) || !isValidTime(end)) {
        setError('Informe horários de início e fim válidos.');
        return;
      }
      if (start === end) {
        setError('O horário de fim deve ser diferente do início.');
        return;
      }
    }
    onSave({
      id: selectedId,
      employeeId: employee.id,
      date,
      type,
      start: type === 'folga' ? '' : start,
      end: type === 'folga' ? '' : end,
      notes: notes.trim() || undefined,
    });
    onClose();
  };

  const dayLabel = `${WEEKDAY_LONG[weekdayOf(date)]}, ${formatDayMonth(date)}/${parseISODate(date).getFullYear()}`;
  const unavailable = employee.unavailableDays.includes(weekdayOf(date));
  const isEditing = Boolean(selectedId);

  return (
    <Modal title={isEditing ? 'Editar turno' : 'Adicionar turno'} onClose={onClose}>
      <p className="modal__subtitle">
        <strong>{employee.name}</strong> · {employee.role} · {dayLabel}
      </p>
      {unavailable && (
        <p className="alert alert--warning" role="note">
          Atenção: {employee.name} marcou este dia como indisponível.
        </p>
      )}

      {existing.length > 0 && (
        <fieldset className="shift-picker">
          <legend>Turnos neste dia</legend>
          {existing.map((s) => (
            <label key={s.id} className="radio-pill">
              <input
                type="radio"
                name="existing-shift"
                checked={selectedId === s.id}
                onChange={() => loadShift(s)}
              />
              {SHIFT_LABELS[s.type]}
              {s.type !== 'folga' && ` ${s.start}–${s.end}`}
            </label>
          ))}
          <label className="radio-pill">
            <input type="radio" name="existing-shift" checked={!selectedId} onChange={() => loadShift(undefined)} />
            + Novo turno
          </label>
        </fieldset>
      )}

      <form onSubmit={handleSubmit} noValidate>
        <div className="field">
          <label htmlFor="shift-type">Tipo de turno</label>
          <select id="shift-type" data-autofocus value={type} onChange={(e) => handleTypeChange(e.target.value as ShiftType)}>
            {TYPE_OPTIONS.map((t) => (
              <option key={t} value={t}>
                {SHIFT_LABELS[t]}
              </option>
            ))}
          </select>
        </div>

        {type !== 'folga' && (
          <div className="field-row">
            <div className="field">
              <label htmlFor="shift-start">Início</label>
              <input id="shift-start" type="time" value={start} onChange={(e) => handleTimeChange('start', e.target.value)} required />
            </div>
            <div className="field">
              <label htmlFor="shift-end">Fim</label>
              <input id="shift-end" type="time" value={end} onChange={(e) => handleTimeChange('end', e.target.value)} required />
            </div>
            <p className="field-hint">
              Duração:{' '}
              {isValidTime(start) && isValidTime(end) && start !== end
                ? `${(durationMinutes(start, end) / 60).toLocaleString('pt-BR')} h`
                : '—'}
              {isValidTime(start) && isValidTime(end) && end <= start && start !== end ? ' (termina no dia seguinte)' : ''}
            </p>
          </div>
        )}

        <div className="field">
          <label htmlFor="shift-notes">Observações</label>
          <textarea
            id="shift-notes"
            rows={2}
            maxLength={200}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Ex.: cobertura de férias, treinamento..."
          />
        </div>

        {error && (
          <p className="alert alert--error" role="alert">
            {error}
          </p>
        )}

        <div className="modal__actions">
          {isEditing && selectedId && (
            <button
              type="button"
              className="button button--danger"
              onClick={() => {
                if (confirmDelete) {
                  onDelete(selectedId);
                  onClose();
                } else {
                  setConfirmDelete(true);
                }
              }}
            >
              {confirmDelete ? 'Confirmar exclusão' : 'Excluir turno'}
            </button>
          )}
          <span className="spacer" />
          <button type="button" className="button" onClick={onClose}>
            Cancelar
          </button>
          <button type="submit" className="button button--primary">
            Salvar
          </button>
        </div>
      </form>
    </Modal>
  );
}
