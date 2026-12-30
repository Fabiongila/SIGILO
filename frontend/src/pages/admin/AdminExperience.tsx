import { useCallback, useEffect, useMemo, useState, type FormEvent, type ReactNode } from 'react';
import {
  createCandidate, createDevice, createElection, createVoter, getCurrentAccount,
  importVoters, listBiometricSessions, listCandidates, listDevices, listElections,
  listVoters, login, logout, retryBiometricSession, rotateDeviceToken,
  startBiometricSession, updateElection, type ApiAccount, type ApiBiometricSession,
  type ApiCandidate, type ApiDevice, type ApiElection, type ApiVoter,
} from '../../services/adminApi';
import { ApiError } from '../../services/apiClient';

type Section = 'dashboard' | 'voters' | 'elections' | 'candidates' | 'biometrics' | 'devices' | 'audit' | 'results' | 'users' | 'profile' | 'settings';

const navGroups: { title: string; items: { id: Section; label: string; icon: string }[] }[] = [
  { title: 'PRINCIPAL', items: [{ id: 'dashboard', label: 'Visão geral', icon: '⌂' }, { id: 'elections', label: 'Eleições', icon: '▤' }, { id: 'voters', label: 'Cidadãos', icon: '♙' }, { id: 'candidates', label: 'Candidatos e opções', icon: '◇' }] },
  { title: 'OPERAÇÃO', items: [{ id: 'biometrics', label: 'Sessões biométricas', icon: '⌁' }, { id: 'devices', label: 'Dispositivos', icon: '▣' }, { id: 'results', label: 'Resultados', icon: '▥' }, { id: 'audit', label: 'Auditoria', icon: '◷' }] },
  { title: 'SISTEMA', items: [{ id: 'users', label: 'Utilizadores', icon: '♧' }, { id: 'profile', label: 'Meu perfil', icon: '◉' }, { id: 'settings', label: 'Configurações', icon: '⚙' }] },
];

const sectionTitles: Record<Section, string> = {
  dashboard: 'Visão geral', voters: 'Cidadãos', elections: 'Eleições', candidates: 'Candidatos e opções',
  biometrics: 'Sessões biométricas', devices: 'Dispositivos', audit: 'Auditoria', results: 'Resultados',
  users: 'Utilizadores', profile: 'Meu perfil', settings: 'Configurações',
};

const emptyVoter = { registration_number: '', full_name: '', date_of_birth: '', sex: '', province: '', municipality: '' };
type ElectionForm = { title: string; description: string; starts_at: string; ends_at: string; minimum_age: string };
type CandidateForm = { election: string; name: string; description: string; display_order: string };
type ConfirmationDialog = { title: string; message: string; confirmLabel: string; onConfirm: () => Promise<void> };

function messageFor(error: unknown) {
  if (error instanceof ApiError) return error.message;
  return 'Ocorreu um erro inesperado. Tente novamente.';
}

