import { createContext } from 'react';
import type { Employee, Shift } from '../types';

export interface AppState {
  employees: Employee[];
  shifts: Shift[];
  upsertShift: (shift: Omit<Shift, 'id'> & { id?: string }) => void;
  removeShift: (id: string) => void;
  moveShift: (id: string, employeeId: string, date: string) => void;
  copyFromPreviousWeek: (weekStart: string) => number;
  clearCurrentWeek: (weekStart: string) => void;
  saveEmployee: (employee: Omit<Employee, 'id'> & { id?: string }) => void;
  removeEmployee: (id: string) => void;
  resetData: () => void;
}

export const AppContext = createContext<AppState | null>(null);
