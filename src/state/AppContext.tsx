import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { Employee, Shift } from '../types';
import { SEED_EMPLOYEES, buildSeedShifts } from '../data/seed';
import { STORAGE_KEYS, isArray, loadFromStorage, saveToStorage } from '../services/storage';
import { AppContext, type AppState } from './app-context';
import { clearWeek, copyPreviousWeek, createId } from '../utils/schedule';



export function AppProvider({ children }: { children: ReactNode }) {
  const [employees, setEmployees] = useState<Employee[]>(() =>
    loadFromStorage<Employee[]>(STORAGE_KEYS.employees, SEED_EMPLOYEES, isArray as (v: unknown) => v is Employee[]),
  );
  const [shifts, setShifts] = useState<Shift[]>(() =>
    loadFromStorage<Shift[]>(STORAGE_KEYS.shifts, buildSeedShifts(), isArray as (v: unknown) => v is Shift[]),
  );

  useEffect(() => saveToStorage(STORAGE_KEYS.employees, employees), [employees]);
  useEffect(() => saveToStorage(STORAGE_KEYS.shifts, shifts), [shifts]);

  const upsertShift = useCallback((shift: Omit<Shift, 'id'> & { id?: string }) => {
    setShifts((prev) => {
      if (shift.id && prev.some((s) => s.id === shift.id)) {
        return prev.map((s) => (s.id === shift.id ? ({ ...s, ...shift, id: shift.id } as Shift) : s));
      }
      return [...prev, { ...shift, id: shift.id ?? createId() }];
    });
  }, []);

  const removeShift = useCallback((id: string) => {
    setShifts((prev) => prev.filter((s) => s.id !== id));
  }, []);

  const moveShift = useCallback((id: string, employeeId: string, date: string) => {
    setShifts((prev) => prev.map((s) => (s.id === id ? { ...s, employeeId, date } : s)));
  }, []);

  const copyFromPreviousWeek = useCallback(
    (weekStart: string) => {
      const before = shifts;
      const next = copyPreviousWeek(before, weekStart);
      setShifts(next);
      return next.filter((s) => s.id.startsWith('copy-')).length;
    },
    [shifts],
  );

  const clearCurrentWeek = useCallback((weekStart: string) => {
    setShifts((prev) => clearWeek(prev, weekStart));
  }, []);

  const saveEmployee = useCallback((employee: Omit<Employee, 'id'> & { id?: string }) => {
    setEmployees((prev) => {
      if (employee.id && prev.some((e) => e.id === employee.id)) {
        return prev.map((e) => (e.id === employee.id ? ({ ...employee, id: employee.id } as Employee) : e));
      }
      return [...prev, { ...employee, id: employee.id ?? createId('emp') }];
    });
  }, []);

  const removeEmployee = useCallback((id: string) => {
    setEmployees((prev) => prev.filter((e) => e.id !== id));
    setShifts((prev) => prev.filter((s) => s.employeeId !== id));
  }, []);

  const resetData = useCallback(() => {
    setEmployees(SEED_EMPLOYEES);
    setShifts(buildSeedShifts());
  }, []);

  const value = useMemo<AppState>(
    () => ({
      employees,
      shifts,
      upsertShift,
      removeShift,
      moveShift,
      copyFromPreviousWeek,
      clearCurrentWeek,
      saveEmployee,
      removeEmployee,
      resetData,
    }),
    [employees, shifts, upsertShift, removeShift, moveShift, copyFromPreviousWeek, clearCurrentWeek, saveEmployee, removeEmployee, resetData],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}
