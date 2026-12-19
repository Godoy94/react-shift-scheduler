import { describe, expect, it } from 'vitest';
import type { Employee, Shift, ShiftType } from '../types';
import {
  clearWeek,
  computeCoverage,
  copyPreviousWeek,
  employeeCost,
  findOverlaps,
  findOvertime,
  findRestViolations,
  findUnavailableAssignments,
  flaggedShiftIds,
  hoursByDay,
  metricsByDepartment,
  nightMinutes,
  shiftHours,
  summarizeWeek,
  validateWeek,
  weeklyHours,
} from './schedule';
import { addDays } from './time';

const WEEK = '2026-12-14'; // segunda-feira

const emp = (over: Partial<Employee> = {}): Employee => ({
  id: 'e1',
  name: 'Ana',
  role: 'Atendente',
  department: 'Atendimento',
  weeklyHours: 44,
  hourlyRate: 20,
  unavailableDays: [],
  ...over,
});

let seq = 0;
const shift = (employeeId: string, date: string, type: ShiftType, start: string, end: string): Shift => ({
  id: `s${++seq}`,
  employeeId,
  date,
  type,
  start,
  end,
});

const day = (i: number) => addDays(WEEK, i);

describe('horas e adicional noturno', () => {
  it('conta horas de folga como zero', () => {
    expect(shiftHours(shift('e1', day(0), 'folga', '', ''))).toBe(0);
  });

  it('calcula minutos noturnos (22:00–05:00)', () => {
    expect(nightMinutes(shift('e1', day(0), 'noite', '22:00', '06:00'))).toBe(7 * 60);
    expect(nightMinutes(shift('e1', day(0), 'manha', '06:00', '14:00'))).toBe(0);
    expect(nightMinutes(shift('e1', day(0), 'tarde', '14:00', '22:00'))).toBe(0);
    expect(nightMinutes(shift('e1', day(0), 'personalizado', '04:00', '12:00'))).toBe(60);
    expect(nightMinutes(shift('e1', day(0), 'personalizado', '20:00', '23:30'))).toBe(90);
    expect(nightMinutes(shift('e1', day(0), 'folga', '', ''))).toBe(0);
  });

  it('soma as horas semanais apenas da semana informada', () => {
    const shifts = [
      shift('e1', day(0), 'manha', '06:00', '14:00'),
      shift('e1', day(1), 'comercial', '08:00', '17:00'),
      shift('e1', day(2), 'folga', '', ''),
      shift('e1', addDays(WEEK, -3), 'manha', '06:00', '14:00'),
      shift('e2', day(0), 'manha', '06:00', '14:00'),
    ];
    expect(weeklyHours(shifts, 'e1', WEEK)).toBe(17);
  });
});

describe('interjornada (descanso mínimo de 11 h)', () => {
  it('detecta noite seguida de manhã', () => {
    const shifts = [shift('e1', day(0), 'noite', '22:00', '06:00'), shift('e1', day(1), 'manha', '06:00', '14:00')];
    const issues = findRestViolations(shifts, [emp()]);
    expect(issues).toHaveLength(1);
    expect(issues[0].type).toBe('interjornada');
    expect(issues[0].message).toContain('0 h');
  });

  it('aceita exatamente 11 horas de descanso', () => {
    const shifts = [shift('e1', day(0), 'tarde', '14:00', '22:00'), shift('e1', day(1), 'personalizado', '09:00', '17:00')];
    expect(findRestViolations(shifts, [emp()])).toHaveLength(0);
  });

  it('detecta descanso de 10 horas', () => {
    const shifts = [shift('e1', day(0), 'tarde', '14:00', '22:00'), shift('e1', day(1), 'comercial', '08:00', '17:00')];
    expect(findRestViolations(shifts, [emp()])).toHaveLength(1);
  });

  it('não compara colaboradores diferentes nem acusa sobreposição como interjornada', () => {
    const shifts = [
      shift('e1', day(0), 'noite', '22:00', '06:00'),
      shift('e2', day(1), 'manha', '06:00', '14:00'),
      shift('e1', day(3), 'manha', '06:00', '14:00'),
      shift('e1', day(3), 'tarde', '10:00', '18:00'),
    ];
    expect(findRestViolations(shifts, [emp(), emp({ id: 'e2', name: 'Bruno' })])).toHaveLength(0);
  });
});

