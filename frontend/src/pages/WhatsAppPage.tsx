import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import axios from 'axios';
import { authApi, whatsappApi } from '../api/endpoints';
import { errorMessage } from '../api/client';
import { useAuth } from '../auth/AuthContext';
import { keys } from '../lib/queryClient';
import { useToast } from '../ui/Toast';
import { tr } from '../i18n/language';

const STATE_LABEL: Record<string, [string, string]> = {
  open: ['conectado', 'connected'],
  connecting: ['aguardando o QR code', 'waiting for the QR code'],
  close: ['desconectado', 'disconnected'],
  not_created: ['ainda não configurado', 'not set up yet'],
  unknown: ['desconhecido', 'unknown'],
};

export function WhatsAppPage() {
  const { user, demo } = useAuth();
  const { notify } = useToast();
  const qc = useQueryClient();
  const [phone, setPhone] = useState('');
  const [qr, setQr] = useState<{ image?: string | null; pairingCode?: string | null } | null>(null);

  const me = useQuery({ queryKey: keys.me, queryFn: authApi.me });
  const status = useQuery({
    queryKey: keys.whatsapp,
    queryFn: whatsappApi.status,
    retry: false,
    refetchInterval: (q) => (q.state.data?.state === 'connecting' ? 5000 : false),
  });
  const unavailable = axios.isAxiosError(status.error) && status.error.response?.status === 404;

  const connected = status.data?.connected ?? false;
  // Conectado, o QR não serve mais: some por dedução, sem precisar de um setState dentro do efeito
  const showQr = connected ? null : qr;
  /** Marcado ao pedir o QR: só avisa quem estava no meio do pareamento, não quem abriu a página já conectado. */
  const pairing = useRef(false);

  useEffect(() => {
    if (connected && pairing.current) {
      pairing.current = false;
      notify('success', tr('WhatsApp conectado! Mande um "oi" para a Lumi.', 'WhatsApp connected! Say "hi" to Lumi.'));
    }
  }, [connected, notify]);

  const connect = useMutation({
    mutationFn: whatsappApi.connect,
    onSuccess: (info) => {
      pairing.current = true;
      setQr({ image: info.qrCodeBase64, pairingCode: info.pairingCode });
      qc.setQueryData(keys.whatsapp, info);
    },
    onError: (e) => notify('error', errorMessage(e)),
  });

  const link = useMutation({
    mutationFn: (value: string) => authApi.linkPhone(value),
    onSuccess: (updated) => {
      qc.setQueryData(keys.me, updated);
      setPhone('');
      notify('success', tr(`Número +${updated.phone} vinculado à sua conta.`, `Number +${updated.phone} linked to your account.`));
    },
    onError: (e) => notify('error', errorMessage(e)),
  });

  const submit = (e: FormEvent) => {
    e.preventDefault();
    link.mutate(phone);
  };

  if (unavailable) {
    return (
      <section className="card">
        <div className="card-head"><h2>WhatsApp</h2></div>
        <p className="muted">
          {tr('A integração com o WhatsApp não está ligada neste servidor. Suba com o perfil', 'The WhatsApp integration is not turned on in this server. Start it with the')}{' '}
          <code>whatsapp</code>{tr(':', ' profile:')}
          <code> docker compose --profile whatsapp up --build</code>.
        </p>
      </section>
    );
  }

  const state = status.data?.state ?? 'unknown';

  return (
    <div className="grid-two">
      <section className="card">
        <div className="card-head"><h2>{tr('1. Vincular o meu número', '1. Link my number')}</h2></div>
        {demo ? (
          <p className="muted small">
            {tr('No modo demo isso é automático: a primeira mensagem que você mandar para você mesmo no WhatsApp pareado já vincula o número a esta conta. Só preencha abaixo se quiser fazer à mão.',
              'In demo mode this is automatic: the first message you send to yourself on the paired WhatsApp links the number to this account. Only fill this in if you want to do it by hand.')}
          </p>
        ) : (
          <p className="muted small">{tr(`A Lumi só responde a números vinculados a uma conta. Informe o WhatsApp de ${user?.name}.`, `Lumi only answers numbers linked to an account. Enter ${user?.name}'s WhatsApp number.`)}</p>
        )}
        {me.data?.phone && <p className="pill inline">{tr('vinculado', 'linked')}: +{me.data.phone}</p>}
        <form className="form" onSubmit={submit}>
          <label>
            {tr('Número com DDD', 'Number with country and area code')}
            <input inputMode="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder={tr('(19) 99999-9999', '+1 512 555 0100')} required />
          </label>
          <button className="btn primary" disabled={link.isPending}>{me.data?.phone ? tr('Trocar número', 'Change number') : tr('Vincular', 'Link')}</button>
        </form>
      </section>

      <section className="card">
        <div className="card-head">
          <h2>{tr('2. Conectar o WhatsApp da Lumi', "2. Connect Lumi's WhatsApp")}</h2>
          <span className={`pill ${state === 'open' ? 'ok' : ''}`}>{STATE_LABEL[state] ? tr(...STATE_LABEL[state]) : state}</span>
        </div>
        {status.data?.connected ? (
          <div className="stack">
            <p>{tr('Tudo pronto. No WhatsApp, abra o chat "Você" (mensagem para mim mesmo) e mande "gastei 30 reais na farmácia", em texto ou áudio. A Lumi responde ali.',
              'All set. On WhatsApp, open the "You" chat (message yourself) and send "I spent 30 dollars at the pharmacy", as text or audio. Lumi answers right there.')}</p>
            <p className="muted small">{tr('Cada pessoa que vincular o próprio número recebe as respostas dos próprios gastos.', 'Each person who links their own number gets answers about their own spending.')}</p>
          </div>
        ) : (
          <div className="stack">
            <p className="muted small">
              {tr('Use um chip que não seja o seu pessoal (a Evolution API não é oficial). No celular: WhatsApp → Aparelhos conectados → Conectar aparelho → escaneie o código. Ele expira em cerca de 40 segundos.',
                'Use a SIM card that is not your personal one (the Evolution API is not official). On the phone: WhatsApp → Linked devices → Link a device → scan the code. It expires in about 40 seconds.')}
            </p>
            {showQr?.image ? (
              <div className="qr-box">
                <img className="qr" src={showQr.image} alt={tr('QR code para conectar o WhatsApp', 'QR code to connect WhatsApp')} />
                <button className="btn ghost small" onClick={() => connect.mutate()} disabled={connect.isPending}>{tr('gerar outro', 'new code')}</button>
              </div>
            ) : (
              <button className="btn primary" onClick={() => connect.mutate()} disabled={connect.isPending}>
                {connect.isPending ? tr('Gerando…', 'Generating…') : tr('Gerar QR code', 'Generate QR code')}
              </button>
            )}
            {showQr?.pairingCode && <p className="muted small">{tr('Código de pareamento', 'Pairing code')}: <b>{showQr.pairingCode}</b></p>}
          </div>
        )}
      </section>
    </div>
  );
}
