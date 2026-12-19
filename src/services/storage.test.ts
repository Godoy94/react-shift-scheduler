import { describe, expect, it } from 'vitest';
import { isArray, loadFromStorage, saveToStorage } from './storage';

describe('storage', () => {
  it('salva e carrega valores', () => {
    saveToStorage('k', [{ a: 1 }]);
    expect(loadFromStorage('k', [], isArray)).toEqual([{ a: 1 }]);
  });

  it('retorna o padrão quando ausente, inválido ou com tipo inesperado', () => {
    expect(loadFromStorage('missing', 'padrao')).toBe('padrao');
    localStorage.setItem('bad', '{nope');
    expect(loadFromStorage('bad', 42)).toBe(42);
    localStorage.setItem('obj', '{"a":1}');
    expect(loadFromStorage('obj', [], isArray)).toEqual([]);
  });
});