export function AdminExperience() {
  const [token, setToken] = useState(() => sessionStorage.getItem('sivab.admin.token'));
  const [account, setAccount] = useState<ApiAccount | null>(null);
  const [section, setSection] = useState<Section>('dashboard');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [voters, setVoters] = useState<ApiVoter[]>([]);
  const [elections, setElections] = useState<ApiElection[]>([]);
  const [candidates, setCandidates] = useState<ApiCandidate[]>([]);
  const [devices, setDevices] = useState<ApiDevice[]>([]);
  const [sessions, setSessions] = useState<ApiBiometricSession[]>([]);
  const [showVoterForm, setShowVoterForm] = useState(false);
  const [showElectionForm, setShowElectionForm] = useState(false);
  const [showCandidateForm, setShowCandidateForm] = useState(false);
  const [showDeviceForm, setShowDeviceForm] = useState(false);
  const [voterForm, setVoterForm] = useState(emptyVoter);
  const [electionForm, setElectionForm] = useState({ title: '', description: '', starts_at: '', ends_at: '', minimum_age: '18' });
  const [candidateForm, setCandidateForm] = useState({ election: '', name: '', description: '', display_order: '1' });
  const [deviceForm, setDeviceForm] = useState({ id: '', name: '' });
  const [tokenReveal, setTokenReveal] = useState('');
  const [confirmation, setConfirmation] = useState<ConfirmationDialog | null>(null);
  const [candidateElection, setCandidateElection] = useState('');

  useEffect(() => {
    if (!confirmation) return;
    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === 'Escape') setConfirmation(null);
    }
    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, [confirmation]);

  const refresh = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setError('');
    try {
      const [voterPage, electionPage, candidatePage, devicePage, sessionPage, profile] = await Promise.all([
        listVoters(), listElections(), listCandidates(), listDevices(), listBiometricSessions(), getCurrentAccount(),
      ]);
      setVoters(voterPage.results);
      setElections(electionPage.results);
      setCandidates(candidatePage.results);
      setDevices(devicePage.results);
      setSessions(sessionPage.results);
      setAccount(profile);
    } catch (loadError) {
      setError(messageFor(loadError));
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => { void refresh(); }, [refresh]);

  const activeCandidates = useMemo(
    () => candidates.filter(candidate => !candidateElection || candidate.election === candidateElection),
    [candidates, candidateElection],
  );

  async function submitLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setLoading(true);
    setError('');
    try {
      const result = await login(String(form.get('username') || ''), String(form.get('password') || ''));
      sessionStorage.setItem('sivab.admin.token', result.token);
      setToken(result.token);
      setAccount(result.user);
    } catch (loginError) {
      setError(messageFor(loginError));
    } finally {
      setLoading(false);
    }
  }

  async function signOut() {
    try { await logout(); } catch { /* Token may already have expired. */ }
    sessionStorage.removeItem('sivab.admin.token');
    setToken(null);
    setAccount(null);
  }

  async function submitVoter(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    try {
      await createVoter({ ...voterForm, date_of_birth: voterForm.date_of_birth || null });
      setNotice('Cidadão criado. Foi criada uma sessão biométrica pendente.');
      setShowVoterForm(false);
      setVoterForm(emptyVoter);
      await refresh();
    } catch (saveError) { setError(messageFor(saveError)); }
  }

  async function submitElection(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    try {
      const created = await createElection({
        title: electionForm.title,
        description: electionForm.description,
        starts_at: new Date(electionForm.starts_at).toISOString(),
        ends_at: new Date(electionForm.ends_at).toISOString(),
        rules: { minimum_age: Number(electionForm.minimum_age) },
      });
      setShowElectionForm(false);
      await refresh();
      setCandidateElection(created.id);
      setCandidateForm({ election: created.id, name: '', description: '', display_order: '1' });
      setShowCandidateForm(true);
      setSection('candidates');
      setNotice('Eleição criada. Adicione pelo menos uma opção para poder publicá-la.');
    } catch (saveError) { setError(messageFor(saveError)); }
  }

  async function submitCandidate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    try {
      await createCandidate({ ...candidateForm, display_order: Number(candidateForm.display_order) });
      setNotice('Opção adicionada à eleição.');
      setShowCandidateForm(false);
      setCandidateForm({ ...candidateForm, name: '', description: '', display_order: String(Number(candidateForm.display_order) + 1) });
      await refresh();
    } catch (saveError) { setError(messageFor(saveError)); }
  }

  async function submitDevice(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    try {
      const device = await createDevice(deviceForm);
      setTokenReveal(device.token || 'O token não foi devolvido pela API. Rode a credencial.');
      setNotice('Dispositivo registado. Copie a credencial agora; ela não será apresentada novamente.');
      setShowDeviceForm(false);
      setDeviceForm({ id: '', name: '' });
      await refresh();
    } catch (saveError) { setError(messageFor(saveError)); }
  }

  function changeElectionStatus(election: ApiElection) {
    const next = election.status === 'draft' ? 'published' : election.status === 'published' ? 'active' : election.status === 'active' ? 'closed' : null;
    if (!next) return;
    const actionName = next === 'published' ? 'publicar' : next === 'active' ? 'activar' : 'encerrar';
    setConfirmation({
      title: 'Confirmar alteração da eleição',
      message: `Pretende ${actionName} “${election.title}”? A alteração será enviada ao backend.`,
      confirmLabel: next === 'published' ? 'Publicar eleição' : next === 'active' ? 'Activar eleição' : 'Encerrar eleição',
      onConfirm: async () => {
        setError('');
        try {
          await updateElection(election.id, { status: next });
          setNotice(`Estado da eleição actualizado para ${next}.`);
          await refresh();
        } catch (stateError) { setError(messageFor(stateError)); }
      },
    });
  }

  function rotateToken(device: ApiDevice) {
    setConfirmation({
      title: 'Rodar credencial do dispositivo',
      message: `A credencial actual de “${device.name}” deixará de funcionar. O novo token será apresentado uma única vez.`,
      confirmLabel: 'Rodar credencial',
      onConfirm: async () => {
        setError('');
        try {
          const result = await rotateDeviceToken(device.id);
          setTokenReveal(result.token);
          setNotice(`Credencial de ${device.name} rodada. Copie o novo token agora.`);
          await refresh();
        } catch (rotateError) { setError(messageFor(rotateError)); }
      },
    });
  }

  async function runConfirmation() {
    if (!confirmation) return;
    const action = confirmation.onConfirm;
    setConfirmation(null);
    await action();
  }

  async function startSession(session: ApiBiometricSession) {
    const activeDevice = devices.find(device => device.is_active && device.status === 'online');
    if (!activeDevice) { setError('Não há dispositivo activo online para receber esta sessão.'); return; }
    setError('');
    try {
      await startBiometricSession(session.id, activeDevice.id);
      setNotice(`Sessão enviada para ${activeDevice.name}.`);
      await refresh();
    } catch (startError) { setError(messageFor(startError)); }
  }

  async function retrySession(session: ApiBiometricSession) {
    setError('');
    try {
      await retryBiometricSession(session.id);
      setNotice('Sessão biométrica reiniciada. Seleccione um dispositivo online para a enfileirar.');
      await refresh();
    } catch (retryError) { setError(messageFor(retryError)); }
  }

  async function handleCsv(file?: File) {
    if (!file) return;
    setError('');
    try {
      const result = await importVoters(file);
      setNotice(`${result.created} cidadãos importados. Cada registo tem uma sessão biométrica pendente.`);
      await refresh();
    } catch (importError) { setError(messageFor(importError)); }
  }

  if (!token) {
    return (
      <div className="admin-login-page">
        <a className="admin-back-link" href="/">← Voltar ao portal do cidadão</a>
        <section className="admin-login-card">
          <span className="admin-logo">SS</span>
          <p className="admin-eyebrow">Área reservada</p>
          <h1>Acesso administrativo</h1>
          <p>Entre com a conta de operador para gerir o sistema.</p>
          {error && <div className="admin-alert error" role="alert">{error}</div>}
          <form className="admin-login-form" onSubmit={event => void submitLogin(event)}>
            <label>Utilizador<input name="username" autoComplete="username" required /></label>
            <label>Palavra-passe<input name="password" type="password" autoComplete="current-password" required /></label>
            <button className="admin-primary-button" disabled={loading}>{loading ? 'A autenticar…' : 'Entrar'}</button>
          </form>
          <small className="admin-login-foot">A sessão é mantida apenas neste separador do navegador.</small>
        </section>
      </div>
    );
  }

  return (
    <div className="admin-app">
      <aside className="admin-sidebar">
        <a className="admin-brand" href="/" aria-label="Voltar ao portal cidadão"><span className="admin-logo">SS</span><span><strong>SIVAB-SIGILO</strong><small>Administração</small></span></a>
        <nav aria-label="Navegação administrativa">
          {navGroups.map(group => (
            <div className="admin-nav-group" key={group.title}>
              <p>{group.title}</p>
              {group.items.map(item => <button className={`admin-nav-item ${section === item.id ? 'active' : ''}`} type="button" key={item.id} onClick={() => { setSection(item.id); setError(''); setNotice(''); }}><span aria-hidden="true">{item.icon}</span>{item.label}</button>)}
            </div>
          ))}
        </nav>
        <div className="admin-sidebar-bottom"><a href="/">Abrir portal cidadão ↗</a><button type="button" onClick={() => void signOut()}>Terminar sessão</button></div>
      </aside>

      <main className="admin-main">
        <header className="admin-topbar"><div><span className="admin-top-eyebrow">SIVAB-SIGILO / Administração</span><h1>{sectionTitles[section]}</h1></div><div className="admin-user-chip"><span className="admin-avatar">{account?.username.slice(0, 1).toUpperCase() || 'A'}</span><span><strong>{account?.username || 'Administrador'}</strong><small>{account?.roles.join(', ') || 'Operador'}</small></span></div></header>
        <div className="admin-content">
          {error && <div className="admin-alert error" role="alert"><span>{error}</span><button type="button" onClick={() => setError('')} aria-label="Fechar mensagem">×</button></div>}
          {notice && <div className="admin-alert success" role="status"><span>{notice}</span><button type="button" onClick={() => setNotice('')} aria-label="Fechar mensagem">×</button></div>}
          {loading && <div className="admin-loading" role="status"><span className="loading-ring" />A carregar dados da API…</div>}

          {section === 'dashboard' && <Dashboard voters={voters} elections={elections} devices={devices} sessions={sessions} onNavigate={setSection} />}
          {section === 'voters' && <VotersPage voters={voters} sessions={sessions} showForm={showVoterForm} setShowForm={setShowVoterForm} form={voterForm} setForm={setVoterForm} onSubmit={submitVoter} onCsv={handleCsv} />}
          {section === 'elections' && <ElectionsPage elections={elections} candidates={candidates} showForm={showElectionForm} setShowForm={setShowElectionForm} form={electionForm} setForm={setElectionForm} onSubmit={submitElection} onChangeStatus={changeElectionStatus} onAddCandidates={election => { setCandidateElection(election.id); setCandidateForm({ election: election.id, name: '', description: '', display_order: String(candidates.filter(candidate => candidate.election === election.id).length + 1) }); setShowCandidateForm(true); setSection('candidates'); }} />}
          {section === 'candidates' && <CandidatesPage elections={elections} candidates={activeCandidates} selectedElection={candidateElection} setSelectedElection={setCandidateElection} showForm={showCandidateForm} setShowForm={setShowCandidateForm} form={candidateForm} setForm={setCandidateForm} onSubmit={submitCandidate} />}
          {section === 'biometrics' && <BiometricsPage sessions={sessions} devices={devices} onStart={startSession} onRetry={retrySession} />}
          {section === 'devices' && <DevicesPage devices={devices} showForm={showDeviceForm} setShowForm={setShowDeviceForm} form={deviceForm} setForm={setDeviceForm} onSubmit={submitDevice} onRotate={rotateToken} />}
          {section === 'audit' && <UnavailableModule title="Auditoria" detail="O backend ainda não expõe endpoints de consulta da auditoria. Os eventos estão a ser registados internamente, mas esta tela aguarda uma API de leitura com filtros e paginação." />}
          {section === 'results' && <UnavailableModule title="Resultados eleitorais" detail="A API de apuramento e resultados ainda não está implementada. Esta área ficará disponível quando o backend expuser os totais e regras de publicação." />}
          {section === 'users' && <UnavailableModule title="Gestão de utilizadores" detail="A API actual permite autenticação e consulta do perfil, mas ainda não permite criar utilizadores, alterar permissões ou gerir contas." />}
          {section === 'profile' && <ProfilePage account={account} />}
          {section === 'settings' && <SettingsPage />}
        </div>
      </main>
      {confirmation && <div className="modal-backdrop" role="presentation" onMouseDown={event => { if (event.target === event.currentTarget) setConfirmation(null); }}><section className="token-modal confirmation-modal" role="dialog" aria-modal="true" aria-labelledby="confirm-dialog-title" aria-describedby="confirm-dialog-message"><span className="status-symbol warning">?</span><p className="admin-eyebrow">Confirmação necessária</p><h2 id="confirm-dialog-title">{confirmation.title}</h2><p id="confirm-dialog-message">{confirmation.message}</p><div className="confirmation-dialog-actions"><button className="admin-secondary-button" type="button" onClick={() => setConfirmation(null)}>Cancelar</button><button className="admin-primary-button" type="button" autoFocus onClick={() => void runConfirmation()}>{confirmation.confirmLabel}</button></div></section></div>}
      {tokenReveal && <div className="modal-backdrop" role="presentation"><section className="token-modal" role="dialog" aria-modal="true" aria-labelledby="token-title"><span className="status-symbol info">!</span><p className="eyebrow">Credencial de dispositivo</p><h2 id="token-title">Copie este token agora</h2><p>Por segurança, a API só apresenta a credencial ao criar ou rodar o token.</p><code>{tokenReveal}</code><button className="admin-primary-button" type="button" onClick={() => { void navigator.clipboard?.writeText(tokenReveal); setNotice('Token copiado para a área de transferência.'); }}>Copiar token</button><button className="admin-text-button" type="button" onClick={() => setTokenReveal('')}>Fechar</button></section></div>}
    </div>
  );
}

