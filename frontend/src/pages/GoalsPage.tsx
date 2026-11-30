import { useState, type FormEvent } from 'react';
import type { SavingsGoalResponse } from '../api/types';
import { errorMessage } from '../api/client';
import { useCreateGoal, useDeleteGoal, useDepositGoal, useGoals } from '../hooks/useFinance';
import { GoalCard } from '../components/GoalCard';
import { Confirm, EmptyState, Skeleton } from '../ui/primitives';
import { useToast } from '../ui/Toast';
import { money, parseMoney } from '../utils/format';
import { tr } from '../i18n/language';

/** Metas de economia: guardar dinheiro com alvo e prazo. Guardar não é gasto, então não entra no resumo. */
export function GoalsPage() {
  const { notify } = useToast();
  const [removing, setRemoving] = useState<SavingsGoalResponse | null>(null);
  const [form, setForm] = useState({ name: '', targetAmount: '', deadline: '' });

  const goals = useGoals();
  const create = useCreateGoal();
  const deposit = useDepositGoal();
  const remove = useDeleteGoal();

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    try {
      await create.mutateAsync({
        name: form.name,
        targetAmount: parseMoney(form.targetAmount),
        deadline: form.deadline || undefined,
      });
      notify('success', tr(`Meta ${form.name} criada.`, `Goal ${form.name} created.`));
      setForm({ name: '', targetAmount: '', deadline: '' });
    } catch (err) {
      notify('error', errorMessage(err));
    }
  };

  const onDeposit = (goal: SavingsGoalResponse) => async (amount: number) => {
    try {
      const updated = await deposit.mutateAsync({ id: goal.id, amount });
      notify('success', updated.status === 'COMPLETED'
        ? tr(`Meta ${goal.name} concluída!`, `Goal ${goal.name} reached!`)
        : tr(`${money(amount)} guardados. Faltam ${money(updated.remaining)}.`, `${money(amount)} saved. ${money(updated.remaining)} to go.`));
    } catch (err) {
      notify('error', errorMessage(err));
    }
  };

  const confirmRemove = async () => {
    if (!removing) return;
    try {
      await remove.mutateAsync(removing.id);
      notify('success', tr('Meta removida.', 'Goal removed.'));
    } catch (err) {
      notify('error', errorMessage(err));
    } finally {
      setRemoving(null);
    }
  };

  const saved = (goals.data ?? []).reduce((sum, g) => sum + g.savedAmount, 0);

  return (
    <div className="grid-two">
      <section className="card">
        <div className="card-head"><h2>{tr('Nova meta', 'New goal')}</h2></div>
        <p className="muted small">
          {tr('Guardar dinheiro para uma meta não é gasto: não entra no total do mês nem consome orçamento. Com prazo, a Lumi calcula quanto guardar por mês.',
            "Saving money for a goal is not spending: it doesn't count in the monthly total or use up a budget. With a deadline, Lumi works out how much to save each month.")}
        </p>
        <form className="form" onSubmit={submit}>
          <label>
            {tr('Nome', 'Name')}
            <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })}
                   required maxLength={80} placeholder={tr('ex.: Viagem', 'e.g. Trip')} />
          </label>
          <div className="row">
            <label>
              {tr('Quanto juntar (R$)', 'How much to save ($)')}
              <input inputMode="decimal" value={form.targetAmount} required placeholder={tr('0,00', '0.00')}
                     onChange={(e) => setForm({ ...form, targetAmount: e.target.value })} />
            </label>
            <label>
              {tr('Prazo (opcional)', 'Deadline (optional)')}
              <input type="date" value={form.deadline}
                     onChange={(e) => setForm({ ...form, deadline: e.target.value })} />
            </label>
          </div>
          <button className="btn primary" disabled={create.isPending}>
            {create.isPending ? tr('Salvando…', 'Saving…') : tr('Criar meta', 'Create goal')}
          </button>
        </form>
      </section>

      <section className="card">
        <div className="card-head">
          <h2>{tr('Minhas metas', 'My goals')}</h2>
          <span className="total">{tr(`${money(saved)} guardados`, `${money(saved)} saved`)}</span>
        </div>
        {goals.isLoading ? <Skeleton lines={5} height={22} /> : (goals.data?.length ?? 0) === 0 ? (
          <EmptyState icon="🏦" title={tr('Nenhuma meta ainda', 'No goals yet')}
                      hint={tr('Crie ao lado ou diga à Lumi: "quero juntar 6 mil para uma viagem até janeiro".', 'Create one on the side or tell Lumi: "I want to save 3000 dollars for a trip by January".')} />
        ) : (
          <div className="stack">
            {goals.data!.map((g) => (
              <GoalCard key={g.id} goal={g} onDeposit={onDeposit(g)} onRemove={() => setRemoving(g)} />
            ))}
          </div>
        )}
      </section>

      <Confirm open={!!removing} title={tr('Remover esta meta?', 'Remove this goal?')} danger
               text={removing
                 ? tr(`${removing.name} · ${money(removing.savedAmount)} de ${money(removing.targetAmount)} guardados.`,
                   `${removing.name} · ${money(removing.savedAmount)} of ${money(removing.targetAmount)} saved.`)
                 : ''}
               onCancel={() => setRemoving(null)} onConfirm={confirmRemove} />
    </div>
  );
}
