import type { Employee, ScheduleIssue } from '../types';
import { WEEKDAY_SHORT, formatDayMonth, weekdayOf } from '../utils/time';

interface IssuesPanelProps {
  issues: ScheduleIssue[];
  employees: Employee[];
}

const TYPE_LABELS: Record<ScheduleIssue['type'], string> = {
  interjornada: 'Interjornada',
  sobreposicao: 'Sobreposição',
  indisponivel: 'Indisponibilidade',
  'hora-extra': 'Hora extra',
  'limite-44h': 'Limite 44 h',
  cobertura: 'Cobertura',
};

export function IssuesPanel({ issues, employees }: IssuesPanelProps) {
  const errors = issues.filter((i) => i.severity === 'error').length;
  const warnings = issues.length - errors;
  const visible = new Set(employees.map((e) => e.id));
  const list = issues.filter((i) => !i.employeeId || visible.has(i.employeeId));

  return (
    <section className="issues" aria-labelledby="issues-title">
      <header className="issues__header">
        <h2 id="issues-title">Validação CLT e cobertura</h2>
        <p className="issues__summary" role="status">
          {issues.length === 0 ? (
            <span className="badge badge--ok">Nenhum problema encontrado</span>
          ) : (
            <>
              <span className="badge badge--error">
                {errors} {errors === 1 ? 'erro' : 'erros'}
              </span>
              <span className="badge badge--warning">
                {warnings} {warnings === 1 ? 'alerta' : 'alertas'}
              </span>
            </>
          )}
        </p>
      </header>
      {list.length > 0 && (
        <ul className="issues__list">
          {list.map((issue) => (
            <li key={issue.id} className={`issue issue--${issue.severity}`}>
              <span className="issue__type">{TYPE_LABELS[issue.type]}</span>
              {issue.date && issue.type !== 'hora-extra' && issue.type !== 'limite-44h' && (
                <span className="issue__date">
                  {WEEKDAY_SHORT[weekdayOf(issue.date)]} {formatDayMonth(issue.date)}
                </span>
              )}
              <span className="issue__message">{issue.message}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
