import { useMemo, useState } from 'react';
import { useApp } from '../hooks/useApp';
import type { Employee } from '../types';
import { EmployeeForm } from '../components/EmployeeForm';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { WEEKDAY_SHORT, WEEK_ORDER, formatCurrency, normalizeText } from '../utils/time';

export function TeamPage() {
  const { employees, shifts, saveEmployee, removeEmployee } = useApp();
  const [search, setSearch] = useState('');
  const [editing, setEditing] = useState<Employee | 'new' | null>(null);
  const [removing, setRemoving] = useState<Employee | null>(null);

  const list = useMemo(() => {
    const term = normalizeText(search);
    return [...employees]
      .filter((e) => !term || normalizeText(`${e.name} ${e.role} ${e.department}`).includes(term))
      .sort((a, b) => a.department.localeCompare(b.department, 'pt-BR') || a.name.localeCompare(b.name, 'pt-BR'));
  }, [employees, search]);

  return (
    <>
      <div className="page-header">
        <div>
          <h1>Equipe e disponibilidade</h1>
          <p className="page-header__subtitle">
            {employees.length} colaboradores cadastrados em {new Set(employees.map((e) => e.department)).size} departamentos.
          </p>
        </div>
        <button type="button" className="button button--primary" onClick={() => setEditing('new')}>
          + Novo colaborador
        </button>
      </div>

      <div className="toolbar">
        <div className="field field--inline">
          <label htmlFor="team-search">Buscar na equipe</label>
          <input
            id="team-search"
            type="search"
            placeholder="Nome, cargo ou departamento"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      {list.length === 0 ? (
        <p className="empty-state">Nenhum colaborador encontrado.</p>
      ) : (
        <div className="table-wrapper">
          <table className="data-table">
            <caption className="sr-only">Colaboradores, cargos, carga horária, valor/hora e dias indisponíveis</caption>
            <thead>
              <tr>
                <th scope="col">Colaborador</th>
                <th scope="col">Departamento</th>
                <th scope="col">Carga semanal</th>
                <th scope="col">Valor/hora</th>
                <th scope="col">Indisponível em</th>
                <th scope="col">Turnos</th>
                <th scope="col">
                  <span className="sr-only">Ações</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {list.map((emp) => (
                <tr key={emp.id}>
                  <th scope="row">
                    <span className="employee-cell__name">{emp.name}</span>
                    <span className="employee-cell__meta">{emp.role}</span>
                  </th>
                  <td>
                    <span className="tag">{emp.department}</span>
                  </td>
                  <td>{emp.weeklyHours} h</td>
                  <td>{formatCurrency(emp.hourlyRate)}</td>
                  <td>
                    {emp.unavailableDays.length === 0 ? (
                      <span className="muted">—</span>
                    ) : (
                      <span className="day-badges">
                        {WEEK_ORDER.filter((d) => emp.unavailableDays.includes(d)).map((d) => (
                          <span key={d} className="day-badge" title={WEEKDAY_SHORT[d]}>
                            {WEEKDAY_SHORT[d]}
                          </span>
                        ))}
                      </span>
                    )}
                  </td>
                  <td>{shifts.filter((s) => s.employeeId === emp.id).length}</td>
                  <td className="row-actions">
                    <button type="button" className="button button--small" onClick={() => setEditing(emp)} aria-label={`Editar ${emp.name}`}>
                      Editar
                    </button>
                    <button
                      type="button"
                      className="button button--small button--danger"
                      onClick={() => setRemoving(emp)}
                      aria-label={`Remover ${emp.name}`}
                    >
                      Remover
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {editing && (
        <EmployeeForm
          employee={editing === 'new' ? undefined : editing}
          onSave={saveEmployee}
          onClose={() => setEditing(null)}
        />
      )}
      {removing && (
        <ConfirmDialog
          title="Remover colaborador"
          message={`Remover ${removing.name} da equipe? Todos os turnos deste colaborador também serão excluídos.`}
          confirmLabel="Remover"
          onCancel={() => setRemoving(null)}
          onConfirm={() => {
            removeEmployee(removing.id);
            setRemoving(null);
          }}
        />
      )}
    </>
  );
}
