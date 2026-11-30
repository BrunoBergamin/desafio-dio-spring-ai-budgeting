import { useState } from 'react';
import type { SavingsGoalResponse } from '../api/types';
import { ProgressBar } from './ProgressBar';
import { goalStatusLabel, money, parseMoney, shortDate } from '../utils/format';
import { tr } from '../i18n/language';

interface Props {
  goal: SavingsGoalResponse;
  onDeposit: (amount: number) => Promise<unknown>;
  onRemove: () => void;
}

/** Uma meta: quanto já foi guardado, quanto falta e um campo para guardar mais. */
export function GoalCard({ goal, onDeposit, onRemove }: Props) {
  const [amount, setAmount] = useState('');
  const [saving, setSaving] = useState(false);

  const tone = goal.status === 'COMPLETED' ? 'ok' : goal.status === 'OVERDUE' ? 'danger' : 'warning';

  const deposit = async () => {
    const value = parseMoney(amount);
    if (!value || value <= 0) return;
    setSaving(true);
    try {
      await onDeposit(value);
      setAmount('');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className={`budget status-${goal.status.toLowerCase()}`}>
      <div className="budget-head">
        <span className="budget-title">🏦 {goal.name}</span>
        <span className="budget-values">
          {money(goal.savedAmount)} <span className="muted">{tr('de', 'of')} {money(goal.targetAmount)}</span>
        </span>
      </div>

      <ProgressBar percentage={goal.percentage} tone={tone}
                   label={tr(`${goal.name}: ${goal.percentage}% guardado`, `${goal.name}: ${goal.percentage}% saved`)} />

      <div className="budget-foot">
        <span className="pill">{goalStatusLabel(goal.status)} · {goal.percentage.toFixed(0)}%</span>
        <span className="muted small">
          {goal.status === 'COMPLETED'
            ? tr('alvo alcançado', 'goal reached')
            : tr(`faltam ${money(goal.remaining)}${goal.deadline ? ` até ${shortDate(goal.deadline)}` : ''}`,
              `${money(goal.remaining)} to go${goal.deadline ? ` by ${shortDate(goal.deadline)}` : ''}`)}
        </span>
      </div>

      {goal.suggestedMonthly != null && (
        <p className="muted small">{tr(`Para chegar no prazo: cerca de ${money(goal.suggestedMonthly)} por mês.`, `To make the deadline: about ${money(goal.suggestedMonthly)} a month.`)}</p>
      )}

      <div className="row-inline">
        <input className="input-sm" inputMode="decimal" value={amount} placeholder={tr('guardar R$', 'save $')}
               aria-label={tr(`guardar dinheiro na meta ${goal.name}`, `save money for ${goal.name}`)}
               onChange={(e) => setAmount(e.target.value)}
               onKeyDown={(e) => { if (e.key === 'Enter') deposit(); }} />
        <button className="btn primary small" onClick={deposit} disabled={saving || !amount}>{tr('guardar', 'save')}</button>
        <button className="btn ghost small" onClick={onRemove} aria-label={tr(`remover a meta ${goal.name}`, `remove the ${goal.name} goal`)}>{tr('remover', 'remove')}</button>
      </div>
    </div>
  );
}
