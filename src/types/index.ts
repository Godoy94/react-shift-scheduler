export type Weekday = 0 | 1 | 2 | 3 | 4 | 5 | 6; // 0 = domingo ... 6 = sábado (Date.getDay)

export type Department = 'Atendimento' | 'Operações/Caixa' | 'Logística/Estoque';

export type ShiftType = 'manha' | 'tarde' | 'noite' | 'comercial' | 'folga' | 'personalizado';

export interface Employee {
  id: string;
  name: string;
  role: string;
  department: Department;
  /** Carga horária semanal contratual, em horas. */
  weeklyHours: number;
  /** Valor da hora em reais. */
  hourlyRate: number;
  /** Dias da semana em que o colaborador não pode ser escalado. */
  unavailableDays: Weekday[];
}

export interface Shift {
  id: string;
  employeeId: string;
  /** Data (YYYY-MM-DD) em que o turno começa. */
  date: string;
  type: ShiftType;
  /** "HH:mm" */
  start: string;
  /** "HH:mm" — se menor ou igual ao início, o turno termina no dia seguinte. */
  end: string;
  notes?: string;
}

export interface ShiftTemplate {
  type: ShiftType;
  label: string;
  start: string;
  end: string;
}

export type Period = 'manha' | 'tarde' | 'noite';

export type IssueSeverity = 'error' | 'warning';

export type IssueType =
  | 'interjornada'
  | 'sobreposicao'
  | 'indisponivel'
  | 'hora-extra'
  | 'limite-44h'
  | 'cobertura';

export interface ScheduleIssue {
  id: string;
  type: IssueType;
  severity: IssueSeverity;
  message: string;
  employeeId?: string;
  shiftIds: string[];
  date?: string;
}

export interface CoverageCell {
  date: string;
  period: Period;
  assigned: number;
  required: number;
  ok: boolean;
}