function Dashboard({ voters, elections, devices, sessions, onNavigate }: { voters: ApiVoter[]; elections: ApiElection[]; devices: ApiDevice[]; sessions: ApiBiometricSession[]; onNavigate: (section: Section) => void }) {
  const active = elections.filter(election => election.status === 'active').length;
  const online = devices.filter(device => device.status === 'online').length;
  const pending = sessions.filter(session => ['pending', 'queued', 'in_progress'].includes(session.status)).length;
  return <>
    <div className="admin-welcome"><div><p className="admin-eyebrow">Resumo operacional</p><h2>Bem-vindo ao painel de gestão</h2><p>Consulte o estado actual do sistema e avance para uma área de trabalho.</p></div><button className="admin-secondary-button" type="button" onClick={() => onNavigate('devices')}>Ver dispositivos →</button></div>
    <div className="metric-grid"><Metric label="Cidadãos registados" value={String(voters.length)} helper="Registos acessíveis" icon="♙" /><Metric label="Eleições activas" value={String(active)} helper={`${elections.length} no total`} icon="▤" /><Metric label="Sessões biométricas" value={String(pending)} helper="Pendentes ou em curso" icon="⌁" /><Metric label="Dispositivos online" value={`${online}/${devices.length}`} helper="Estado da última comunicação" icon="▣" /></div>
    <div className="admin-dashboard-grid"><section className="admin-panel"><div className="panel-heading"><div><h3>Eleições recentes</h3><p>Estado dos processos configurados</p></div><button className="admin-text-button" type="button" onClick={() => onNavigate('elections')}>Ver todas</button></div>{elections.length ? <div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>Eleição</th><th>Período de início</th><th>Estado</th></tr></thead><tbody>{elections.slice(0, 5).map(election => <tr key={election.id}><td><strong>{election.title}</strong><small>{election.description || 'Sem descrição'}</small></td><td>{formatDate(election.starts_at)}</td><td><StatusBadge status={election.status} /></td></tr>)}</tbody></table></div> : <EmptyState title="Sem eleições" text="Crie uma eleição para começar a configurar o processo." action={<button className="admin-secondary-button" onClick={() => onNavigate('elections')}>Abrir eleições</button>} />}</section><section className="admin-panel"><div className="panel-heading"><div><h3>Estado dos postos</h3><p>Última comunicação autenticada</p></div><button className="admin-text-button" type="button" onClick={() => onNavigate('devices')}>Gerir</button></div>{devices.length ? <div className="device-summary-list">{devices.slice(0, 5).map(device => <div className="device-summary-row" key={device.id}><span className="device-small-icon">▣</span><span><strong>{device.name}</strong><small>{device.id} · {device.last_seen_at ? `Visto ${formatDate(device.last_seen_at)}` : 'Ainda sem comunicação'}</small></span><StatusBadge status={device.status} /></div>)}</div> : <EmptyState title="Nenhum posto registado" text="Registe um dispositivo para iniciar sessões biométricas." action={<button className="admin-secondary-button" onClick={() => onNavigate('devices')}>Registar dispositivo</button>} />}</section></div>
  </>;
}

