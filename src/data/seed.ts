import type { Employee, Shift, ShiftType } from '../types';
import { SHIFT_TEMPLATES } from './shifts';
import { addDays, startOfWeek, toISODate } from '../utils/time';

export const SEED_EMPLOYEES: Employee[] = [
  { id: 'emp-01', name: 'Ana Beatriz Souza', role: 'Atendente', department: 'Atendimento', weeklyHours: 44, hourlyRate: 16.5, unavailableDays: [0] },
  { id: 'emp-02', name: 'Bruno Carvalho', role: 'Atendente', department: 'Atendimento', weeklyHours: 44, hourlyRate: 16.5, unavailableDays: [1] },
  { id: 'emp-03', name: 'Camila Ferreira', role: 'Supervisora de Atendimento', department: 'Atendimento', weeklyHours: 40, hourlyRate: 24, unavailableDays: [6, 0] },
  { id: 'emp-04', name: 'Diego Almeida', role: 'Operador de Caixa', department: 'Operações/Caixa', weeklyHours: 44, hourlyRate: 17, unavailableDays: [2] },
  { id: 'emp-05', name: 'Eduarda Lima', role: 'Operadora de Caixa', department: 'Operações/Caixa', weeklyHours: 36, hourlyRate: 17, unavailableDays: [4] },
  { id: 'emp-06', name: 'Felipe Rocha', role: 'Fiscal de Caixa', department: 'Operações/Caixa', weeklyHours: 44, hourlyRate: 21, unavailableDays: [0] },
  { id: 'emp-07', name: 'Gabriela Martins', role: 'Estoquista', department: 'Logística/Estoque', weeklyHours: 44, hourlyRate: 18, unavailableDays: [3] },
  { id: 'emp-08', name: 'Henrique Oliveira', role: 'Conferente', department: 'Logística/Estoque', weeklyHours: 44, hourlyRate: 19.5, unavailableDays: [5] },
  { id: 'emp-09', name: 'Isabela Nogueira', role: 'Auxiliar de Logística', department: 'Logística/Estoque', weeklyHours: 30, hourlyRate: 15, unavailableDays: [6, 0] },
];

/**
 * Padrão semanal (segunda → domingo) por colaborador. Contém violações
 * propositais para demonstrar o motor de validação:
 * - Bruno: Noite na terça seguida de Manhã na quarta (descanso < 11h);
 * - Diego: Tarde extra no sábado, ultrapassando a carga contratual;
 * - Gabriela: escalada na quarta, dia em que está indisponível.
 */
const WEEKLY_PATTERN: Record<string, (ShiftType | null)[]> = {
  'emp-01': ['manha', 'manha', 'manha', 'manha', 'manha', 'manha', 'folga'],
  'emp-02': ['folga', 'noite', 'manha', 'tarde', 'tarde', 'tarde', 'tarde'],
  'emp-03': ['comercial', 'comercial', 'comercial', 'comercial', 'comercial', null, 'folga'],
  'emp-04': ['tarde', 'folga', 'tarde', 'tarde', 'tarde', 'tarde', 'tarde'],
  'emp-05': ['manha', 'manha', 'manha', 'folga', 'manha', null, 'folga'],
  'emp-06': ['noite', 'noite', 'noite', 'noite', 'noite', null, 'folga'],
  'emp-07': ['comercial', 'comercial', 'comercial', 'comercial', 'comercial', null, 'folga'],
  'emp-08': ['manha', 'manha', 'manha', 'manha', 'folga', 'manha', null],
  'emp-09': ['tarde', 'tarde', 'tarde', 'tarde', null, 'folga', 'folga'],
};

function buildWeek(weekStart: string, suffix: string): Shift[] {
  const shifts: Shift[] = [];
  for (const [employeeId, pattern] of Object.entries(WEEKLY_PATTERN)) {
    pattern.forEach((type, i) => {
      if (!type) return;
      const template = SHIFT_TEMPLATES.find((t) => t.type === type)!;
      shifts.push({
        id: `seed-${suffix}-${employeeId}-${i}`,
        employeeId,
        date: addDays(weekStart, i),
        type,
        start: template.start,
        end: template.end,
      });
    });
  }
  return shifts;
}

/** Escalas de exemplo para a semana anterior e a semana atual. */
export function buildSeedShifts(today: Date = new Date()): Shift[] {
  const current = startOfWeek(toISODate(today));
  return [...buildWeek(addDays(current, -7), 'ant'), ...buildWeek(current, 'atu')];
}
