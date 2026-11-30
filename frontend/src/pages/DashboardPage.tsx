import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useBudgets, useMonthlyReport, useSummary, useTransactions } from '../hooks/useFinance';
import { CategoryChart } from '../components/CategoryChart';
import { DailyChart } from '../components/DailyChart';
import { BudgetBar } from '../components/BudgetBar';
import { EmptyState, Skeleton, Stat } from '../ui/primitives';
import { tr } from '../i18n/language';
import {
  categoryEmoji, categoryLabel, currentMonth, goalStatusLabel, money, monthLabel, monthRange, shiftMonth, shortDate,
} from '../utils/format';

export function DashboardPage() {
  const [month, setMonth] = useState(currentMonth());
  const range = monthRange(month);
  const summary = useSummary(range.start, range.end);
  // O relatório já traz saldo, variação, maiores gastos e metas numa chamada só
  const report = useMonthlyReport(month);
  const budgets = useBudgets(month);
  // O grafico diario precisa do mes inteiro: uma pagina grande (o teto da API e 500)
  const transactions = useTransactions({ start: range.start, end: range.end, size: 500 });

  const total = report.data?.expenses ?? summary.data?.total ?? 0;
  const income = report.data?.income ?? 0;
  const balance = report.data?.balance ?? 0;
  const delta = report.data?.expensesDeltaPercentage ?? null;
  const top = summary.data?.categories[0];
  const exceeded = budgets.data?.filter((b) => b.status !== 'OK').length ?? 0;
  const monthTransactions = transactions.data?.content ?? [];
  const expensesOfMonth = monthTransactions.filter((t) => t.type === 'EXPENSE');
  const recent = monthTransactions.slice(0, 6);
  const isCurrent = month === currentMonth();

  return (
    <div className="stack-lg">
      <div className="page-head">
        <div>
          <h1 className="page-title">{tr('Painel', 'Dashboard')}</h1>
          <p className="muted">{tr('Como está o seu mês, em um olhar.', 'Your month at a glance.')}</p>
        </div>
        <div className="month-nav" role="group" aria-label={tr('mês', 'month')}>
          <button className="btn ghost icon" onClick={() => setMonth(shiftMonth(month, -1))} aria-label={tr('mês anterior', 'previous month')}>‹</button>
          <span className="month-label">{monthLabel(month)}</span>
          <button className="btn ghost icon" onClick={() => setMonth(shiftMonth(month, 1))} aria-label={tr('próximo mês', 'next month')} disabled={isCurrent}>›</button>
        </div>
      </div>

      <div className="stats">
        <Stat label={tr('Recebido no mês', 'Income this month')} value={money(income)}
              hint={income === 0 ? tr('nenhuma receita registrada', 'no income saved yet') : tr('salário, freela e rendimentos', 'salary, freelance and interest')} />
        <Stat label={tr('Gasto no mês', 'Spent this month')} value={money(total)}
              hint={delta === null
                ? tr('sem mês anterior para comparar', 'no previous month to compare')
                : <span className={delta > 0 ? 'delta up' : 'delta down'}>{delta > 0 ? '▲' : '▼'} {Math.abs(delta)}% {tr('vs. mês anterior', 'vs. last month')}</span>} />
        <Stat label={tr('Saldo do mês', 'Balance this month')} value={money(balance)} tone={balance < 0 ? 'danger' : 'ok'}
              hint={balance < 0 ? tr('você gastou mais do que entrou', 'you spent more than came in') : tr('o que sobrou do que entrou', 'what is left of what came in')} />
        <Stat label={tr('Maior categoria', 'Top category')} value={top ? `${categoryEmoji(top.category)} ${categoryLabel(top.category)}` : '-'}
              hint={top ? `${money(top.total)} · ${top.percentage}%` : undefined} />
        <Stat label={tr('Orçamentos', 'Budgets')} value={budgets.data ? `${budgets.data.length - exceeded}/${budgets.data.length} ok` : '-'}
              hint={exceeded ? tr(`${exceeded} em atenção ou estourado`, `${exceeded} close to or over the limit`) : tr('tudo dentro do limite', 'all within the limit')}
              tone={exceeded ? 'warning' : 'ok'} />
      </div>

      <div className="grid-two-even">
        <section className="card">
          <div className="card-head"><h3>{tr('Por categoria', 'By category')}</h3></div>
          {summary.isLoading ? <Skeleton lines={5} height={18} /> : <CategoryChart data={summary.data?.categories ?? []} height={280} />}
        </section>
        <section className="card">
          <div className="card-head"><h3>{tr('Por dia', 'By day')}</h3></div>
          {transactions.isLoading ? <Skeleton lines={5} height={18} /> : <DailyChart transactions={expensesOfMonth} month={month} />}
        </section>
      </div>

      <div className="grid-two-even">
        <section className="card">
          <div className="card-head">
            <h3>{tr('Últimos lançamentos', 'Latest transactions')}</h3>
            <Link className="btn ghost small" to="/transacoes">{tr('ver todos', 'see all')}</Link>
          </div>
          {transactions.isLoading ? <Skeleton lines={6} /> : recent.length === 0 ? (
            <EmptyState icon="🧾" title={tr('Nada registrado neste mês', 'Nothing saved this month')}
                        action={<Link className="btn primary small" to="/conversa">{tr('falar com a Lumi', 'talk to Lumi')}</Link>} />
          ) : (
            <ul className="list">
              {recent.map((t) => (
                <li key={t.id} className="list-row">
                  <span className="list-icon" aria-hidden>{categoryEmoji(t.category)}</span>
                  <span className="list-main">
                    <span>{t.description}</span>
                    <span className="muted small">{categoryLabel(t.category)} · {shortDate(t.date)}</span>
                  </span>
                  <span className={`list-amount ${t.type === 'INCOME' ? 'income' : ''}`}>
                    {t.type === 'INCOME' ? '+' : ''}{money(t.amount)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
        <section className="card">
          <div className="card-head">
            <h3>{tr('Orçamentos do mês', 'Budgets this month')}</h3>
            <Link className="btn ghost small" to="/orcamentos">{tr('gerenciar', 'manage')}</Link>
          </div>
          {budgets.isLoading ? <Skeleton lines={4} height={22} /> : (budgets.data?.length ?? 0) === 0 ? (
            <EmptyState icon="🎯" title={tr('Sem limites definidos', 'No limits set')}
                        hint={tr('Diga à Lumi: "meu limite de mercado é 800".', 'Tell Lumi: "my grocery limit is 400".')} />
          ) : (
            <div className="stack">{budgets.data!.map((b) => <BudgetBar key={b.id} budget={b} />)}</div>
          )}
        </section>
      </div>

      <section className="card">
        <div className="card-head">
          <h3>{tr(`Relatório de ${monthLabel(month)}`, `${monthLabel(month)} report`)}</h3>
          <Link className="btn ghost small" to="/conversa">{tr('pedir para a Lumi narrar', 'ask Lumi to read it to you')}</Link>
        </div>
        {report.isLoading ? <Skeleton lines={6} /> : !report.data ? null : (
          <div className="grid-two-even">
            <div className="stack">
              <h4 className="muted small">{tr('Maiores gastos', 'Biggest expenses')}</h4>
              {report.data.topExpenses.length === 0 ? (
                <p className="muted small">{tr('Nenhum gasto neste mês.', 'No expenses this month.')}</p>
              ) : (
                <ul className="list">
                  {report.data.topExpenses.map((t) => (
                    <li key={t.id} className="list-row">
                      <span className="list-icon" aria-hidden>{categoryEmoji(t.category)}</span>
                      <span className="list-main">
                        <span>{t.description}</span>
                        <span className="muted small">{categoryLabel(t.category)} · {shortDate(t.date)}</span>
                      </span>
                      <span className="list-amount">{money(t.amount)}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
            <div className="stack">
              <h4 className="muted small">{tr('Metas de economia', 'Savings goals')}</h4>
              {report.data.goals.length === 0 ? (
                <p className="muted small">
                  {tr('Nenhuma meta ainda.', 'No goals yet.')} <Link to="/metas">{tr('Criar a primeira', 'Create the first one')}</Link>.
                </p>
              ) : (
                <ul className="list">
                  {report.data.goals.map((g) => (
                    <li key={g.id} className="list-row">
                      <span className="list-icon" aria-hidden>🏦</span>
                      <span className="list-main">
                        <span>{g.name}</span>
                        <span className="muted small">{goalStatusLabel(g.status)} · {g.percentage.toFixed(0)}%</span>
                      </span>
                      <span className="list-amount">{money(g.savedAmount)}</span>
                    </li>
                  ))}
                </ul>
              )}
              {report.data.budgetsInAlert > 0 && (
                <p className="muted small">
                  ⚠ {tr(`${report.data.budgetsInAlert} de ${report.data.budgets.length} orçamentos em atenção ou estourados.`,
                    `${report.data.budgetsInAlert} of ${report.data.budgets.length} budgets close to or over the limit.`)}
                </p>
              )}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
