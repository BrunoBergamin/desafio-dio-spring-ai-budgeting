import type { BudgetStatus, Category, ExpenseCategory, GoalStatus, IncomeCategory, TransactionType } from '../api/types';
import { getLang, locale, tr } from '../i18n/language';

/** Portugues mostra reais e ingles mostra dolares: a conta em ingles e outra conta, com valores em dolar. */
const brl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
const usd = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });

export const money = (value: number) => (getLang() === 'en' ? usd : brl).format(value);

/** "29/11/2026" em portugues, "11/29/2026" em ingles. */
export const shortDate = (iso: string) => {
  const [y, m, d] = iso.split('-');
  return getLang() === 'en' ? `${m}/${d}/${y}` : `${d}/${m}/${y}`;
};

/** Data local em ISO (AAAA-MM-DD), sem o deslocamento de fuso do toISOString. */
export const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

export const currentMonth = () => today().slice(0, 7);

/** "2026-09" -> { start: "2026-09-01", end: "2026-09-30" } */
export const monthRange = (month: string) => {
  const [y, m] = month.split('-').map(Number);
  const last = new Date(y, m, 0).getDate();
  return { start: `${month}-01`, end: `${month}-${String(last).padStart(2, '0')}` };
};

export const shiftMonth = (month: string, delta: number) => {
  const [y, m] = month.split('-').map(Number);
  const d = new Date(y, m - 1 + delta, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
};

export const monthLabel = (month: string) => {
  const [y, m] = month.split('-').map(Number);
  const label = new Date(y, m - 1, 1).toLocaleDateString(locale(), { month: 'long', year: 'numeric' });
  return label.charAt(0).toUpperCase() + label.slice(1); // "Setembro de 2026" / "September 2026"
};

export const timeNow = () => new Date().toLocaleTimeString(locale(), { hour: '2-digit', minute: '2-digit' });

/** Hora de uma data ISO ("14:05" / "02:05 PM"). */
export const clock = (iso: string) => new Date(iso).toLocaleTimeString(locale(), { hour: '2-digit', minute: '2-digit' });

export const percentDelta = (current: number, previous: number) =>
  previous === 0 ? null : Math.round(((current - previous) / previous) * 100);

interface CategoryOption<C extends Category> {
  value: C;
  /** Nome no idioma atual (calculado na hora em que e lido). */
  readonly label: string;
  emoji: string;
}

const cat = <C extends Category>(value: C, pt: string, en: string, emoji: string): CategoryOption<C> => ({
  value,
  get label() { return tr(pt, en); },
  emoji,
});

export const EXPENSE_CATEGORIES: CategoryOption<ExpenseCategory>[] = [
  cat('GROCERIES', 'Mercado', 'Groceries', '🛒'),
  cat('RESTAURANT', 'Restaurantes e delivery', 'Restaurants and delivery', '🍕'),
  cat('PHARMA', 'Farmácia e saúde', 'Pharmacy and health', '💊'),
  cat('HOUSING', 'Moradia e contas de casa', 'Housing and utilities', '🏠'),
  cat('TRANSPORT', 'Transporte', 'Transportation', '🚌'),
  cat('AUTO', 'Carro e combustível', 'Car and gas', '🚗'),
  cat('SUBSCRIPTIONS', 'Assinaturas e streaming', 'Subscriptions and streaming', '📺'),
  cat('CLOTHING', 'Roupas e acessórios', 'Clothing and accessories', '👕'),
  cat('PERSONAL_CARE', 'Beleza e cuidados pessoais', 'Beauty and personal care', '💇'),
  cat('LEISURE', 'Lazer', 'Leisure', '🎬'),
  cat('EDUCATION', 'Educação', 'Education', '📚'),
  cat('PETS', 'Pets', 'Pets', '🐶'),
  cat('TRAVEL', 'Viagem', 'Travel', '✈️'),
  cat('GIFTS', 'Presentes e doações', 'Gifts and donations', '🎁'),
  cat('TAXES', 'Impostos e taxas', 'Taxes and fees', '🏛️'),
  cat('OTHER', 'Outros', 'Other', '🧾'),
];

export const INCOME_CATEGORIES: CategoryOption<IncomeCategory>[] = [
  cat('SALARY', 'Salário', 'Salary', '💰'),
  cat('FREELANCE', 'Freelance e bicos', 'Freelance and side gigs', '🧑‍💻'),
  cat('INVESTMENTS', 'Rendimentos e investimentos', 'Interest and investments', '📈'),
  cat('OTHER_INCOME', 'Outras receitas', 'Other income', '💵'),
];

export const CATEGORIES: CategoryOption<Category>[] = [
  ...EXPENSE_CATEGORIES,
  ...INCOME_CATEGORIES,
];

/** Categorias de gasto ou de receita, para o select acompanhar o tipo escolhido no formulario. */
export const categoriesOf = (type: TransactionType) =>
  type === 'INCOME' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;

export const categoryEmoji = (category: Category) =>
  CATEGORIES.find((c) => c.value === category)?.emoji ?? '🧾';

/** Nome da categoria no idioma da tela (o servidor manda o rotulo sempre em portugues). */
export const categoryLabel = (category: Category) =>
  CATEGORIES.find((c) => c.value === category)?.label ?? category;

/** Cores fixas por categoria, para o grafico e as etiquetas ficarem consistentes. */
export const CATEGORY_COLORS: Record<Category, string> = {
  GROCERIES: '#2dd4bf',
  RESTAURANT: '#fb923c',
  PHARMA: '#f472b6',
  HOUSING: '#a78bfa',
  TRANSPORT: '#60a5fa',
  AUTO: '#fbbf24',
  SUBSCRIPTIONS: '#e879f9',
  CLOTHING: '#f9a8d4',
  PERSONAL_CARE: '#fda4af',
  LEISURE: '#34d399',
  EDUCATION: '#c084fc',
  PETS: '#fcd34d',
  TRAVEL: '#38bdf8',
  GIFTS: '#f87171',
  TAXES: '#9ca3af',
  OTHER: '#94a3b8',
  SALARY: '#22c55e',
  FREELANCE: '#4ade80',
  INVESTMENTS: '#16a34a',
  OTHER_INCOME: '#86efac',
};

/** Aceita o que o Whisper aceita, inclusive os .ogg/.opus das notas de voz do WhatsApp. */
export const AUDIO_ACCEPT = 'audio/*,.ogg,.opus,.oga,.m4a,.mp3,.wav,.webm,.mp4,.flac';

/** Valor para um campo de texto editavel: "80,5" em portugues, "80.5" em ingles. */
export const moneyInput = (value: number) => (getLang() === 'en' ? String(value) : String(value).replace('.', ','));

/** "1.234,56" em portugues; "1,234.56" em ingles. */
export const parseMoney = (value: string) =>
  getLang() === 'en'
    ? Number(value.replace(/,/g, ''))
    : Number(value.replace(/\./g, '').replace(',', '.'));

const GOAL_STATUS: Record<GoalStatus, [string, string]> = {
  IN_PROGRESS: ['Em andamento', 'In progress'],
  COMPLETED: ['Concluída', 'Completed'],
  OVERDUE: ['Prazo vencido', 'Past the deadline'],
};

const BUDGET_STATUS: Record<BudgetStatus, [string, string]> = {
  OK: ['Dentro do limite', 'Within the limit'],
  WARNING: ['Atenção: perto do limite', 'Heads up: close to the limit'],
  EXCEEDED: ['Limite estourado', 'Over the limit'],
};

/** Status traduzidos na tela (o servidor manda o rotulo em portugues). */
export const goalStatusLabel = (status: GoalStatus) => tr(...GOAL_STATUS[status]);
export const budgetStatusLabel = (status: BudgetStatus) => tr(...BUDGET_STATUS[status]);
