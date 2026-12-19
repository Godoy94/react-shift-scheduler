import { describe, expect, it } from 'vitest';
import type { Employee, Shift } from '../types';
import { buildScheduleCsv, escapeCsv } from './csv';

const employees: Employee[] = [
  { id: 'e1', name: 'Ana; Souza', role: 'Atendente', department: 'Atendimento', weeklyHours: 44, hourlyRate: 16, unavailableDays: [] },
];
const shifts: Shift[] = [
  { id: 's1', employeeId: 'e1', date: '2026-12-14', type: 'manha', start: '06:00', end: '14:00' },
  { id: 's2', employeeId: 'e1', date: '2026-12-15', type: 'noite', start: '22:00', end: '06:00' },
  { id: 's3', employeeId: 'e1', date: '2026-12-20', type: 'folga', start: '', end: '' },
];

describe('CSV', () => {
  it('escapa valores com separador, aspas e quebras de linha', () => {
    expect(escapeCsv('simples')).toBe('simples');
    expect(escapeCsv('a;b')).toBe('"a;b"');
    expect(escapeCsv('diz "oi"')).toBe('"diz ""oi"""');
  });

  it('gera cabeçalho e linhas da escala semanal', () => {
    const csv = buildScheduleCsv(employees, shifts, '2026-12-14');
    const lines = csv.split('\r\n');
    expect(lines).toHaveLength(2);
    expect(lines[0]).toBe('Colaborador;Cargo;Departamento;Seg 14/12;Ter 15/12;Qua 16/12;Qui 17/12;Sex 18/12;Sáb 19/12;Dom 20/12;Horas planejadas;Horas contratadas');
    expect(lines[1]).toBe('"Ana; Souza";Atendente;Atendimento;Manhã 06:00-14:00;Noite 22:00-06:00;;;;;Folga;16;44');
  });
});
