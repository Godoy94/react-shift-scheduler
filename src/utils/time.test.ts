import { describe, expect, it } from 'vitest';
import {
  addDays,
  durationMinutes,
  formatCurrency,
  formatWeekRange,
  isValidISODate,
  isValidTime,
  normalizeText,
  startOfWeek,
  weekDays,
  weekdayOf,
} from './time';

describe('datas', () => {
  it('encontra a segunda-feira da semana', () => {
    expect(startOfWeek('2026-12-19')).toBe('2026-12-14'); // sábado
    expect(startOfWeek('2026-12-14')).toBe('2026-12-14'); // segunda
    expect(startOfWeek('2026-12-20')).toBe('2026-12-14'); // domingo
  });

  it('soma dias atravessando mês e ano', () => {
    expect(addDays('2026-12-28', 7)).toBe('2027-01-04');
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28');
  });

  it('lista os 7 dias da semana', () => {
    const days = weekDays('2026-12-14');
    expect(days).toHaveLength(7);
    expect(days[6]).toBe('2026-12-20');
    expect(weekdayOf(days[0])).toBe(1);
    expect(weekdayOf(days[6])).toBe(0);
  });

  it('valida datas ISO', () => {
    expect(isValidISODate('2026-12-14')).toBe(true);
    expect(isValidISODate('2026-02-30')).toBe(false);
    expect(isValidISODate('14/12/2026')).toBe(false);
    expect(isValidISODate(null)).toBe(false);
  });

  it('formata o intervalo da semana em português', () => {
    expect(formatWeekRange('2026-12-14')).toBe('14 – 20 dez de 2026');
    expect(formatWeekRange('2026-11-30')).toBe('30 nov – 6 dez de 2026');
  });
});

describe('horários', () => {
  it('valida o formato HH:mm', () => {
    expect(isValidTime('06:00')).toBe(true);
    expect(isValidTime('23:59')).toBe(true);
    expect(isValidTime('24:00')).toBe(false);
    expect(isValidTime('6:00')).toBe(false);
  });

  it('calcula duração inclusive em turnos que cruzam a meia-noite', () => {
    expect(durationMinutes('06:00', '14:00')).toBe(480);
    expect(durationMinutes('08:00', '17:00')).toBe(540);
    expect(durationMinutes('22:00', '06:00')).toBe(480);
    expect(durationMinutes('23:30', '00:30')).toBe(60);
  });
});

describe('formatação', () => {
  it('formata moeda em reais', () => {
    expect(formatCurrency(1234.5).replace(/\u00a0/g, ' ')).toBe('R$ 1.234,50');
  });

  it('normaliza texto para busca', () => {
    expect(normalizeText('  Gabriéla ')).toBe('gabriela');
  });
});
