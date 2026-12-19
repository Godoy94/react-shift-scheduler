import { useState, type FormEvent } from 'react';
import type { Department, Employee, Weekday } from '../types';
import { DEPARTMENTS } from '../data/shifts';
import { WEEKDAY_LONG, WEEK_ORDER } from '../utils/time';
import { Modal } from './Modal';

interface EmployeeFormProps {
  employee?: Employee;
  onSave: (employee: Omit<Employee, 'id'> & { id?: string }) => void;
  onClose: () => void;
}

export function EmployeeForm({ employee, onSave, onClose }: EmployeeFormProps) {
  const [name, setName] = useState(employee?.name ?? '');
  const [role, setRole] = useState(employee?.role ?? '');
  const [department, setDepartment] = useState<Department>(employee?.department ?? DEPARTMENTS[0]);
  const [weeklyHours, setWeeklyHours] = useState(String(employee?.weeklyHours ?? 44));
  const [hourlyRate, setHourlyRate] = useState(String(employee?.hourlyRate ?? 16));
  const [unavailable, setUnavailable] = useState<Weekday[]>(employee?.unavailableDays ?? []);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const toggleDay = (day: Weekday) =>
    setUnavailable((prev) => (prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day]));

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const next: Record<string, string> = {};
    const hours = Number(weeklyHours.replace(',', '.'));
    const rate = Number(hourlyRate.replace(',', '.'));
    if (name.trim().length < 3) next.name = 'Informe o nome completo (mínimo 3 caracteres).';
    if (!role.trim()) next.role = 'Informe o cargo.';
    if (!Number.isFinite(hours) || hours <= 0 || hours > 44) next.weeklyHours = 'A carga semanal deve estar entre 1 e 44 horas.';
    if (!Number.isFinite(rate) || rate <= 0) next.hourlyRate = 'Informe um valor/hora maior que zero.';
    setErrors(next);
    if (Object.keys(next).length > 0) return;
    onSave({
      id: employee?.id,
      name: name.trim(),
      role: role.trim(),
      department,
      weeklyHours: hours,
      hourlyRate: rate,
      unavailableDays: WEEK_ORDER.filter((d) => unavailable.includes(d)),
    });
    onClose();
  };

  return (
    <Modal title={employee ? 'Editar colaborador' : 'Novo colaborador'} onClose={onClose}>
      <form onSubmit={handleSubmit} noValidate>
        <div className="field">
          <label htmlFor="emp-name">Nome</label>
          <input
            id="emp-name"
            data-autofocus
            value={name}
            onChange={(e) => setName(e.target.value)}
            aria-invalid={Boolean(errors.name)}
            aria-describedby={errors.name ? 'emp-name-error' : undefined}
          />
          {errors.name && (
            <p id="emp-name-error" className="field-error">
              {errors.name}
            </p>
          )}
        </div>
        <div className="field-row">
          <div className="field">
            <label htmlFor="emp-role">Cargo</label>
            <input
              id="emp-role"
              value={role}
              onChange={(e) => setRole(e.target.value)}
              aria-invalid={Boolean(errors.role)}
              aria-describedby={errors.role ? 'emp-role-error' : undefined}
            />
            {errors.role && (
              <p id="emp-role-error" className="field-error">
                {errors.role}
              </p>
            )}
          </div>
          <div className="field">
            <label htmlFor="emp-department">Departamento</label>
            <select id="emp-department" value={department} onChange={(e) => setDepartment(e.target.value as Department)}>
              {DEPARTMENTS.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div className="field-row">
          <div className="field">
            <label htmlFor="emp-hours">Carga semanal (h)</label>
            <input
              id="emp-hours"
              type="number"
              min={1}
              max={44}
              step={1}
              value={weeklyHours}
              onChange={(e) => setWeeklyHours(e.target.value)}
              aria-invalid={Boolean(errors.weeklyHours)}
              aria-describedby={errors.weeklyHours ? 'emp-hours-error' : undefined}
            />
            {errors.weeklyHours && (
              <p id="emp-hours-error" className="field-error">
                {errors.weeklyHours}
              </p>
            )}
          </div>
          <div className="field">
            <label htmlFor="emp-rate">Valor/hora (R$)</label>
            <input
              id="emp-rate"
              type="number"
              min={0.01}
              step={0.5}
              value={hourlyRate}
              onChange={(e) => setHourlyRate(e.target.value)}
              aria-invalid={Boolean(errors.hourlyRate)}
              aria-describedby={errors.hourlyRate ? 'emp-rate-error' : undefined}
            />
            {errors.hourlyRate && (
              <p id="emp-rate-error" className="field-error">
                {errors.hourlyRate}
              </p>
            )}
          </div>
        </div>
        <fieldset className="field">
          <legend>Dias indisponíveis</legend>
          <div className="day-toggles">
            {WEEK_ORDER.map((d) => (
              <label key={d} className={`day-toggle${unavailable.includes(d) ? ' day-toggle--on' : ''}`}>
                <input type="checkbox" checked={unavailable.includes(d)} onChange={() => toggleDay(d)} />
                <span aria-hidden="true">{WEEKDAY_LONG[d].slice(0, 3)}</span>
                <span className="sr-only">{WEEKDAY_LONG[d]}</span>
              </label>
            ))}
          </div>
        </fieldset>
        <div className="modal__actions">
          <span className="spacer" />
          <button type="button" className="button" onClick={onClose}>
            Cancelar
          </button>
          <button type="submit" className="button button--primary">
            Salvar
          </button>
        </div>
      </form>
    </Modal>
  );
}
