import { afterEach, describe, expect, it } from 'vitest';
import { setLang } from '../i18n/language';
import { budgetStatusLabel, categoryLabel, CATEGORIES, goalStatusLabel, money, moneyInput, monthLabel, parseMoney, shortDate } from './format';

describe('format em inglês', () => {
  afterEach(() => setLang('pt'));

  it('mostra dólar e data no padrão americano', () => {
    setLang('en');
    expect(money(1234.5)).toBe('$1,234.50');
    expect(shortDate('2026-09-16')).toBe('09/16/2026');
    expect(monthLabel('2026-09')).toBe('September 2026');
  });

  it('lê o valor digitado no padrão americano', () => {
    setLang('en');
    expect(parseMoney('1,234.56')).toBe(1234.56);
    expect(parseMoney('80.50')).toBe(80.5);
    expect(moneyInput(80.5)).toBe('80.5');
  });

  it('traduz categorias e status, que o servidor manda em português', () => {
    setLang('en');
    expect(categoryLabel('GROCERIES')).toBe('Groceries');
    expect(goalStatusLabel('OVERDUE')).toBe('Past the deadline');
    expect(budgetStatusLabel('EXCEEDED')).toBe('Over the limit');
    // Toda categoria tem nome nos dois idiomas
    for (const c of CATEGORIES) expect(c.label).not.toBe('');
  });

  it('volta para o português quando o idioma volta', () => {
    setLang('en');
    setLang('pt');
    expect(categoryLabel('GROCERIES')).toBe('Mercado');
    expect(moneyInput(80.5)).toBe('80,5');
  });
});
