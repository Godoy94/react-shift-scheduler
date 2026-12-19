import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useApp } from '../hooks/useApp';
import { WeekGrid, type CellTarget } from '../components/WeekGrid';
import { ShiftPalette } from '../components/ShiftPalette';
import { ShiftModal } from '../components/ShiftModal';
import { IssuesPanel } from '../components/IssuesPanel';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { DEPARTMENTS, SHIFT_TEMPLATES } from '../data/shifts';
import type { Department, Shift, ShiftType } from '../types';
import {
  addDays,
  formatWeekRange,
  isValidISODate,
  normalizeText,
  startOfWeek,
  toISODate,
} from '../utils/time';
import { computeCoverage, flaggedShiftIds, shiftsInWeek, validateWeek } from '../utils/schedule';
import { buildScheduleCsv, downloadCsv } from '../utils/csv';

interface EditorState extends CellTarget {
  shift?: Shift;
}

export function SchedulePage() {
  const { employees, shifts, upsertShift, removeShift, moveShift, copyFromPreviousWeek, clearCurrentWeek } = useApp();
  const [params, setParams] = useSearchParams();
  const today = toISODate(new Date());
  const currentWeek = startOfWeek(today);

  const weekParam = params.get('semana');
  const weekStart = isValidISODate(weekParam) ? startOfWeek(weekParam) : currentWeek;
  const department = params.get('departamento') ?? '';
  const role = params.get('cargo') ?? '';
  const search = params.get('busca') ?? '';

  const [editor, setEditor] = useState<EditorState | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const updateParam = (key: string, value: string) => {
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        if (value) next.set(key, value);
        else next.delete(key);
        return next;
      },
      { replace: true },
    );
  };

  const setWeek = (week: string) => updateParam('semana', week === currentWeek ? '' : week);

  const roles = useMemo(() => {
    const pool = department ? employees.filter((e) => e.department === department) : employees;
    return [...new Set(pool.map((e) => e.role))].sort((a, b) => a.localeCompare(b, 'pt-BR'));
  }, [employees, department]);

  const filteredEmployees = useMemo(() => {
    const term = normalizeText(search);
    return employees.filter(
      (e) =>
        (!department || e.department === department) &&
        (!role || e.role === role) &&
        (!term || normalizeText(e.name).includes(term)),
    );
  }, [employees, department, role, search]);

  const issues = useMemo(() => validateWeek(shifts, employees, weekStart), [shifts, employees, weekStart]);
  const coverage = useMemo(() => computeCoverage(shifts, weekStart), [shifts, weekStart]);
  const flags = useMemo(() => flaggedShiftIds(issues), [issues]);
  const weekShiftCount = shiftsInWeek(shifts, weekStart).length;

  const handleDropTemplate = (target: CellTarget, type: ShiftType) => {
    const template = SHIFT_TEMPLATES.find((t) => t.type === type)!;
    upsertShift({ ...target, type, start: template.start, end: template.end });
    setNotice(`Turno ${template.label} atribuído.`);
  };

  const handleMove = (shiftId: string, target: CellTarget) => {
    const shift = shifts.find((s) => s.id === shiftId);
    if (!shift || (shift.employeeId === target.employeeId && shift.date === target.date)) return;
    moveShift(shiftId, target.employeeId, target.date);
    setNotice('Turno movido.');
  };

  const handleCopy = () => {
    const previousCount = shiftsInWeek(shifts, addDays(weekStart, -7)).length;
    if (previousCount === 0) {
      setNotice('A semana anterior não possui turnos para copiar.');
      return;
    }
    copyFromPreviousWeek(weekStart);
    setNotice(`${previousCount} turnos copiados da semana anterior.`);
  };

  const handleExport = () => {
    const csv = buildScheduleCsv(filteredEmployees, shifts, weekStart);
    downloadCsv(`escala-${weekStart}.csv`, csv);
    setNotice('Escala exportada em CSV.');
  };

  const editorEmployee = editor ? employees.find((e) => e.id === editor.employeeId) : undefined;

  return (
    <>
      <div className="page-header">
        <div>
          <h1>Grade semanal de escalas</h1>
          <p className="page-header__subtitle">Planeje os turnos da equipe e acompanhe as regras da CLT em tempo real.</p>
        </div>
        <div className="week-nav no-print" role="group" aria-label="Seleção de semana">
          <button type="button" className="button" onClick={() => setWeek(addDays(weekStart, -7))} aria-label="Semana anterior">
            ‹ Anterior
          </button>
          <button
            type="button"
            className="button"
            onClick={() => setWeek(currentWeek)}
            aria-pressed={weekStart === currentWeek}
            disabled={weekStart === currentWeek}
          >
            Semana atual
          </button>
          <button type="button" className="button" onClick={() => setWeek(addDays(weekStart, 7))} aria-label="Próxima semana">
            Próxima ›
          </button>
        </div>
      </div>

      <p className="week-label" aria-live="polite">
        Semana de <strong>{formatWeekRange(weekStart)}</strong>
        {weekStart === currentWeek && <span className="badge badge--info">atual</span>}
      </p>
      <p className="print-only print-title">EscalaCerta — Escala da semana de {formatWeekRange(weekStart)}</p>

      <div className="toolbar no-print">
        <div className="filters" role="search" aria-label="Filtros da escala">
          <div className="field field--inline">
            <label htmlFor="filter-search">Buscar colaborador</label>
            <input
              id="filter-search"
              type="search"
              value={search}
              placeholder="Nome do colaborador"
              onChange={(e) => updateParam('busca', e.target.value)}
            />
          </div>
          <div className="field field--inline">
            <label htmlFor="filter-department">Departamento</label>
            <select
              id="filter-department"
              value={department}
              onChange={(e) => {
                const value = e.target.value as Department | '';
                setParams(
                  (prev) => {
                    const next = new URLSearchParams(prev);
                    if (value) next.set('departamento', value);
                    else next.delete('departamento');
                    next.delete('cargo');
                    return next;
                  },
                  { replace: true },
                );
              }}
            >
              <option value="">Todos</option>
              {DEPARTMENTS.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>
          <div className="field field--inline">
            <label htmlFor="filter-role">Cargo</label>
            <select id="filter-role" value={role} onChange={(e) => updateParam('cargo', e.target.value)}>
              <option value="">Todos</option>
              {roles.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </div>
          {(department || role || search) && (
            <button
              type="button"
              className="button button--ghost"
              onClick={() =>
                setParams(
                  (prev) => {
                    const next = new URLSearchParams(prev);
                    next.delete('departamento');
                    next.delete('cargo');
                    next.delete('busca');
                    return next;
                  },
                  { replace: true },
                )
              }
            >
              Limpar filtros
            </button>
          )}
        </div>
        <div className="actions" role="group" aria-label="Ações da escala">
          <button type="button" className="button" onClick={handleCopy}>
            Copiar semana anterior
          </button>
          <button type="button" className="button" onClick={() => setConfirmClear(true)} disabled={weekShiftCount === 0}>
            Limpar semana
          </button>
          <button type="button" className="button" onClick={handleExport}>
            Exportar CSV
          </button>
          <button type="button" className="button" onClick={() => window.print()}>
            Imprimir
          </button>
        </div>
      </div>

      <p className="sr-only" role="status" aria-live="polite">
        {notice}
      </p>
      {notice && (
        <p className="toast no-print" aria-hidden="true">
          {notice}
          <button type="button" className="icon-button" onClick={() => setNotice(null)} aria-label="Dispensar aviso">
            ×
          </button>
        </p>
      )}

      <ShiftPalette />

      <WeekGrid
        employees={filteredEmployees}
        shifts={shifts}
        weekStart={weekStart}
        coverage={coverage}
        flags={flags}
        today={today}
        onOpenCell={(target, shift) => setEditor({ ...target, shift })}
        onDropTemplate={handleDropTemplate}
        onMoveShift={handleMove}
      />

      <IssuesPanel issues={issues} employees={filteredEmployees} />

      {editor && editorEmployee && (
        <ShiftModal
          key={`${editor.employeeId}-${editor.date}-${editor.shift?.id ?? 'novo'}`}
          employee={editorEmployee}
          date={editor.date}
          existing={shifts.filter((s) => s.employeeId === editor.employeeId && s.date === editor.date)}
          editing={editor.shift}
          onSave={(shift) => {
            upsertShift(shift);
            setNotice('Turno salvo.');
          }}
          onDelete={(id) => {
            removeShift(id);
            setNotice('Turno removido.');
          }}
          onClose={() => setEditor(null)}
        />
      )}

      {confirmClear && (
        <ConfirmDialog
          title="Limpar semana"
          message={`Remover os ${weekShiftCount} registros desta semana (${formatWeekRange(weekStart)})? Esta ação não pode ser desfeita.`}
          confirmLabel="Limpar semana"
          onCancel={() => setConfirmClear(false)}
          onConfirm={() => {
            clearCurrentWeek(weekStart);
            setConfirmClear(false);
            setNotice('Semana limpa.');
          }}
        />
      )}
    </>
  );
}
