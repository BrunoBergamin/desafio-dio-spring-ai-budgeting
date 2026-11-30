import { Navigate, Route, Routes } from 'react-router-dom';
import { RequireAuth } from './auth/RequireAuth';
import { Layout } from './components/Layout';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';
import { DashboardPage } from './pages/DashboardPage';
import { ChatPage } from './pages/ChatPage';
import { GoalsPage } from './pages/GoalsPage';
import { RecurringPage } from './pages/RecurringPage';
import { TransactionsPage } from './pages/TransactionsPage';
import { BudgetsPage } from './pages/BudgetsPage';
import { WhatsAppPage } from './pages/WhatsAppPage';
import { useLang } from './i18n/language';

export default function App() {
  // Quando o idioma muda, a arvore toda desenha de novo (textos, moeda e datas)
  useLang();
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/cadastro" element={<RegisterPage />} />
      <Route element={<RequireAuth />}>
        <Route element={<Layout />}>
          <Route path="/painel" element={<DashboardPage />} />
          <Route path="/conversa" element={<ChatPage />} />
          <Route path="/transacoes" element={<TransactionsPage />} />
          <Route path="/recorrentes" element={<RecurringPage />} />
          <Route path="/metas" element={<GoalsPage />} />
          <Route path="/orcamentos" element={<BudgetsPage />} />
          <Route path="/whatsapp" element={<WhatsAppPage />} />
        </Route>
      </Route>
      <Route path="*" element={<Navigate to="/painel" replace />} />
    </Routes>
  );
}