function Metric({ label, value, helper, icon }: { label: string; value: string; helper: string; icon: string }) {
  return <article className="metric-card"><span className="metric-icon">{icon}</span><div><p>{label}</p><strong>{value}</strong><small>{helper}</small></div></article>;
}

function VotersPage({ voters, sessions, showForm, setShowForm, form, setForm, onSubmit, onCsv }: { voters: ApiVoter[]; sessions: ApiBiometricSession[]; showForm: boolean; setShowForm: (show: boolean) => void; form: typeof emptyVoter; setForm: (form: typeof emptyVoter) => void; onSubmit: (event: FormEvent<HTMLFormElement>) => void; onCsv: (file?: File) => void }) {
  const [search, setSearch] = useState('');
  const sessionByVoter = new Map(sessions.map(session => [session.voter, session]));
  const filteredVoters = voters.filter(voter => `${voter.full_name} ${voter.registration_number} ${voter.municipality}`.toLocaleLowerCase().includes(search.toLocaleLowerCase()));
  return <>
    <PageHeading title="Cidadãos" description="Registos pessoais e estado do respectivo cadastro biométrico." actions={<><label className="admin-secondary-button file-button">Importar CSV<input type="file" accept=".csv,text/csv" onChange={event => { onCsv(event.target.files?.[0]); event.currentTarget.value = ''; }} /></label><button className="admin-primary-button" type="button" onClick={() => setShowForm(!showForm)}>+ Registar cidadão</button></>} />
    {showForm && <form className="admin-form-card" onSubmit={event => void onSubmit(event)}><div className="panel-heading"><div><h3>Novo cidadão</h3><p>O backend cria também uma sessão biométrica pendente.</p></div><button className="admin-text-button" type="button" onClick={() => setShowForm(false)}>Fechar</button></div><div className="admin-form-grid"><TextField label="Nome completo" value={form.full_name} required onChange={value => setForm({ ...form, full_name: value })} /><TextField label="Número do BI" value={form.registration_number} required onChange={value => setForm({ ...form, registration_number: value.toUpperCase() })} /><TextField label="Data de nascimento" value={form.date_of_birth} type="date" onChange={value => setForm({ ...form, date_of_birth: value })} /><SelectField label="Sexo" value={form.sex} options={['F|Feminino', 'M|Masculino', 'O|Outro']} onChange={value => setForm({ ...form, sex: value })} /><TextField label="Província" value={form.province} onChange={value => setForm({ ...form, province: value })} /><TextField label="Município" value={form.municipality} onChange={value => setForm({ ...form, municipality: value })} /></div><button className="admin-primary-button" type="submit">Guardar cidadão</button></form>}
    <section className="admin-panel"><div className="panel-heading"><div><h3>Lista de cidadãos</h3><p>{filteredVoters.length} de {voters.length} registos</p></div><input className="table-search" aria-label="Pesquisar cidadãos" placeholder="Pesquisar por nome ou BI" value={search} onChange={event => setSearch(event.target.value)} /></div>{filteredVoters.length ? <div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>Cidadão</th><th>Número do BI</th><th>Localidade</th><th>Biometria</th><th>Estado</th></tr></thead><tbody>{filteredVoters.map(voter => { const session = sessionByVoter.get(voter.id); return <tr key={voter.id}><td><strong>{voter.full_name}</strong><small>{voter.date_of_birth || 'Data de nascimento não indicada'}</small></td><td>{voter.registration_number}</td><td>{[voter.municipality, voter.province].filter(Boolean).join(', ') || '—'}</td><td>{session ? <StatusBadge status={session.status} /> : voter.biometric_session_id ? <span className="admin-muted">Sessão criada</span> : <span className="admin-muted">Sem sessão</span>}</td><td><StatusBadge status={voter.is_active ? 'activo' : 'inactivo'} /></td></tr>; })}</tbody></table></div> : <EmptyState title={voters.length ? 'Sem resultados' : 'Ainda não há cidadãos'} text={voters.length ? 'Tente outro nome ou número de BI.' : 'Crie um registo ou importe um ficheiro CSV.'} />}</section>
  </>;
}

