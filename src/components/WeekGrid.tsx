import { useState, type DragEvent, type KeyboardEvent } from 'react';
import type { CoverageCell, Employee, Shift, ShiftType } from '../types';
import { PERIOD_LABELS, PERIODS, SHIFT_TEMPLATES } from '../data/shifts';
import { ShiftChip } from './ShiftChip';
import { WEEKDAY_SHORT, formatDayMonth, formatHours, weekdayOf, weekDays } from '../utils/time';
import { weeklyHours } from '../utils/schedule';

export interface CellTarget {
  employeeId: string;
  date: string;
}

interface WeekGridProps {
  employees: Employee[];
  shifts: Shift[];
  weekStart: string;
  coverage: CoverageCell[];
  flags: Map<string, 'error' | 'warning'>;
  today: string;
  onOpenCell: (target: CellTarget, shift?: Shift) => void;
  onDropTemplate: (target: CellTarget, type: ShiftType) => void;
  onMoveShift: (shiftId: string, target: CellTarget) => void;
}

const cellKey = (employeeId: string, date: string) => `${employeeId}|${date}`;

export function WeekGrid({
  employees,
  shifts,
  weekStart,
  coverage,
  flags,
  today,
  onOpenCell,
  onDropTemplate,
  onMoveShift,
}: WeekGridProps) {
  const days = weekDays(weekStart);
  const [dragOver, setDragOver] = useState<string | null>(null);

  const handleDrop = (event: DragEvent, target: CellTarget) => {
    event.preventDefault();
    setDragOver(null);
    const shiftId = event.dataTransfer.getData('application/x-escalacerta-shift');
    if (shiftId) {
      onMoveShift(shiftId, target);
      return;
    }
    const template = event.dataTransfer.getData('application/x-escalacerta-template') as ShiftType;
    if (template && SHIFT_TEMPLATES.some((t) => t.type === template)) onDropTemplate(target, template);
  };

  const handleCellKey = (event: KeyboardEvent<HTMLTableCellElement>, target: CellTarget) => {
    if (event.target !== event.currentTarget) return;
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      onOpenCell(target);
    }
  };

  if (employees.length === 0) {
    return <p className="empty-state">Nenhum colaborador encontrado com os filtros atuais.</p>;
  }

  return (
    <div className="grid-wrapper">
      <table className="week-grid">
        <caption className="sr-only">
          Grade semanal de escalas: colaboradores nas linhas e dias da semana nas colunas. Use Tab para navegar e Enter
          para editar uma célula.
        </caption>
        <thead>
          <tr>
            <th scope="col" className="week-grid__employee-col">
              Colaborador
            </th>
            {days.map((d) => (
              <th key={d} scope="col" className={d === today ? 'is-today' : undefined}>
                <span className="day-name">{WEEKDAY_SHORT[weekdayOf(d)]}</span>
                <span className="day-date">{formatDayMonth(d)}</span>
              </th>
            ))}
            <th scope="col" className="week-grid__hours-col">
              Horas
            </th>
          </tr>
          <tr className="coverage-row">
            <th scope="row">
              Cobertura
              <span className="coverage-row__hint">mín. por período</span>
            </th>
            {days.map((d) => (
              <td key={d}>
                <ul className="coverage-list" aria-label={`Cobertura de ${WEEKDAY_SHORT[weekdayOf(d)]} ${formatDayMonth(d)}`}>
                  {PERIODS.map((p) => {
                    const cell = coverage.find((c) => c.date === d && c.period === p);
                    if (!cell) return null;
                    return (
                      <li
                        key={p}
                        className={`coverage-pill ${cell.ok ? 'coverage-pill--ok' : 'coverage-pill--gap'}`}
                        title={`${PERIOD_LABELS[p]}: ${cell.assigned} de ${cell.required} necessários`}
                      >
                        <span aria-hidden="true">{PERIOD_LABELS[p].charAt(0)}</span>
                        <span aria-hidden="true">
                          {cell.assigned}/{cell.required}
                        </span>
                        <span className="sr-only">
                          {PERIOD_LABELS[p]}: {cell.assigned} de {cell.required} colaboradores
                          {cell.ok ? '' : ', cobertura insuficiente'}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              </td>
            ))}
            <td />
          </tr>
        </thead>
        <tbody>
          {employees.map((emp) => {
            const hours = weeklyHours(shifts, emp.id, weekStart);
            const limit = Math.min(emp.weeklyHours, 44);
            return (
              <tr key={emp.id}>
                <th scope="row" className="employee-cell">
                  <span className="employee-cell__name">{emp.name}</span>
                  <span className="employee-cell__meta">
                    {emp.role} · {emp.department}
                  </span>
                </th>
                {days.map((d) => {
                  const cellShifts = shifts.filter((s) => s.employeeId === emp.id && s.date === d);
                  const key = cellKey(emp.id, d);
                  const target = { employeeId: emp.id, date: d };
                  const unavailable = emp.unavailableDays.includes(weekdayOf(d));
                  const dayLabel = `${WEEKDAY_SHORT[weekdayOf(d)]} ${formatDayMonth(d)}`;
                  return (
                    <td
                      key={d}
                      tabIndex={0}
                      className={`day-cell${unavailable ? ' day-cell--unavailable' : ''}${
                        dragOver === key ? ' day-cell--dragover' : ''
                      }${d === today ? ' is-today' : ''}`}
                      aria-label={`${emp.name}, ${dayLabel}: ${
                        cellShifts.length === 0
                          ? 'sem turno'
                          : cellShifts
                              .map((s) => (s.type === 'folga' ? 'folga' : `${s.start} às ${s.end}`))
                              .join(', ')
                      }${unavailable ? ', dia indisponível' : ''}. Pressione Enter para editar.`}
                      onClick={() => onOpenCell(target, cellShifts.length === 1 ? cellShifts[0] : undefined)}
                      onKeyDown={(e) => handleCellKey(e, target)}
                      onDragOver={(e) => {
                        e.preventDefault();
                        e.dataTransfer.dropEffect = 'move';
                        if (dragOver !== key) setDragOver(key);
                      }}
                      onDragLeave={() => setDragOver((cur) => (cur === key ? null : cur))}
                      onDrop={(e) => handleDrop(e, target)}
                    >
                      {unavailable && cellShifts.length === 0 && (
                        <span className="day-cell__unavailable-label" aria-hidden="true">
                          Indisponível
                        </span>
                      )}
                      {cellShifts.map((s) => (
                        <ShiftChip
                          key={s.id}
                          shift={s}
                          flag={flags.get(s.id)}
                          onClick={() => onOpenCell(target, s)}
                          ariaLabel={`Editar turno de ${emp.name} em ${dayLabel}`}
                        />
                      ))}
                    </td>
                  );
                })}
                <td className={`hours-cell${hours > limit ? ' hours-cell--over' : ''}`}>
                  <strong>{formatHours(hours)}</strong>
                  <span>/ {emp.weeklyHours} h</span>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
