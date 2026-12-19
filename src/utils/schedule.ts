import type {
  CoverageCell,
  Employee,
  Period,
  ScheduleIssue,
  Shift,
} from '../types';
import {
  LEGAL_WEEKLY_LIMIT,
  MIN_COVERAGE,
  MIN_REST_HOURS,
  NIGHT_DIFFERENTIAL,
  OVERTIME_MULTIPLIER,
  PERIOD_WINDOWS,
  PERIODS,
  SHIFT_LABELS,
} from '../data/shifts';
import {
  MINUTES_PER_DAY,
  WEEKDAY_LONG,
  addDays,
  diffDays,
  durationMinutes,
  timeToMinutes,
  weekdayOf,
  weekDays,
} from './time';

export interface Interval {
  start: number;
  end: number;
}

export function isWorkingShift(shift: Shift): boolean {
  return shift.type !== 'folga' && Boolean(shift.start) && Boolean(shift.end);
}

/**
 * Intervalo absoluto do turno em minutos desde 00:00 da data de referência.
 * Turnos que cruzam a meia-noite terminam no dia seguinte.
 */
export function shiftInterval(shift: Shift, referenceDate: string): Interval {
  const dayOffset = diffDays(referenceDate, shift.date) * MINUTES_PER_DAY;
  const start = dayOffset + timeToMinutes(shift.start);
  return { start, end: start + durationMinutes(shift.start, shift.end) };
}

export function shiftHours(shift: Shift): number {
  return isWorkingShift(shift) ? durationMinutes(shift.start, shift.end) / 60 : 0;
}

export function overlapMinutes(a: Interval, b: Interval): number {
  return Math.max(0, Math.min(a.end, b.end) - Math.max(a.start, b.start));
}

/** Turnos de trabalho de um colaborador em ordem cronológica. */
export function employeeShifts(shifts: Shift[], employeeId: string): Shift[] {
  return shifts
    .filter((s) => s.employeeId === employeeId && isWorkingShift(s))
    .sort((a, b) => (a.date + a.start).localeCompare(b.date + b.start));
}

export function shiftsInWeek(shifts: Shift[], weekStart: string): Shift[] {
  const end = addDays(weekStart, 6);
  return shifts.filter((s) => s.date >= weekStart && s.date <= end);
}

/** Horas planejadas (turnos de trabalho) de um colaborador na semana. */
export function weeklyHours(shifts: Shift[], employeeId: string, weekStart: string): number {
  return shiftsInWeek(shifts, weekStart)
    .filter((s) => s.employeeId === employeeId)
    .reduce((sum, s) => sum + shiftHours(s), 0);
}

/**
 * Minutos do turno que caem no período noturno legal (22:00–05:00),
 * somando as janelas do dia anterior, do próprio dia e do dia seguinte.
 */
export function nightMinutes(shift: Shift): number {
  if (!isWorkingShift(shift)) return 0;
  const interval = shiftInterval(shift, shift.date);
  let total = 0;
  for (const day of [-1, 0, 1]) {
    const base = day * MINUTES_PER_DAY;
    total += overlapMinutes(interval, { start: base, end: base + 5 * 60 });
    total += overlapMinutes(interval, { start: base + 22 * 60, end: base + MINUTES_PER_DAY });
  }
  return total;
}

// ---------- Validação ----------

export function findOverlaps(shifts: Shift[], employees: Employee[]): ScheduleIssue[] {
  const issues: ScheduleIssue[] = [];
  for (const emp of employees) {
    const list = employeeShifts(shifts, emp.id);
    for (let i = 0; i < list.length; i++) {
      for (let j = i + 1; j < list.length; j++) {
        const a = shiftInterval(list[i], list[i].date);
        const b = shiftInterval(list[j], list[i].date);
        if (b.start >= a.end) break;
        if (overlapMinutes(a, b) > 0) {
          issues.push({
            id: `sobreposicao-${list[i].id}-${list[j].id}`,
            type: 'sobreposicao',
            severity: 'error',
            employeeId: emp.id,
            shiftIds: [list[i].id, list[j].id],
            date: list[j].date,
            message: `${emp.name}: turnos sobrepostos (${SHIFT_LABELS[list[i].type]} e ${SHIFT_LABELS[list[j].type]}).`,
          });
        }
      }
    }
  }
  return issues;
}

export function findRestViolations(shifts: Shift[], employees: Employee[]): ScheduleIssue[] {
  const issues: ScheduleIssue[] = [];
  const minRest = MIN_REST_HOURS * 60;
  for (const emp of employees) {
    const list = employeeShifts(shifts, emp.id);
    for (let i = 1; i < list.length; i++) {
      const prev = list[i - 1];
      const curr = list[i];
      const prevEnd = shiftInterval(prev, prev.date).end;
      const currStart = shiftInterval(curr, prev.date).start;
      const rest = currStart - prevEnd;
      if (rest >= 0 && rest < minRest) {
        const hours = Math.round((rest / 60) * 10) / 10;
        issues.push({
          id: `interjornada-${prev.id}-${curr.id}`,
          type: 'interjornada',
          severity: 'error',
          employeeId: emp.id,
          shiftIds: [prev.id, curr.id],
          date: curr.date,
          message: `${emp.name}: apenas ${hours.toLocaleString('pt-BR')} h de descanso entre jornadas (mínimo ${MIN_REST_HOURS} h).`,
        });
      }
    }
  }
  return issues;
}