function ElectionsPage({ elections, candidates, showForm, setShowForm, form, setForm, onSubmit, onChangeStatus, onAddCandidates }: { elections: ApiElection[]; candidates: ApiCandidate[]; showForm: boolean; setShowForm: (show: boolean) => void; form: ElectionForm; setForm: (form: ElectionForm) => void; onSubmit: (event: FormEvent<HTMLFormElement>) => void; onChangeStatus: (election: ApiElection) => void; onAddCandidates: (election: ApiElection) => void }) {
  return <>
    <PageHeading title="Eleições" description="Configure datas, regras, opções e estados dos processos eleitorais." actions={<button className="admin-primary-button" type="button" onClick={() => setShowForm(!showForm)}>+ Criar eleição</button>} />
    {showForm && <form className="admin-form-card" onSubmit={event => void onSubmit(event)}><div className="panel-heading"><div><h3>Nova eleição</h3><p>Depois de guardar, vais adicionar pelo menos uma opção antes de publicar.</p></div><button className="admin-text-button" type="button" onClick={() => setShowForm(false)}>Fechar</button></div><div className="admin-form-grid"><TextField label="Título" value={form.title} required onChange={value => setForm({ ...form, title: value })} /><TextField label="Idade mínima" value={form.minimum_age} type="number" onChange={value => setForm({ ...form, minimum_age: value })} /><TextField label="Início" value={form.starts_at} type="datetime-local" required onChange={value => setForm({ ...form, starts_at: value })} /><TextField label="Encerramento" value={form.ends_at} type="datetime-local" required onChange={value => setForm({ ...form, ends_at: value })} /><TextField label="Descrição" value={form.description} onChange={value => setForm({ ...form, description: value })} /></div><button className="admin-primary-button" type="submit">Guardar e adicionar opções</button></form>}
    <section className="admin-panel"><div className="panel-heading"><div><h3>Processos eleitorais</h3><p>{elections.length} eleições</p></div></div>{elections.length ? <div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>Eleição</th><th>Período</th><th>Opções</th><th>Estado</th><th>Acção</th></tr></thead><tbody>{elections.map(election => { const count = candidates.filter(candidate => candidate.election === election.id).length; return <tr key={election.id}><td><strong>{election.title}</strong><small>{election.description || 'Sem descrição'}</small></td><td>{formatDate(election.starts_at)}<small>até {formatDate(election.ends_at)}</small></td><td>{count}</td><td><StatusBadge status={election.status} /></td><td>{election.status === 'draft' && count === 0 ? <button className="table-action" type="button" onClick={() => onAddCandidates(election)}>Adicionar opções</button> : election.status === 'draft' || election.status === 'published' || election.status === 'active' ? <button className="table-action" type="button" onClick={() => onChangeStatus(election)}>{election.status === 'draft' ? 'Publicar' : election.status === 'published' ? 'Activar' : 'Encerrar'}</button> : <span className="admin-muted">—</span>}</td></tr>; })}</tbody></table></div> : <EmptyState title="Sem eleições configuradas" text="Crie uma eleição em rascunho e adicione as opções antes de publicar." />}</section>
  </>;
}

