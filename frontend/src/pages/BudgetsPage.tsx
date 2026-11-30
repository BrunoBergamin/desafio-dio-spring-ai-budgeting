import { useState, type FormEvent } from 'react';
import type { BudgetStatusResponse, ExpenseCategory } from '../api/types';
import { errorMessage } from '../api/client';
import { useBudgets, useCreateBudget, useDeleteBudget, useUpdateBudget } from '../hooks/useFinance';
import { BudgetBar } from '../components/BudgetBar';
import { Confirm, EmptyState, Skeleton } from '../ui/primitives';
import { useToast } from '../ui/Toast';
import { EXPENSE_CATEGORIES as CATEGORIES, categoryLabel, currentMonth, money, monthLabel, parseMoney, shiftMonth } from '../utils/format';
import { tr } from '../i18n/language';

export function BudgetsPage() {
  const { notify } = useToast();
  const [month, setMonth] = useState(currentMonth());
  const [category, setCategory] = useState<ExpenseCategory>('GROCERIES');
  const [limit, setLimit] = useState('');
  const [removing, setRemoving] = useState<BudgetStatusResponse | null>(null);
  const budgets = useBudgets(month);
  const create = useCreateBudget();
  const update = useUpdateBudget();
  const remove = useDeleteBudget();

  const used = new Set((budgets.data ?? []).map((b) => b.category));
  const totalLimit = (budgets.data ?? []).reduce((s, b) => s + b.monthlyLimit, 0);
  const totalSpent = (budgets.data ?? []).reduce((s, b) => s + b.spent, 0);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    try {
      await create.mutateAsync({ category, monthlyLimit: parseMoney(limit), month });
      notify('success', tr(`Limite de ${categoryLabel(category)} definido.`, `${categoryLabel(category)} limit set.`));
      setLimit('');
    } catch (err) {
      notify('error', errorMessage(err));
    }
  };

  const onUpdate = (b: BudgetStatusResponse) => async (monthlyLimit: number) => {
    try {
      await update.mutateAsync({ id: b.id, monthlyLimit });
      notify('success', tr('Limite atualizado.', 'Limit updated.'));
    } catch (err) {
      notify('error', errorMessage(err));
      throw err;
    }
  };

  const confirmRemove = async () => {
    if (!removing) return;
    try {
      await remove.mutateAsync(removing.id);
      notify('success', tr('Orçamento removido.', 'Budget removed.'));
    } catch (err) {
      notify('error', errorMessage(err));
    } finally {
      setRemoving(null);
    }
  };

  return (
    <div className="grid-two">
      <section className="card">
        <div className="card-head"><h2>{tr('Definir limite', 'Set a limit')}</h2></div>
        <p className="muted small">{tr('Também dá para falar com a Lumi: “meu limite de mercado é 800 por mês”.', 'You can also tell Lumi: “my grocery limit is 400 a month”.')}</p>
        <form className="form" onSubmit={submit}>
          <label>
            {tr('Categoria', 'Category')}
            <select value={category} onChange={(e) => setCategory(e.target.value as ExpenseCategory)}>
              {CATEGORIES.map((c) => (
                <option key={c.value} value={c.value} disabled={used.has(c.value)}>
                  {c.emoji} {c.label}{used.has(c.value) ? tr(' (já definido)', ' (already set)') : ''}
                </option>
              ))}
            </select>
          </label>
          <div className="row">
            <label>
              {tr('Limite mensal (R$)', 'Monthly limit ($)')}
              <input inputMode="decimal" value={limit} onChange={(e) => setLimit(e.target.value)} required placeholder={tr('0,00', '0.00')} />
            </label>
            <label>
              {tr('Mês', 'Month')}
              <input type="month" value={month} onChange={(e) => setMonth(e.target.value)} required />
            </label>
          </div>
          <button className="btn primary" disabled={create.isPending}>{create.isPending ? tr('Salvando…', 'Saving…') : tr('Salvar limite', 'Save limit')}</button>
        </form>
      </section>

      <section className="card">
        <div className="card-head">
          <div className="month-nav">
            <button className="btn ghost icon" onClick={() => setMonth(shiftMonth(month, -1))} aria-label={tr('mês anterior', 'previous month')}>‹</button>
            <h2 className="month-label">{monthLabel(month)}</h2>
            <button className="btn ghost icon" onClick={() => setMonth(shiftMonth(month, 1))} aria-label={tr('próximo mês', 'next month')}>›</button>
          </div>
          {budgets.data && budgets.data.length > 0 && (
            <span className="muted small">{tr(`${money(totalSpent)} de ${money(totalLimit)} no total`, `${money(totalSpent)} of ${money(totalLimit)} in total`)}</span>
          )}
        </div>
        {budgets.isLoading ? <Skeleton lines={4} height={22} /> : (budgets.data?.length ?? 0) === 0 ? (
          <EmptyState icon="🎯" title={tr('Nenhum limite para este mês', 'No limits for this month')} hint={tr('Defina ao lado, ou peça para a Lumi.', 'Set one on the side, or ask Lumi.')} />
        ) : (
          <div className="stack">
            {budgets.data!.map((b) => <BudgetBar key={b.id} budget={b} onUpdate={onUpdate(b)} onRemove={() => setRemoving(b)} />)}
          </div>
        )}
      </section>

      <Confirm open={!!removing} title={tr('Remover este orçamento?', 'Remove this budget?')} danger
               text={removing ? `${categoryLabel(removing.category)} · ${money(removing.monthlyLimit)}` : ''}
               onCancel={() => setRemoving(null)} onConfirm={confirmRemove} />
    </div>
  );
}
