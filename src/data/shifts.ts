import type { Department, Period, ShiftTemplate, ShiftType } from '../types';

export const SHIFT_TEMPLATES: ShiftTemplate[] = [
  { type: 'manha', label: 'Manhã', start: '06:00', end: '14:00' },
  { type: 'tarde', label: 'Tarde', start: '14:00', end: '22:00' },
  { type: 'noite', label: 'Noite', start: '22:00', end: '06:00' },
  { type: 'comercial', label: 'Comercial', start: '08:00', end: '17:00' },
  { type: 'folga', label: 'Folga', start: '', end: '' },
];

export const SHIFT_LABELS: Record<ShiftType, string> = {
  manha: 'Manhã',
  tarde: 'Tarde',
  noite: 'Noite',
  comercial: 'Comercial',
  folga: 'Folga',
  personalizado: 'Personalizado',
};

export const DEPARTMENTS: Department[] = ['Atendimento', 'Operações/Caixa', 'Logística/Estoque'];

export const PERIODS: Period[] = ['manha', 'tarde', 'noite'];

export const PERIOD_LABELS: Record<Period, string> = {
  manha: 'Manhã',
  tarde: 'Tarde',
  noite: 'Noite',
};

/** Janelas dos períodos de cobertura, em minutos desde 00:00 do dia (fim pode passar de 1440). */
export const PERIOD_WINDOWS: Record<Period, { start: number; end: number }> = {
  manha: { start: 6 * 60, end: 14 * 60 },
  tarde: { start: 14 * 60, end: 22 * 60 },
  noite: { start: 22 * 60, end: 30 * 60 },
};

/** Cobertura mínima de colaboradores por período, em cada dia da semana. */
export const MIN_COVERAGE: Record<Period, number> = {
  manha: 2,
  tarde: 2,
  noite: 1,
};

/** Descanso mínimo entre jornadas (CLT, art. 66), em horas. */
export const MIN_REST_HOURS = 11;
/** Limite semanal legal (CF, art. 7º, XIII), em horas. */
export const LEGAL_WEEKLY_LIMIT = 44;
export const OVERTIME_MULTIPLIER = 1.5;
export const NIGHT_DIFFERENTIAL = 0.2;