function CandidatesPage({ elections, candidates, selectedElection, setSelectedElection, showForm, setShowForm, form, setForm, onSubmit }: { elections: ApiElection[]; candidates: ApiCandidate[]; selectedElection: string; setSelectedElection: (id: string) => void; showForm: boolean; setShowForm: (show: boolean) => void; form: CandidateForm; setForm: (form: CandidateForm) => void; onSubmit: (event: FormEvent<HTMLFormElement>) => void }) {
  return <>
    <PageHeading title="Candidatos e opções" description="A API só permite gerir opções de eleições em rascunho." actions={<button className="admin-primary-button" disabled={!elections.some(election => election.status === 'draft')} type="button" onClick={() => setShowForm(!showForm)}>+ Adicionar opção</button>} />
    <div className="admin-filter-row"><label>Eleição<select value={selectedElection} onChange={event => setSelectedElection(event.target.value)}><option value="">Todas</option>{elections.map(election => <option key={election.id} value={election.id}>{election.title}</option>)}</select></label><span>{candidates.length} opções</span></div>
    {showForm && <form className="admin-form-card" onSubmit={event => void onSubmit(event)}><div className="panel-heading"><div><h3>Nova opção</h3><p>A API actual ainda não recebe ficheiros de fotografia.</p></div><button className="admin-text-button" type="button" onClick={() => setShowForm(false)}>Fechar</button></div><div className="admin-form-grid"><SelectField label="Eleição em rascunho" value={form.election} options={elections.filter(election => election.status === 'draft').map(election => `${election.id}|${election.title}`)} onChange={value => setForm({ ...form, election: value })} /><TextField label="Nome" value={form.name} required onChange={value => setForm({ ...form, name: value })} /><TextField label="Ordem de apresentação" type="number" value={form.display_order} onChange={value => setForm({ ...form, display_order: value })} /><TextField label="Descrição" value={form.description} onChange={value => setForm({ ...form, description: value })} /></div><button className="admin-primary-button" type="submit">Guardar opção</button></form>}
    <section className="admin-panel"><div className="panel-heading"><div><h3>Opções registadas</h3><p>Sem fotografia na resposta actual da API</p></div></div>{candidates.length ? <div className="candidate-admin-list">{candidates.map(candidate => <article className="candidate-admin-card" key={candidate.id}><span className="candidate-admin-avatar">{candidate.name.slice(0, 1).toUpperCase()}</span><span className="candidate-admin-copy"><strong>{candidate.name}</strong><small>{elections.find(election => election.id === candidate.election)?.title || 'Eleição'} · ordem {candidate.display_order}</small><p>{candidate.description || 'Sem descrição'}</p></span><StatusBadge status={candidate.is_active ? 'activo' : 'inactivo'} /></article>)}</div> : <EmptyState title="Sem opções para apresentar" text="Seleccione uma eleição em rascunho e adicione candidatos ou opções." />}</section>
  </>;
}

