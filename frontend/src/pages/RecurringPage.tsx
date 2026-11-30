import { useState, type FormEvent } from 'react';
import type { Category, RecurringResponse, TransactionType } from '../api/types';
import { errorMessage } from '../api/client';
import { useCreateRecurring, useDeleteRecurring, useRecurring, useUpdateRecurring } from '../hooks/useFinance';
import { Confirm, EmptyState, Skeleton } from '../ui/primitives';
import { useToast } from '../ui/Toast';
import { categoriesOf, categoryEmoji, categoryLabel, money, parseMoney, shortDate } from '../utils/format';
import { tr } from '../i18n/language';

/** Contas que se repetem todo mês: a pessoa cadastra uma vez e o lançamento entra sozinho no dia. */
export function RecurringPage() {
  const { notify } = useToast();
  const [removing, setRemoving] = useState<RecurringResponse | null>(null);
  const [form, setForm] = useState({
    description: '',
    amount: '',
    category: 'HOUSING' as Category,
    dayOfMonth: '10',
    type: 'EXPENSE' as TransactionType,
  });

  const rules = useRecurring();
  const create = useCreateRecurring();
  const update = useUpdateRecurring();
  const remove = useDeleteRecurring();

  const changeType = (type: TransactionType) =>
    setForm({ ...form, type, category: categoriesOf(type)[0].value });

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    try {
      await create.mutateAsync({
        description: form.description,
        amount: parseMoney(form.amount),
        category: form.category,
        dayOfMonth: Number(form.dayOfMonth),
      });
      notify('success', tr(`${form.description} vai entrar sozinho todo dia ${form.dayOfMonth}.`,
        `${form.description} will be added automatically on day ${form.dayOfMonth} of every month.`));
      setForm({ ...form, description: '', amount: '' });
    } catch (err) {
      notify('error', errorMessage(err));
    }
  };

  const togglePause = async (rule: RecurringResponse) => {
    try {
      await update.mutateAsync({
        id: rule.id,
        body: {
          description: rule.description,
          amount: rule.amount,
          category: rule.category,
          dayOfMonth: rule.dayOfMonth,
          active: !rule.active,
        },
      });
      notify('success', rule.active
        ? tr(`${rule.description} pausada.`, `${rule.description} paused.`)
        : tr(`${rule.description} retomada.`, `${rule.description} resumed.`));
    } catch (err) {
      notify('error', errorMessage(err));
    }
  };

  const confirmRemove = async () => {
    if (!removing) return;
    try {
      await remove.mutateAsync(removing.id);
      notify('success', tr('Conta removida. Os lançamentos já feitos continuam no histórico.', 'Bill removed. Past transactions stay in your history.'));
    } catch (err) {
      notify('error', errorMessage(err));
    } finally {
      setRemoving(null);
    }
  };

  const active = (rules.data ?? []).filter((r) => r.active).length;

  return (
    <div className="grid-two">
      <section className="card">
        <div className="card-head"><h2>{tr('Nova conta fixa', 'New recurring bill')}</h2></div>
        <p className="muted small">
          {tr('Aluguel, streaming, academia, salário: cadastre uma vez e o lançamento entra sozinho todo mês, no dia escolhido. Em mês curto, o dia 31 cai no último dia.',
            'Rent, streaming, gym, salary: add it once and it is saved automatically every month, on the day you pick. In short months, day 31 falls on the last day.')}
        </p>
        <form className="form" onSubmit={submit}>
          <div className="segmented" role="group" aria-label={tr('tipo da conta', 'bill type')}>
            <button type="button" className={form.type === 'EXPENSE' ? 'active' : ''}
                    aria-pressed={form.type === 'EXPENSE'} onClick={() => changeType('EXPENSE')}>{tr('Gasto', 'Expense')}</button>
            <button type="button" className={form.type === 'INCOME' ? 'active' : ''}
                    aria-pressed={form.type === 'INCOME'} onClick={() => changeType('INCOME')}>{tr('Receita', 'Income')}</button>
          </div>
          <label>
            {tr('Descrição', 'Description')}
            <input value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })}
                   required maxLength={120} placeholder={tr('ex.: Aluguel', 'e.g. Rent')} />
          </label>
          <div className="row">
            <label>
              {tr('Valor (R$)', 'Amount ($)')}
              <input inputMode="decimal" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })}
                     required placeholder={tr('0,00', '0.00')} />
            </label>
            <label>
              {tr('Dia do mês', 'Day of the month')}
              <input type="number" min={1} max={31} value={form.dayOfMonth}
                     onChange={(e) => setForm({ ...form, dayOfMonth: e.target.value })} required />
            </label>
          </div>
          <label>
            {tr('Categoria', 'Category')}
            <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value as Category })}>
              {categoriesOf(form.type).map((c) => <option key={c.value} value={c.value}>{c.emoji} {c.label}</option>)}
            </select>
          </label>
          <button className="btn primary" disabled={create.isPending}>
            {create.isPending ? tr('Salvando…', 'Saving…') : tr('Salvar conta fixa', 'Save recurring bill')}
          </button>
        </form>
      </section>

      <section className="card">
        <div className="card-head">
          <h2>{tr('Contas do mês', 'Monthly bills')}</h2>
          <span className="muted small">{tr(`${active} ativa${active === 1 ? '' : 's'}`, `${active} active`)}</span>
        </div>
        {rules.isLoading ? <Skeleton lines={5} /> : (rules.data?.length ?? 0) === 0 ? (
          <EmptyState icon="🔁" title={tr('Nenhuma conta fixa', 'No recurring bills')}
                      hint={tr('Cadastre ao lado ou diga à Lumi: "todo dia 10 pago 1500 de aluguel".', 'Add one on the side or tell Lumi: "I pay 1400 in rent on the 10th of every month".')} />
        ) : (
          <ul className="list">
            {rules.data!.map((r) => (
              <li key={r.id} className="list-row">
                <span className="list-icon" aria-hidden>{categoryEmoji(r.category)}</span>
                <span className="list-main">
                  <span>
                    {r.description}{' '}
                    <span className={`pill ${r.active ? 'ok' : ''}`}>{r.active ? tr('ativa', 'active') : tr('pausada', 'paused')}</span>
                  </span>
                  <span className="muted small">
                    {categoryLabel(r.category)} · {tr(`todo dia ${r.dayOfMonth}`, `every month on day ${r.dayOfMonth}`)}
                    {r.nextOccurrence ? tr(` · próxima em ${shortDate(r.nextOccurrence)}`, ` · next on ${shortDate(r.nextOccurrence)}`) : ''}
                  </span>
                </span>
                <span className={`list-amount ${r.type === 'INCOME' ? 'income' : ''}`}>
                  {r.type === 'INCOME' ? '+' : ''}{money(r.amount)}
                </span>
                <span className="nowrap">
                  <button className="btn ghost small" onClick={() => togglePause(r)} disabled={update.isPending}
                          aria-label={`${r.active ? tr('pausar', 'pause') : tr('retomar', 'resume')} ${r.description}`}>
                    {r.active ? '⏸' : '▶'}
                  </button>
                  <button className="btn ghost small" onClick={() => setRemoving(r)}
                          aria-label={tr(`remover ${r.description}`, `remove ${r.description}`)}>✕</button>
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <Confirm open={!!removing} title={tr('Remover esta conta fixa?', 'Remove this recurring bill?')} danger
               text={removing
                 ? tr(`${removing.description} · ${money(removing.amount)} · todo dia ${removing.dayOfMonth}. Os lançamentos já feitos continuam no histórico.`,
                   `${removing.description} · ${money(removing.amount)} · day ${removing.dayOfMonth}. Past transactions stay in your history.`)
                 : ''}
               onCancel={() => setRemoving(null)} onConfirm={confirmRemove} />
    </div>
  );
}