export function findUnavailableAssignments(shifts: Shift[], employees: Employee[]): ScheduleIssue[] {
  const issues: ScheduleIssue[] = [];
  const byId = new Map(employees.map((e) => [e.id, e]));
  for (const shift of shifts) {
    const emp = byId.get(shift.employeeId);
    if (!emp || !isWorkingShift(shift)) continue;
    const wd = weekdayOf(shift.date);
    if (emp.unavailableDays.includes(wd)) {
      issues.push({
        id: `indisponivel-${shift.id}`,
        type: 'indisponivel',
        severity: 'error',
        employeeId: emp.id,
        shiftIds: [shift.id],
        date: shift.date,
        message: `${emp.name} está indisponível (${WEEKDAY_LONG[wd].toLowerCase()}).`,
      });
    }
  }
  return issues;
}

export function findOvertime(shifts: Shift[], employees: Employee[], weekStart: string): ScheduleIssue[] {
  const issues: ScheduleIssue[] = [];
  for (const emp of employees) {
    const hours = weeklyHours(shifts, emp.id, weekStart);
    const limit = Math.min(emp.weeklyHours, LEGAL_WEEKLY_LIMIT);
    const fmt = (h: number) => (Math.round(h * 100) / 100).toLocaleString('pt-BR');
    if (hours > LEGAL_WEEKLY_LIMIT) {
      issues.push({
        id: `limite-44h-${emp.id}-${weekStart}`,
        type: 'limite-44h',
        severity: 'error',
        employeeId: emp.id,
        shiftIds: [],
        date: weekStart,
        message: `${emp.name}: ${fmt(hours)} h na semana, acima do limite legal de ${LEGAL_WEEKLY_LIMIT} h.`,
      });
    } else if (hours > limit) {
      issues.push({
        id: `hora-extra-${emp.id}-${weekStart}`,
        type: 'hora-extra',
        severity: 'warning',
        employeeId: emp.id,
        shiftIds: [],
        date: weekStart,
        message: `${emp.name}: ${fmt(hours)} h planejadas para ${fmt(emp.weeklyHours)} h contratadas (${fmt(hours - limit)} h extras).`,
      });
    }
  }
  return issues;
}

function periodCoverage(
  shifts: Shift[],
  date: string,
  period: Period,
): number {
  const window = PERIOD_WINDOWS[period];
  const windowInterval = { start: window.start, end: window.end };
  const windowSize = window.end - window.start;
  const covered = new Set<string>();
  for (const shift of shifts) {
    if (!isWorkingShift(shift)) continue;
    // considera o dia e o anterior (turno noturno iniciado no dia anterior)
    if (shift.date !== date && shift.date !== addDays(date, -1)) continue;
    const interval = shiftInterval(shift, date);
    if (overlapMinutes(interval, windowInterval) >= windowSize / 2) covered.add(shift.employeeId);
  }
  return covered.size;
}

/** Cobertura por dia e período da semana. */
export function computeCoverage(
  shifts: Shift[],
  weekStart: string,
  minCoverage: Record<Period, number> = MIN_COVERAGE,
): CoverageCell[] {
  const cells: CoverageCell[] = [];
  for (const date of weekDays(weekStart)) {
    for (const period of PERIODS) {
      const assigned = periodCoverage(shifts, date, period);
      const required = minCoverage[period];
      cells.push({ date, period, assigned, required, ok: assigned >= required });
    }
  }
  return cells;
}

export function findCoverageGaps(coverage: CoverageCell[]): ScheduleIssue[] {
  const labels: Record<Period, string> = { manha: 'manhã', tarde: 'tarde', noite: 'noite' };
  return coverage
    .filter((c) => !c.ok)
    .map((c) => ({
      id: `cobertura-${c.date}-${c.period}`,
      type: 'cobertura' as const,
      severity: 'warning' as const,
      shiftIds: [],
      date: c.date,
      message: `Cobertura insuficiente no período da ${labels[c.period]}: ${c.assigned} de ${c.required} colaboradores.`,
    }));
}

/** Executa todas as regras para a semana informada. */
export function validateWeek(shifts: Shift[], employees: Employee[], weekStart: string): ScheduleIssue[] {
  // inclui o domingo anterior para checar descanso/sobreposição na virada da semana
  const context = shifts.filter(
    (s) => s.date >= addDays(weekStart, -1) && s.date <= addDays(weekStart, 7),
  );
  const weekIds = new Set(shiftsInWeek(shifts, weekStart).map((s) => s.id));
  const inWeek = (issue: ScheduleIssue) =>
    issue.shiftIds.length === 0 || issue.shiftIds.some((id) => weekIds.has(id));

  return [
    ...findOverlaps(context, employees).filter(inWeek),
    ...findRestViolations(context, employees).filter(inWeek),
    ...findUnavailableAssignments(shiftsInWeek(shifts, weekStart), employees),
    ...findOvertime(shifts, employees, weekStart),
    ...findCoverageGaps(computeCoverage(shifts, weekStart)),
  ];
}

