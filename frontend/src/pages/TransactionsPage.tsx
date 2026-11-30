import { useMemo, useState, type FormEvent } from 'react';
import type { Category, TransactionResponse, TransactionType } from '../api/types';
import { errorMessage } from '../api/client';
import { transactionsApi } from '../api/endpoints';
import { useCreateTransaction, useDeleteTransaction, useTransactions, useUpdateTransaction } from '../hooks/useFinance';
import { Confirm, EmptyState, Skeleton } from '../ui/primitives';
import { useToast } from '../ui/Toast';
import { tr } from '../i18n/language';
import {
  CATEGORIES, categoriesOf, categoryEmoji, categoryLabel, currentMonth, money, moneyInput, monthLabel, monthRange, parseMoney,
  shiftMonth, shortDate, today,
} from '../utils/format';

type Sort = 'date' | 'amount';
const PAGE_SIZE = 50;

export function TransactionsPage() {
  const { notify } = useToast();
  const [month, setMonth] = useState(currentMonth());
  const [allTime, setAllTime] = useState(false);
  const [filter, setFilter] = useState<Category | ''>('');
  const [kind, setKind] = useState<TransactionType | ''>('');
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState<Sort>('date');
  const [editing, setEditing] = useState<TransactionResponse | null>(null);
  const [removing, setRemoving] = useState<TransactionResponse | null>(null);

  const [page, setPage] = useState(0);
  // Trocar de mês, de filtro ou marcar "tudo" muda a lista inteira: a leitura recomeça da primeira página
  const goToMonth = (value: string) => { setMonth(value); setPage(0); };
  const changeFilter = (value: Category | '') => { setFilter(value); setPage(0); };
  const changeKind = (value: TransactionType | '') => { setKind(value); setFilter(''); setPage(0); };
  const toggleAllTime = (value: boolean) => { setAllTime(value); setPage(0); };
  const range = allTime ? {} : monthRange(month);
  const query = useTransactions({ type: kind || undefined, category: filter || undefined, ...range, page, size: PAGE_SIZE });
  const create = useCreateTransaction();
  const update = useUpdateTransaction();
  const remove = useDeleteTransaction();

  const [form, setForm] = useState({ description: '', amount: '', category: 'GROCERIES' as Category, date: today(), type: 'EXPENSE' as TransactionType });

  /** Trocar entre gasto e receita troca a lista de categorias: a primeira do grupo vira a escolhida. */
  const changeFormType = (type: TransactionType) =>
    setForm({ ...form, type, category: categoriesOf(type)[0].value });

  const items = useMemo(() => {
    const term = search.trim().toLowerCase();
    const list = (query.data?.content ?? []).filter((t) => !term || t.description.toLowerCase().includes(term) || categoryLabel(t.category).toLowerCase().includes(term));
    return sort === 'amount' ? [...list].sort((a, b) => b.amount - a.amount) : list;
  }, [query.data, search, sort]);
  // Saldo do que esta na tela: receita entra somando, gasto subtraindo
  const total = items.reduce((sum, t) => sum + (t.type === 'INCOME' ? t.amount : -t.amount), 0);
  const totalPages = query.data?.totalPages ?? 0;
  const totalElements = query.data?.totalElements ?? 0;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    try {
      const body = { description: form.description, amount: parseMoney(form.amount), category: form.category, date: form.date };
      if (editing) {
        await update.mutateAsync({ id: editing.id, body });
        notify('success', tr('Lançamento atualizado.', 'Transaction updated.'));
        setEditing(null);
      } else {
        await create.mutateAsync(body);
        notify('success', tr(`${money(body.amount)} registrado em ${categoryLabel(body.category)}.`, `${money(body.amount)} saved under ${categoryLabel(body.category)}.`));
      }
      setForm({ description: '', amount: '', category: form.category, date: today(), type: form.type });
    } catch (err) {
      notify('error', errorMessage(err));
    }
  };

  const startEdit = (t: TransactionResponse) => {
    setEditing(t);
    setForm({ description: t.description, amount: moneyInput(t.amount), category: t.category, date: t.date, type: t.type });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  /** Baixa o CSV com os mesmos filtros da tela. O navegador salva o arquivo a partir do blob. */
  const exportCsv = async () => {
    try {
      const blob = await transactionsApi.exportCsv({ type: kind || undefined, category: filter || undefined, ...range });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = allTime ? tr('lancamentos.csv', 'transactions.csv') : tr(`lancamentos-${month}.csv`, `transactions-${month}.csv`);
      link.click();
      URL.revokeObjectURL(url);
      notify('success', tr('CSV baixado. Abre direto no Excel.', 'CSV downloaded. It opens right in Excel.'));
    } catch (err) {
      notify('error', errorMessage(err));
    }
  };

  const confirmRemove = async () => {
    if (!removing) return;
    try {
      await remove.mutateAsync(removing.id);
      notify('success', tr('Lançamento removido.', 'Transaction removed.'));
    } catch (err) {
      notify('error', errorMessage(err));
    } finally {
      setRemoving(null);
    }
  };

  return (
    <div className="grid-two">
      <section className="card">
        <div className="card-head">
          <h2>{editing ? tr('Editar lançamento', 'Edit transaction') : form.type === 'INCOME' ? tr('Nova receita', 'New income') : tr('Novo gasto', 'New expense')}</h2>
          {editing && <button className="btn ghost small" onClick={() => { setEditing(null); setForm({ description: '', amount: '', category: 'GROCERIES', date: today(), type: 'EXPENSE' }); }}>{tr('cancelar', 'cancel')}</button>}
        </div>
        <form className="form" onSubmit={submit}>
          <div className="segmented" role="group" aria-label={tr('tipo do lançamento', 'transaction type')}>
            <button type="button" className={form.type === 'EXPENSE' ? 'active' : ''}
                    aria-pressed={form.type === 'EXPENSE'} onClick={() => changeFormType('EXPENSE')}>{tr('Gasto', 'Expense')}</button>
            <button type="button" className={form.type === 'INCOME' ? 'active' : ''}
                    aria-pressed={form.type === 'INCOME'} onClick={() => changeFormType('INCOME')}>{tr('Receita', 'Income')}</button>
          </div>
          <label>
            {tr('Descrição', 'Description')}
            <input value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} required maxLength={120}
                   placeholder={tr('ex.: almoço com a equipe', 'e.g. lunch with the team')} />
          </label>
          <div className="row">
            <label>
              {tr('Valor (R$)', 'Amount ($)')}
              <input inputMode="decimal" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} required placeholder={tr('0,00', '0.00')} />
            </label>
            <label>
              {tr('Data', 'Date')}
              <input type="date" value={form.date} max={today()} onChange={(e) => setForm({ ...form, date: e.target.value })} required />
            </label>
          </div>
          <label>
            {tr('Categoria', 'Category')}
            <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value as Category })}>
              {categoriesOf(form.type).map((c) => <option key={c.value} value={c.value}>{c.emoji} {c.label}</option>)}
            </select>
          </label>
          <button className="btn primary" disabled={create.isPending || update.isPending}>
            {create.isPending || update.isPending
              ? tr('Salvando…', 'Saving…')
              : editing ? tr('Salvar alterações', 'Save changes') : form.type === 'INCOME' ? tr('Salvar receita', 'Save income') : tr('Salvar gasto', 'Save expense')}
          </button>
        </form>
      </section>

      <section className="card">
        <div className="card-head">
          <h2>{tr('Lançamentos', 'Transactions')}</h2>
          <span className={`total ${total < 0 ? 'negative' : ''}`}
                title={totalPages > 1 ? tr('saldo só desta página', 'balance of this page only') : tr('receitas menos gastos do que está listado', 'income minus expenses of what is listed')}>
            {money(total)}{totalPages > 1 && <small className="muted"> {tr('nesta página', 'on this page')}</small>}
          </span>
        </div>
        <div className="toolbar">
          <div className="month-nav">
            <button className="btn ghost icon" onClick={() => goToMonth(shiftMonth(month, -1))} aria-label={tr('mês anterior', 'previous month')} disabled={allTime}>‹</button>
            <span className="month-label">{allTime ? tr('todo o período', 'all time') : monthLabel(month)}</span>
            <button className="btn ghost icon" onClick={() => goToMonth(shiftMonth(month, 1))} aria-label={tr('próximo mês', 'next month')} disabled={allTime || month === currentMonth()}>›</button>
          </div>
          <label className="check"><input type="checkbox" checked={allTime} onChange={(e) => toggleAllTime(e.target.checked)} /> {tr('tudo', 'all')}</label>
          <select value={kind} onChange={(e) => changeKind(e.target.value as TransactionType | '')} aria-label={tr('filtrar por tipo', 'filter by type')}>
            <option value="">{tr('gastos e receitas', 'expenses and income')}</option>
            <option value="EXPENSE">{tr('só gastos', 'expenses only')}</option>
            <option value="INCOME">{tr('só receitas', 'income only')}</option>
          </select>
          <select value={filter} onChange={(e) => changeFilter(e.target.value as Category | '')} aria-label={tr('filtrar por categoria', 'filter by category')}>
            <option value="">{tr('todas as categorias', 'all categories')}</option>
            {(kind ? categoriesOf(kind) : CATEGORIES).map((c) => <option key={c.value} value={c.value}>{c.emoji} {c.label}</option>)}
          </select>
          <input className="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder={tr('buscar…', 'search…')} aria-label={tr('buscar', 'search')} />
          <select value={sort} onChange={(e) => setSort(e.target.value as Sort)} aria-label={tr('ordenar', 'sort')}>
            <option value="date">{tr('mais recentes', 'newest first')}</option>
            <option value="amount">{tr('maior valor', 'highest amount')}</option>
          </select>
          <button type="button" className="btn ghost small" onClick={exportCsv}>⬇ CSV</button>
        </div>

        {query.isLoading ? <Skeleton lines={6} /> : items.length === 0 ? (
          <EmptyState icon="🧾" title={tr('Nada por aqui', 'Nothing here')}
                      hint={search
                        ? tr('Nenhum lançamento bate com a busca.', 'No transaction matches the search.')
                        : tr('Registre o primeiro lançamento ao lado ou fale com a Lumi.', 'Add the first transaction on the side or talk to Lumi.')} />
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>{tr('Data', 'Date')}</th><th>{tr('Descrição', 'Description')}</th><th>{tr('Categoria', 'Category')}</th>
                  <th className="num">{tr('Valor', 'Amount')}</th><th className="num">{tr('Ações', 'Actions')}</th>
                </tr>
              </thead>
              <tbody>
                {items.map((t) => (
                  <tr key={t.id} className={editing?.id === t.id ? 'editing' : ''}>
                    <td className="nowrap">{shortDate(t.date)}</td>
                    <td>
                      {t.description}
                      {t.recurringId && <span className="pill inline" title={tr('lançamento de uma conta fixa', 'from a recurring bill')}>🔁</span>}
                    </td>
                    <td className="nowrap"><span aria-hidden>{categoryEmoji(t.category)}</span> {categoryLabel(t.category)}</td>
                    <td className={`num ${t.type === 'INCOME' ? 'income' : ''}`}>{t.type === 'INCOME' ? '+' : ''}{money(t.amount)}</td>
                    <td className="num nowrap">
                      <button className="btn ghost small" onClick={() => startEdit(t)} aria-label={tr(`editar ${t.description}`, `edit ${t.description}`)}>✎</button>
                      <button className="btn ghost small" onClick={() => setRemoving(t)} aria-label={tr(`remover ${t.description}`, `remove ${t.description}`)}>✕</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {totalPages > 1 && (
              <nav className="pager" aria-label={tr('paginação', 'pagination')}>
                <button className="btn ghost small" onClick={() => setPage((p) => Math.max(0, p - 1))} disabled={page === 0 || query.isFetching}>‹ {tr('anterior', 'previous')}</button>
                <span className="muted small">
                  {tr(`página ${page + 1} de ${totalPages} · ${totalElements} lançamentos`, `page ${page + 1} of ${totalPages} · ${totalElements} transactions`)}
                </span>
                <button className="btn ghost small" onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))} disabled={page >= totalPages - 1 || query.isFetching}>{tr('próxima', 'next')} ›</button>
              </nav>
            )}
          </div>
        )}
      </section>

      <Confirm open={!!removing} title={tr('Remover este lançamento?', 'Remove this transaction?')} danger
               text={removing ? `${removing.description} · ${money(removing.amount)} · ${shortDate(removing.date)}` : ''}
               onCancel={() => setRemoving(null)} onConfirm={confirmRemove} />
    </div>
  );
}