describe('sobreposição', () => {
  it('detecta dois turnos sobrepostos no mesmo dia', () => {
    const shifts = [shift('e1', day(0), 'manha', '06:00', '14:00'), shift('e1', day(0), 'tarde', '12:00', '20:00')];
    const issues = findOverlaps(shifts, [emp()]);
    expect(issues).toHaveLength(1);
    expect(issues[0].severity).toBe('error');
  });

  it('detecta sobreposição de turno noturno com a manhã seguinte', () => {
    const shifts = [shift('e1', day(0), 'noite', '22:00', '06:00'), shift('e1', day(1), 'personalizado', '05:00', '10:00')];
    expect(findOverlaps(shifts, [emp()])).toHaveLength(1);
  });

  it('turnos consecutivos que apenas se encostam não se sobrepõem', () => {
    const shifts = [shift('e1', day(0), 'manha', '06:00', '14:00'), shift('e1', day(0), 'tarde', '14:00', '22:00')];
    expect(findOverlaps(shifts, [emp()])).toHaveLength(0);
  });
});

describe('indisponibilidade', () => {
  it('detecta turno em dia indisponível, mas ignora folga', () => {
    const ana = emp({ unavailableDays: [3] }); // quarta
    const shifts = [shift('e1', day(2), 'comercial', '08:00', '17:00'), shift('e1', day(2), 'folga', '', '')];
    const issues = findUnavailableAssignments(shifts, [ana]);
    expect(issues).toHaveLength(1);
    expect(issues[0].type).toBe('indisponivel');
  });
});

describe('horas extras e limite de 44 h', () => {
  const weekOf = (count: number, type: ShiftType = 'manha', start = '06:00', end = '14:00') =>
    Array.from({ length: count }, (_, i) => shift('e1', day(i), type, start, end));

  it('alerta quando ultrapassa a carga contratual', () => {
    const issues = findOvertime(weekOf(5), [emp({ weeklyHours: 36 })], WEEK);
    expect(issues).toHaveLength(1);
    expect(issues[0].type).toBe('hora-extra');
    expect(issues[0].severity).toBe('warning');
  });

  it('marca como erro quando ultrapassa 44 h semanais', () => {
    const issues = findOvertime(weekOf(6), [emp()], WEEK);
    expect(issues).toHaveLength(1);
    expect(issues[0].type).toBe('limite-44h');
    expect(issues[0].severity).toBe('error');
  });

  it('não alerta dentro da carga', () => {
    expect(findOvertime(weekOf(5), [emp()], WEEK)).toHaveLength(0);
  });
});

describe('cobertura', () => {
  it('conta colaboradores por período e sinaliza lacunas', () => {
    const shifts = [
      shift('e1', day(0), 'manha', '06:00', '14:00'),
      shift('e2', day(0), 'comercial', '08:00', '17:00'),
      shift('e3', day(0), 'noite', '22:00', '06:00'),
      shift('e4', day(0), 'folga', '', ''),
    ];
    const cov = computeCoverage(shifts, WEEK);
    expect(cov).toHaveLength(21);
    const monday = (p: string) => cov.find((c) => c.date === day(0) && c.period === p)!;
    expect(monday('manha')).toMatchObject({ assigned: 2, required: 2, ok: true });
    // comercial (08–17) cobre só 3 h da tarde, menos da metade da janela
    expect(monday('tarde')).toMatchObject({ assigned: 0, ok: false });
    expect(monday('noite')).toMatchObject({ assigned: 1, ok: true });
  });

  it('gera alertas de cobertura insuficiente', () => {
    const issues = validateWeek([], [emp()], WEEK);
    expect(issues.filter((i) => i.type === 'cobertura')).toHaveLength(21);
  });
});