function BiometricsPage({ sessions, devices, onStart, onRetry }: { sessions: ApiBiometricSession[]; devices: ApiDevice[]; onStart: (session: ApiBiometricSession) => void; onRetry: (session: ApiBiometricSession) => void }) {
  return <><PageHeading title="Sessões biométricas" description="Acompanhe o estado das sessões e envie operações para um posto online." /><section className="admin-panel"><div className="panel-heading"><div><h3>Fila de registo biométrico</h3><p>As respostas não incluem templates biométricos.</p></div><span className="panel-counter">{sessions.length} sessões</span></div>{sessions.length ? <div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>Cidadão</th><th>Posto</th><th>Estado</th><th>Expira</th><th>Acção</th></tr></thead><tbody>{sessions.map(session => <tr key={session.id}><td><strong>{session.voter_name}</strong><small>{session.registration_number}</small></td><td>{session.device_id || 'Não seleccionado'}</td><td><StatusBadge status={session.status} />{session.failure_code && <small>{session.failure_code}</small>}</td><td>{session.expires_at ? formatDate(session.expires_at) : '—'}</td><td>{session.status === 'pending' ? <button className="table-action" type="button" disabled={!devices.some(device => device.status === 'online' && device.is_active)} onClick={() => void onStart(session)}>Enviar ao posto</button> : session.status === 'failed' ? <button className="table-action" type="button" onClick={() => void onRetry(session)}>Repetir</button> : <span className="admin-muted">—</span>}</td></tr>)}</tbody></table></div> : <EmptyState title="Sem sessões biométricas" text="Ao registar um cidadão, o backend cria a sessão pendente automaticamente." />}</section></>;
}

function DevicesPage({ devices, showForm, setShowForm, form, setForm, onSubmit, onRotate }: { devices: ApiDevice[]; showForm: boolean; setShowForm: (show: boolean) => void; form: { id: string; name: string }; setForm: (form: { id: string; name: string }) => void; onSubmit: (event: FormEvent<HTMLFormElement>) => void; onRotate: (device: ApiDevice) => void }) {
  return <>
    <PageHeading title="Dispositivos" description="Registe postos e rode credenciais individuais, que são apresentadas uma única vez." actions={<button className="admin-primary-button" type="button" onClick={() => setShowForm(!showForm)}>+ Registar dispositivo</button>} />
    {showForm && <form className="admin-form-card" onSubmit={event => void onSubmit(event)}><div className="panel-heading"><div><h3>Novo posto</h3><p>Use um ID estável e igual ao configurado no ESP32.</p></div><button type="button" className="admin-text-button" onClick={() => setShowForm(false)}>Fechar</button></div><div className="admin-form-grid"><TextField label="ID do dispositivo" value={form.id} required onChange={value => setForm({ ...form, id: value })} /><TextField label="Nome do posto" value={form.name} required onChange={value => setForm({ ...form, name: value })} /></div><button className="admin-primary-button" type="submit">Registar e gerar token</button></form>}
    <section className="admin-panel"><div className="panel-heading"><div><h3>Postos registados</h3><p>{devices.length} dispositivos</p></div></div>{devices.length ? <div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>Posto</th><th>ID do dispositivo</th><th>Estado</th><th>Última comunicação</th><th>Acção</th></tr></thead><tbody>{devices.map(device => <tr key={device.id}><td><strong>{device.name}</strong></td><td><code>{device.id}</code></td><td><StatusBadge status={device.status} /></td><td>{device.last_seen_at ? formatDate(device.last_seen_at) : 'Ainda sem comunicação'}</td><td><button className="table-action" type="button" onClick={() => void onRotate(device)}>Rodar credencial</button></td></tr>)}</tbody></table></div> : <EmptyState title="Nenhum dispositivo registado" text="Registe o ESP32 do posto para poder encaminhar sessões biométricas." />}</section>
  </>;
}

