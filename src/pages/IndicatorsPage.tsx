import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useApp } from '../hooks/useApp';
import { BarChart } from '../components/BarChart';
import { addDays, formatCurrency, formatHours, formatWeekRange, isValidISODate, startOfWeek, toISODate, WEEKDAY_SHORT, formatDayMonth, weekdayOf } from '../utils/time';
import { hoursByDay, metricsByDepartment, summarizeWeek } from '../utils/schedule';

type GroupBy = 'departamento' | 'dia';
type Metric = 'horas' | 'custo';

export function IndicatorsPage() {
  const { employees, shifts } = useApp();
  const [params, setParams] = useSearchParams();
  const currentWeek = startOfWeek(toISODate(new Date()));
  const weekParam = params.get('semana');
  const weekStart = isValidISODate(weekParam) ? startOfWeek(weekParam) : currentWeek;
  const [groupBy, setGroupBy] = useState<GroupBy>('departamento');
  const [metric, setMetric] = useState<Metric>('horas');

  const summary = useMemo(() => summarizeWeek(employees, shifts, weekStart), [employees, shifts, weekStart]);
  const byDept = useMemo(() => metricsByDepartment(employees, shifts, weekStart), [employees, shifts, weekStart]);
  const byDay = useMemo(() => hoursByDay(shifts, weekStart), [shifts, weekStart]);

  const setWeek = (week: string) => {
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        if (week === currentWeek) next.delete('semana');
        else next.set('semana', week);
        return next;
      },
      { replace: true },
    );
  };

  const chartData =
    groupBy === 'departamento'
      ? byDept.map((g) => ({ label: g.label, value: metric === 'horas' ? g.hours : g.cost }))
      : byDay.map((g) => ({
          label: `${WEEKDAY_SHORT[weekdayOf(g.label)]} ${formatDayMonth(g.label)}`,
          value: g.hours,
        }));

  const plannedPct = summary.contractedHours > 0 ? Math.round((summary.plannedHours / summary.contractedHours) * 100) : 0;

  return (
    <>
      <div className="page-header">
        <div>
          <h1>Indicadores, custos e adicional noturno</h1>
          <p className="page-header__subtitle">Semana de {formatWeekRange(weekStart)}</p>
        </div>
        <div className="week-nav" role="group" aria-label="Seleção de semana">
          <button type="button" className="button" onClick={() => setWeek(addDays(weekStart, -7))} aria-label="Semana anterior">
            ‹ Anterior
          </button>
          <button type="button" className="button" onClick={() => setWeek(currentWeek)} disabled={weekStart === currentWeek}>
            Semana atual
          </button>
          <button type="button" className="button" onClick={() => setWeek(addDays(weekStart, 7))} aria-label="Próxima semana">
            Próxima ›
          </button>
        </div>
      </div>

      <section className="kpi-grid" aria-label="Indicadores da semana">
        <article className="kpi">
          <h2>Horas planejadas</h2>
          <p className="kpi__value">{formatHours(summary.plannedHours)}</p>
          <div className="progress" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.min(100, plannedPct)} aria-label="Horas planejadas em relação às contratadas">
            <span style={{ width: `${Math.min(100, plannedPct)}%` }} />
          </div>
          <p className="kpi__hint">
            {plannedPct}% de {formatHours(summary.contractedHours)} contratadas
          </p>
        </article>
        <article className="kpi">
          <h2>Horas extras estimadas</h2>
          <p className="kpi__value">{formatHours(summary.overtimeHours)}</p>
          <p className="kpi__hint">Acima da carga contratual, pagas com adicional de 50%</p>
        </article>
        <article className="kpi">
          <h2>Horas noturnas</h2>
          <p className="kpi__value">{formatHours(summary.nightHours)}</p>
          <p className="kpi__hint">Entre 22:00 e 05:00, com adicional noturno de 20%</p>
        </article>
        <article className="kpi kpi--accent">
          <h2>Custo estimado da folha</h2>
          <p className="kpi__value">{formatCurrency(summary.totalCost)}</p>
          <p className="kpi__hint">Horas normais + horas extras (50%) + adicional noturno (20%)</p>
        </article>
      </section>

      <section className="card" aria-labelledby="chart-title">
        <div className="card__header">
          <h2 id="chart-title">Distribuição</h2>
          <div className="segmented" role="group" aria-label="Agrupar gráfico por">
            <button type="button" aria-pressed={groupBy === 'departamento'} onClick={() => setGroupBy('departamento')}>
              Por departamento
            </button>
            <button type="button" aria-pressed={groupBy === 'dia'} onClick={() => setGroupBy('dia')}>
              Por dia
            </button>
          </div>
          {groupBy === 'departamento' && (
            <div className="segmented" role="group" aria-label="Métrica do gráfico">
              <button type="button" aria-pressed={metric === 'horas'} onClick={() => setMetric('horas')}>
                Horas
              </button>
              <button type="button" aria-pressed={metric === 'custo'} onClick={() => setMetric('custo')}>
                Custo
              </button>
            </div>
          )}
        </div>
        <BarChart
          title={
            groupBy === 'dia'
              ? 'Horas planejadas por dia'
              : metric === 'horas'
                ? 'Horas planejadas por departamento'
                : 'Custo estimado por departamento'
          }
          data={chartData}
          formatValue={groupBy === 'departamento' && metric === 'custo' ? formatCurrency : formatHours}
          color={groupBy === 'departamento' && metric === 'custo' ? 'var(--accent-2)' : 'var(--accent)'}
        />
      </section>

      <section className="card" aria-labelledby="detail-title">
        <h2 id="detail-title">Detalhamento por colaborador</h2>
        <div className="table-wrapper">
          <table className="data-table">
            <thead>
              <tr>
                <th scope="col">Colaborador</th>
                <th scope="col">Contratadas</th>
                <th scope="col">Planejadas</th>
                <th scope="col">Horas extras</th>
                <th scope="col">Horas noturnas</th>
                <th scope="col">Custo estimado</th>
              </tr>
            </thead>
            <tbody>
              {summary.byEmployee.map((c) => {
                const emp = employees.find((e) => e.id === c.employeeId);
                return (
                  <tr key={c.employeeId}>
                    <th scope="row">
                      <span className="employee-cell__name">{emp?.name}</span>
                      <span className="employee-cell__meta">{emp?.department}</span>
                    </th>
                    <td>{formatHours(c.contractedHours)}</td>
                    <td>{formatHours(c.plannedHours)}</td>
                    <td className={c.overtimeHours > 0 ? 'text-warning' : undefined}>{formatHours(c.overtimeHours)}</td>
                    <td>{formatHours(c.nightHours)}</td>
                    <td>{formatCurrency(c.totalCost)}</td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot>
              <tr>
                <th scope="row">Total</th>
                <td>{formatHours(summary.contractedHours)}</td>
                <td>{formatHours(summary.plannedHours)}</td>
                <td>{formatHours(summary.overtimeHours)}</td>
                <td>{formatHours(summary.nightHours)}</td>
                <td>{formatCurrency(summary.totalCost)}</td>
              </tr>
            </tfoot>
          </table>
        </div>
      </section>
    </>
  );
}