describe('validateWeek e sinalização', () => {
  it('considera o domingo anterior para descanso na virada da semana', () => {
    const shifts = [
      shift('e1', addDays(WEEK, -1), 'noite', '22:00', '06:00'),
      shift('e1', day(0), 'manha', '06:00', '14:00'),
    ];
    const issues = validateWeek(shifts, [emp()], WEEK).filter((i) => i.type === 'interjornada');
    expect(issues).toHaveLength(1);
  });

  it('mapeia turnos sinalizados priorizando erros', () => {
    const a = shift('e1', day(0), 'noite', '22:00', '06:00');
    const b = shift('e1', day(1), 'manha', '06:00', '14:00');
    const flags = flaggedShiftIds(findRestViolations([a, b], [emp()]));
    expect(flags.get(a.id)).toBe('error');
    expect(flags.get(b.id)).toBe('error');
  });
});

describe('custos', () => {
  it('calcula custo base, horas extras (50%) e adicional noturno (20%)', () => {
    const ana = emp({ weeklyHours: 36, hourlyRate: 10 });
    const shifts = [
      ...Array.from({ length: 4 }, (_, i) => shift('e1', day(i), 'manha', '06:00', '14:00')), // 32 h
      shift('e1', day(4), 'noite', '22:00', '06:00'), // 8 h, 7 h noturnas
    ];
    const cost = employeeCost(ana, shifts, WEEK);
    expect(cost.plannedHours).toBe(40);
    expect(cost.overtimeHours).toBe(4);
    expect(cost.nightHours).toBe(7);
    expect(cost.baseCost).toBe(360);
    expect(cost.overtimeCost).toBe(60);
    expect(cost.nightCost).toBeCloseTo(14);
    expect(cost.totalCost).toBeCloseTo(434);
  });

  it('resume a semana e agrupa por departamento e dia', () => {
    const employees = [emp(), emp({ id: 'e2', name: 'Bruno', department: 'Operações/Caixa', hourlyRate: 10 })];
    const shifts = [shift('e1', day(0), 'manha', '06:00', '14:00'), shift('e2', day(0), 'tarde', '14:00', '22:00')];
    const summary = summarizeWeek(employees, shifts, WEEK);
    expect(summary.plannedHours).toBe(16);
    expect(summary.contractedHours).toBe(88);
    expect(summary.totalCost).toBe(8 * 20 + 8 * 10);
    const dept = metricsByDepartment(employees, shifts, WEEK);
    expect(dept).toEqual([
      { label: 'Atendimento', hours: 8, cost: 160 },
      { label: 'Operações/Caixa', hours: 8, cost: 80 },
    ]);
    expect(hoursByDay(shifts, WEEK)[0].hours).toBe(16);
  });
});

describe('ações da semana', () => {
  it('copia a semana anterior preservando o dia da semana e substituindo a atual', () => {
    const prev = [shift('e1', addDays(WEEK, -7), 'manha', '06:00', '14:00'), shift('e1', addDays(WEEK, -6), 'tarde', '14:00', '22:00')];
    const current = [shift('e1', day(3), 'noite', '22:00', '06:00')];
    const result = copyPreviousWeek([...prev, ...current], WEEK);
    expect(result).toHaveLength(4);
    const copied = result.filter((s) => s.date >= WEEK);
    expect(copied.map((s) => s.date).sort()).toEqual([day(0), day(1)]);
    expect(new Set(result.map((s) => s.id)).size).toBe(4);
  });

  it('limpa apenas a semana atual', () => {
    const shifts = [shift('e1', day(0), 'manha', '06:00', '14:00'), shift('e1', addDays(WEEK, 7), 'manha', '06:00', '14:00')];
    const result = clearWeek(shifts, WEEK);
    expect(result).toHaveLength(1);
    expect(result[0].date).toBe(addDays(WEEK, 7));
  });
});