/** IDs de turnos envolvidos em algum problema. */
export function flaggedShiftIds(issues: ScheduleIssue[]): Map<string, ScheduleIssue['severity']> {
  const map = new Map<string, ScheduleIssue['severity']>();
  for (const issue of issues) {
    for (const id of issue.shiftIds) {
      if (issue.severity === 'error' || !map.has(id)) map.set(id, issue.severity);
    }
  }
  return map;
}

// ---------- Custos ----------

export interface EmployeeCost {
  employeeId: string;
  plannedHours: number;
  contractedHours: number;
  regularHours: number;
  overtimeHours: number;
  nightHours: number;
  baseCost: number;
  overtimeCost: number;
  nightCost: number;
  totalCost: number;
}

export function employeeCost(emp: Employee, shifts: Shift[], weekStart: string): EmployeeCost {
  const mine = shiftsInWeek(shifts, weekStart).filter((s) => s.employeeId === emp.id);
  const plannedHours = mine.reduce((sum, s) => sum + shiftHours(s), 0);
  const limit = Math.min(emp.weeklyHours, LEGAL_WEEKLY_LIMIT);
  const regularHours = Math.min(plannedHours, limit);
  const overtimeHours = Math.max(0, plannedHours - limit);
  const nightHours = mine.reduce((sum, s) => sum + nightMinutes(s), 0) / 60;
  const baseCost = regularHours * emp.hourlyRate;
  const overtimeCost = overtimeHours * emp.hourlyRate * OVERTIME_MULTIPLIER;
  const nightCost = nightHours * emp.hourlyRate * NIGHT_DIFFERENTIAL;
  return {
    employeeId: emp.id,
    plannedHours,
    contractedHours: emp.weeklyHours,
    regularHours,
    overtimeHours,
    nightHours,
    baseCost,
    overtimeCost,
    nightCost,
    totalCost: baseCost + overtimeCost + nightCost,
  };
}

export interface WeekSummary {
  plannedHours: number;
  contractedHours: number;
  overtimeHours: number;
  nightHours: number;
  totalCost: number;
  byEmployee: EmployeeCost[];
}

export function summarizeWeek(employees: Employee[], shifts: Shift[], weekStart: string): WeekSummary {
  const byEmployee = employees.map((e) => employeeCost(e, shifts, weekStart));
  const sum = (pick: (c: EmployeeCost) => number) => byEmployee.reduce((acc, c) => acc + pick(c), 0);
  return {
    plannedHours: sum((c) => c.plannedHours),
    contractedHours: sum((c) => c.contractedHours),
    overtimeHours: sum((c) => c.overtimeHours),
    nightHours: sum((c) => c.nightHours),
    totalCost: sum((c) => c.totalCost),
    byEmployee,
  };
}

export interface GroupMetric {
  label: string;
  hours: number;
  cost: number;
}

export function metricsByDepartment(employees: Employee[], shifts: Shift[], weekStart: string): GroupMetric[] {
  const costs = new Map(employees.map((e) => [e.id, employeeCost(e, shifts, weekStart)]));
  const groups = new Map<string, GroupMetric>();
  for (const emp of employees) {
    const g = groups.get(emp.department) ?? { label: emp.department, hours: 0, cost: 0 };
    const c = costs.get(emp.id)!;
    g.hours += c.plannedHours;
    g.cost += c.totalCost;
    groups.set(emp.department, g);
  }
  return [...groups.values()];
}

/** Horas planejadas por dia. Um turno noturno conta no dia em que começa. */
export function hoursByDay(shifts: Shift[], weekStart: string, employeeIds?: Set<string>): GroupMetric[] {
  return weekDays(weekStart).map((date) => ({
    label: date,
    hours: shifts
      .filter((s) => s.date === date && (!employeeIds || employeeIds.has(s.employeeId)))
      .reduce((sum, s) => sum + shiftHours(s), 0),
    cost: 0,
  }));
}

// ---------- Ações de escala ----------

let counter = 0;
export function createId(prefix = 'shift'): string {
  counter += 1;
  return `${prefix}-${Date.now().toString(36)}-${counter.toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

/** Copia os turnos da semana anterior para a semana atual, preservando o dia da semana. */
export function copyPreviousWeek(shifts: Shift[], weekStart: string): Shift[] {
  const previousStart = addDays(weekStart, -7);
  const previous = shiftsInWeek(shifts, previousStart);
  const kept = shifts.filter((s) => !(s.date >= weekStart && s.date <= addDays(weekStart, 6)));
  const copied = previous.map((s) => ({ ...s, id: createId('copy'), date: addDays(s.date, 7) }));
  return [...kept, ...copied];
}

export function clearWeek(shifts: Shift[], weekStart: string): Shift[] {
  const end = addDays(weekStart, 6);
  return shifts.filter((s) => s.date < weekStart || s.date > end);
}
