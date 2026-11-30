import { useState } from 'react';
import type { BudgetStatusResponse } from '../api/types';
import { ProgressBar } from './ProgressBar';
import { budgetStatusLabel, categoryEmoji, categoryLabel, money, moneyInput, parseMoney } from '../utils/format';
import { tr } from '../i18n/language';

interface Props {
  budget: BudgetStatusResponse;
  onRemove?: () => void;
  onUpdate?: (monthlyLimit: number) => Promise<unknown>;
}

export function BudgetBar({ budget, onRemove, onUpdate }: Props) {
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState(moneyInput(budget.monthlyLimit));
  const label = categoryLabel(budget.category);
  // No orcamento o tom vem do status: chegar perto do limite e alerta, nao conquista
  const tone = budget.status === 'EXCEEDED' ? 'danger' : budget.status === 'WARNING' ? 'warning' : 'ok';

  const save = async () => {
    if (!onUpdate) return;
    await onUpdate(parseMoney(value));
    setEditing(false);
  };

  return (
    <div className={`budget status-${budget.status.toLowerCase()}`}>
      <div className="budget-head">
        <span className="budget-title">
          <span aria-hidden>{categoryEmoji(budget.category)}</span> {label}
        </span>
        {editing ? (
          <span className="row-inline">
            <input className="input-sm" inputMode="decimal" value={value} onChange={(e) => setValue(e.target.value)} aria-label={tr('novo limite', 'new limit')} autoFocus
                   onKeyDown={(e) => { if (e.key === 'Enter') save(); if (e.key === 'Escape') setEditing(false); }} />
            <button className="btn primary small" onClick={save}>{tr('salvar', 'save')}</button>
            <button className="btn ghost small" onClick={() => setEditing(false)}>{tr('cancelar', 'cancel')}</button>
          </span>
        ) : (
          <span className="budget-values">
            {money(budget.spent)} <span className="muted">{tr('de', 'of')} {money(budget.monthlyLimit)}</span>
          </span>
        )}
      </div>
      <ProgressBar percentage={budget.usedPercentage} tone={tone}
                   label={tr(`${label}: ${budget.usedPercentage}% usado`, `${label}: ${budget.usedPercentage}% used`)} />
      <div className="budget-foot">
        <span className="pill">{budgetStatusLabel(budget.status)} · {budget.usedPercentage.toFixed(0)}%</span>
        <span className="row-inline">
          <span className="muted small">{budget.remaining >= 0
            ? tr(`restam ${money(budget.remaining)}`, `${money(budget.remaining)} left`)
            : tr(`passou ${money(-budget.remaining)}`, `${money(-budget.remaining)} over`)}</span>
          {onUpdate && !editing && <button className="btn ghost small" onClick={() => setEditing(true)}>{tr('editar', 'edit')}</button>}
          {onRemove && <button className="btn ghost small" onClick={onRemove} aria-label={tr(`remover orçamento de ${label}`, `remove the ${label} budget`)}>{tr('remover', 'remove')}</button>}
        </span>
      </div>
    </div>
  );
}
