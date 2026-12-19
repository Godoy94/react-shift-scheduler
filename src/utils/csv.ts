import type { Employee, Shift } from '../types';
import { SHIFT_LABELS } from '../data/shifts';
import { weeklyHours } from './schedule';
import { WEEKDAY_SHORT, formatDayMonth, weekdayOf, weekDays } from './time';

export const CSV_SEPARATOR = ';';

export function escapeCsv(value: string | number): string {
  const text = String(value);
  if (/[";\n\r]/.test(text)) return `"${text.replace(/"/g, '""')}"`;
  return text;
}

function cellText(shifts: Shift[]): string {
  if (shifts.length === 0) return '';
  return shifts
    .map((s) => {
      if (s.type === 'folga') return 'Folga';
      const label = s.type === 'personalizado' ? '' : `${SHIFT_LABELS[s.type]} `;
      return `${label}${s.start}-${s.end}`;
    })
    .join(' / ');
}

/** Gera o CSV (separador ";", compatível com Excel em pt-BR) da escala semanal. */
export function buildScheduleCsv(employees: Employee[], shifts: Shift[], weekStart: string): string {
  const days = weekDays(weekStart);
  const header = [
    'Colaborador',
    'Cargo',
    'Departamento',
    ...days.map((d) => `${WEEKDAY_SHORT[weekdayOf(d)]} ${formatDayMonth(d)}`),
    'Horas planejadas',
    'Horas contratadas',
  ];
  const rows = employees.map((emp) => [
    emp.name,
    emp.role,
    emp.department,
    ...days.map((d) => cellText(shifts.filter((s) => s.employeeId === emp.id && s.date === d))),
    weeklyHours(shifts, emp.id, weekStart).toLocaleString('pt-BR', { maximumFractionDigits: 2 }),
    emp.weeklyHours.toLocaleString('pt-BR'),
  ]);
  return [header, ...rows].map((row) => row.map(escapeCsv).join(CSV_SEPARATOR)).join('\r\n');
}

export function downloadCsv(filename: string, content: string): void {
  // BOM para que o Excel reconheça UTF-8
  const blob = new Blob(['\uFEFF', content], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}
