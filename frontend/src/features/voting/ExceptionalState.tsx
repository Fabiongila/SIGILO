import type { ReactNode } from 'react';

export type ExceptionalStateCode =
  | 'fingerprint-unrecognized'
  | 'not-eligible'
  | 'already-voted'
  | 'election-not-started'
  | 'election-closed'
  | 'sensor-offline'
  | 'network-error'
  | 'session-expired'
  | 'submission-unknown'
  | 'processing-error'
  | 'cancelled'
  | 'recovery'
  | 'operator-login-required';

type StateCopy = {
  eyebrow: string;
  title: string;
  message: string;
  next: string;
  icon: string;
  tone: 'info' | 'warning' | 'error';
};

export const exceptionalStates: Record<ExceptionalStateCode, StateCopy> = {
  'fingerprint-unrecognized': {
    eyebrow: 'Identificação biométrica', title: 'Não conseguimos reconhecer a impressão',
    message: 'Limpe e seque o dedo e tente novamente. Se o problema continuar, peça ajuda ao operador.',
    next: 'A sua participação ainda não foi registada.', icon: '!', tone: 'warning',
  },
  'not-eligible': {
    eyebrow: 'Verificação de elegibilidade', title: 'Não é possível continuar nesta eleição',
    message: 'O sistema não confirmou a elegibilidade para esta eleição. Peça ao operador para verificar o seu registo.',
    next: 'Nenhuma escolha foi submetida.', icon: 'i', tone: 'warning',
  },
  'already-voted': {
    eyebrow: 'Estado da participação', title: 'Já existe uma participação registada',
    message: 'O sistema encontrou uma participação para esta eleição. Se considerar que isto está incorrecto, peça assistência.',
    next: 'Não volte a iniciar a votação sem confirmar o estado com o operador.', icon: '✓', tone: 'info',
  },
  'election-not-started': {
    eyebrow: 'Estado da eleição', title: 'A votação ainda não começou',
    message: 'O período desta eleição ainda não está aberto. O operador pode confirmar a data e hora de início.',
    next: 'Pode regressar ao início.', icon: '◷', tone: 'info',
  },
  'election-closed': {
    eyebrow: 'Estado da eleição', title: 'Esta eleição já encerrou',
    message: 'O período de votação terminou. Esta eleição não está a receber novas participações.',
    next: 'Peça ajuda ao operador se esperava encontrar outra eleição.', icon: '✓', tone: 'info',
  },
  'sensor-offline': {
    eyebrow: 'Posto de votação', title: 'O sensor biométrico está indisponível',
    message: 'O posto está a tentar restabelecer a ligação ao sensor. Aguarde a orientação do operador.',
    next: 'Não tente repetir a leitura até o posto estar pronto.', icon: '!', tone: 'error',
  },
  'network-error': {
    eyebrow: 'Ligação ao sistema', title: 'A ligação foi interrompida',
    message: 'A operação não será repetida automaticamente. O sistema vai verificar se o pedido chegou ao servidor.',
    next: 'Aguarde e não submeta outra vez.', icon: '↗', tone: 'warning',
  },
  'session-expired': {
    eyebrow: 'Sessão expirada', title: 'Esta sessão terminou por segurança',
    message: 'Peça ao operador para iniciar uma nova sessão e confirmar o estado da operação anterior.',
    next: 'O sistema não deve criar uma segunda participação.', icon: '◷', tone: 'warning',
  },
  'submission-unknown': {
    eyebrow: 'A confirmar operação', title: 'Ainda estamos a verificar o resultado',
    message: 'A resposta do servidor não chegou a tempo. Estamos a verificar se a participação foi registada.',
    next: 'Não volte a submeter. Espere pela confirmação do operador.', icon: '…', tone: 'warning',
  },
  'processing-error': {
    eyebrow: 'Processamento', title: 'O sistema não concluiu esta etapa',
    message: 'A operação foi interrompida antes da confirmação final. O operador pode verificar o estado e orientar a recuperação.',
    next: 'A sua escolha não será apresentada neste ecrã.', icon: '!', tone: 'error',
  },
  cancelled: {
    eyebrow: 'Operação cancelada', title: 'Este processo foi cancelado',
    message: 'A sessão foi terminada. Se quiser continuar, peça ao operador para iniciar um novo processo.',
    next: 'Os dados temporários do ecrã foram limpos.', icon: '×', tone: 'info',
  },
  recovery: {
    eyebrow: 'Recuperação do processo', title: 'Estamos a recuperar o estado da operação',
    message: 'O posto está a confirmar se a operação foi concluída antes de permitir qualquer nova tentativa.',
    next: 'Mantenha-se no posto e siga as instruções do operador.', icon: '↻', tone: 'info',
  },
  'operator-login-required': {
    eyebrow: 'Acesso do operador', title: 'Inicie sessão para continuar',
    message: 'O registo de cidadãos é uma operação protegida. Entre com uma conta autorizada no painel administrativo.',
    next: 'Nenhum dado foi enviado ou guardado.', icon: 'i', tone: 'info',
  },
};

type ExceptionalStateProps = {
  code: ExceptionalStateCode;
  detail?: string;
  onRetry?: () => void;
  onHome: () => void;
  extraAction?: ReactNode;
};

export function ExceptionalState({ code, detail, onRetry, onHome, extraAction }: ExceptionalStateProps) {
  const state = exceptionalStates[code];
  return (
    <section className="flow-card exceptional-card" aria-live="polite">
      <div className="status-panel compact-status">
        <span className={`status-symbol ${state.tone}`} aria-hidden="true">{state.icon}</span>
        <p className="eyebrow">{state.eyebrow}</p>
        <h1>{state.title}</h1>
        <p className="status-copy">{state.message}</p>
        {detail && <p className="exception-detail" role="alert">{detail}</p>}
        <div className={`exception-next ${state.tone}`}><strong>O que fazer agora</strong><span>{state.next}</span></div>
        <div className="exception-actions">
          {onRetry && <button className="button button-primary" type="button" onClick={onRetry}>Tentar novamente</button>}
          {extraAction}
          <button className="button button-quiet" type="button" onClick={onHome}>Voltar ao início</button>
        </div>
      </div>
    </section>
  );
}