function PageHeading({ title, description, actions }: { title: string; description: string; actions?: ReactNode }) {
  return <div className="admin-page-heading"><div><p className="admin-eyebrow">Gestão do sistema</p><h2>{title}</h2><p>{description}</p></div><div className="admin-heading-actions">{actions}</div></div>;
}

function StatusBadge({ status }: { status: string }) {
  const state = status.toLowerCase();
  const positive = ['active', 'online', 'completed', 'published', 'activo'].includes(state);
  const negative = ['failed', 'offline', 'revoked', 'cancelled', 'closed', 'inactivo'].includes(state);
  const labels: Record<string, string> = { draft: 'Rascunho', published: 'Publicada', active: 'Activa', closed: 'Encerrada', cancelled: 'Cancelada', pending: 'Pendente', queued: 'Na fila', in_progress: 'Em curso', completed: 'Concluída', failed: 'Falhada', online: 'Online', offline: 'Offline', revoked: 'Revogado', activo: 'Activo', inactivo: 'Inactivo' };
  return <span className={`admin-status ${positive ? 'positive' : negative ? 'negative' : 'neutral'}`}><i />{labels[state] || status}</span>;
}

function TextField({ label, value, onChange, required = false, type = 'text' }: { label: string; value: string; onChange: (value: string) => void; required?: boolean; type?: string }) {
  return <label className="admin-field">{label}<input type={type} value={value} required={required} onChange={event => onChange(event.target.value)} /></label>;
}

function SelectField({ label, value, options, onChange }: { label: string; value: string; options: string[]; onChange: (value: string) => void }) {
  return <label className="admin-field">{label}<select value={value} onChange={event => onChange(event.target.value)}><option value="">Seleccione</option>{options.map(option => { const [key, text] = option.includes('|') ? option.split('|', 2) : [option, option]; return <option value={key} key={key}>{text}</option>; })}</select></label>;
}

function EmptyState({ title, text, action }: { title: string; text: string; action?: ReactNode }) {
  return <div className="admin-empty"><span className="admin-empty-icon">—</span><strong>{title}</strong><p>{text}</p>{action}</div>;
}

function UnavailableModule({ title, detail }: { title: string; detail: string }) {
  return <><PageHeading title={title} description="Área administrativa" /><section className="admin-panel"><div className="module-unavailable"><span className="status-symbol info">i</span><h3>Endpoint ainda não disponível</h3><p>{detail}</p><span className="module-tag">Backend pendente</span></div></section></>;
}

function ProfilePage({ account }: { account: ApiAccount | null }) {
  return <><PageHeading title="Meu perfil" description="Dados devolvidos pela sessão autenticada." /><section className="admin-panel profile-card"><span className="profile-large-avatar">{account?.username.slice(0, 1).toUpperCase() || 'A'}</span><dl><div><dt>Utilizador</dt><dd>{account?.username || '—'}</dd></div><div><dt>E-mail</dt><dd>{account?.email || '—'}</dd></div><div><dt>Função</dt><dd>{account?.roles.join(', ') || (account?.is_staff ? 'Staff' : '—')}</dd></div></dl></section></>;
}

function SettingsPage() {
  return <><PageHeading title="Configurações" description="Configurações operacionais actualmente disponíveis." /><section className="admin-panel settings-list"><article><div><strong>Idioma</strong><small>Interface administrativa</small></div><span>Português</span></article><article><div><strong>Fuso horário</strong><small>Datas e horas apresentadas pelo sistema</small></div><span>Africa/Luanda</span></article><article><div><strong>Integração biométrica</strong><small>Captura e sincronização são geridas por sessão e dispositivo</small></div><span>API activa</span></article><p>As configurações eleitorais são editadas em cada eleição. A API ainda não oferece um endpoint para guardar preferências gerais.</p></section></>;
}

function formatDate(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat('pt-AO', { dateStyle: 'medium', timeStyle: 'short' }).format(date);
}
