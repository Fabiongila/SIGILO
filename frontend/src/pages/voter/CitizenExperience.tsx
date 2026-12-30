import { useEffect, useState, type FormEvent } from 'react';
import { CitizenShell } from '../../components/CitizenShell';
import { RegistrationFlow } from '../../features/voters/RegistrationFlow';
import { VotingFlow } from '../../features/voting/VotingFlow';
import { ExceptionalState, type ExceptionalStateCode } from '../../features/voting/ExceptionalState';
import { ApiError, getAdminToken } from '../../services/apiClient';
import {
  createVoter, getBiometricSession, listDevices, retryBiometricSession,
  startBiometricSession, type ApiBiometricSession, type ApiDevice,
} from '../../services/adminApi';
import type { CitizenDetails } from '../../types/citizen';

type View = 'home' | 'registration' | 'voting' | 'exception';
type RegistrationStage = 'form' | 'review' | 'created' | 'device' | 'biometric' | 'success';

const emptyCitizen: CitizenDetails = {
  fullName: '', identificationNumber: '', birthDate: '', sex: '', province: '', municipality: '',
};

export function CitizenExperience() {
  const [view, setView] = useState<View>('home');
  const [registrationStage, setRegistrationStage] = useState<RegistrationStage>('form');
  const [citizen, setCitizen] = useState<CitizenDetails>(emptyCitizen);
  const [devices, setDevices] = useState<ApiDevice[]>([]);
  const [deviceId, setDeviceId] = useState('');
  const [biometricSessionId, setBiometricSessionId] = useState<string | null>(null);
  const [biometricStatus, setBiometricStatus] = useState<ApiBiometricSession['status'] | null>(null);
  const [exceptionCode, setExceptionCode] = useState<ExceptionalStateCode>('processing-error');
  const [exceptionDetail, setExceptionDetail] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (view !== 'registration' || registrationStage !== 'biometric' || !biometricSessionId) return;
    let cancelled = false;
    const poll = async () => {
      try {
        const session = await getBiometricSession(biometricSessionId);
        if (cancelled) return;
        setBiometricStatus(session.status);
        if (session.status === 'completed') setRegistrationStage('success');
        if (session.status === 'failed') {
          setExceptionCode(session.failure_code === 'session_expired' ? 'session-expired' : 'sensor-offline');
          setExceptionDetail(session.failure_code);
          setView('exception');
        }
      } catch (error) {
        if (cancelled) return;
        apiFailure(error, 'Não foi possível consultar a sessão biométrica.');
      }
    };
    void poll();
    const interval = window.setInterval(() => void poll(), 2500);
    return () => { cancelled = true; window.clearInterval(interval); };
  }, [view, registrationStage, biometricSessionId]);

  function goHome() {
    setView('home');
    setRegistrationStage('form');
    setCitizen(emptyCitizen);
    setDevices([]);
    setDeviceId('');
    setBiometricSessionId(null);
    setBiometricStatus(null);
    setExceptionDetail('');
  }

  function showException(code: ExceptionalStateCode, detail = '') {
    setExceptionCode(code);
    setExceptionDetail(detail);
    setView('exception');
  }

  function apiFailure(error: unknown, fallback: string) {
    const code: ExceptionalStateCode = error instanceof ApiError && error.status === 0
      ? 'network-error'
      : error instanceof ApiError && (error.status === 401 || error.status === 403)
        ? 'operator-login-required'
        : 'processing-error';
    showException(code, error instanceof Error ? error.message : fallback);
  }

  function startRegistration() {
    if (!getAdminToken()) {
      showException('operator-login-required');
      return;
    }
    setCitizen(emptyCitizen);
    setDevices([]);
    setDeviceId('');
    setBiometricSessionId(null);
    setBiometricStatus(null);
    setRegistrationStage('form');
    setView('registration');
  }

  function submitRegistration(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setRegistrationStage('review');
  }

  async function createCitizen() {
    if (!getAdminToken()) {
      showException('operator-login-required');
      return;
    }
    setBusy(true);
    try {
      const created = await createVoter({
        registration_number: citizen.identificationNumber,
        full_name: citizen.fullName,
        date_of_birth: citizen.birthDate || null,
        sex: citizen.sex,
        province: citizen.province,
        municipality: citizen.municipality,
      });
      if (!created.biometric_session_id) throw new Error('O backend criou o cidadão sem devolver uma sessão biométrica.');
      setBiometricSessionId(created.biometric_session_id);
      setRegistrationStage('created');
    } catch (error) {
      apiFailure(error, 'Falha ao guardar o cidadão na API.');
    } finally {
      setBusy(false);
    }
  }

  async function openDeviceSelection() {
    if (!getAdminToken()) {
      showException('operator-login-required');
      return;
    }
    setBusy(true);
    try {
      const page = await listDevices();
      const onlineDevices = page.results.filter(device => device.is_active && device.status === 'online');
      setDevices(onlineDevices);
      setDeviceId(onlineDevices[0]?.id || '');
      setRegistrationStage('device');
    } catch (error) {
      apiFailure(error, 'Falha ao carregar os dispositivos.');
    } finally {
      setBusy(false);
    }
  }

  async function startBiometric() {
    if (!biometricSessionId || !deviceId) return;
    setBusy(true);
    try {
      const session = await startBiometricSession(biometricSessionId, deviceId);
      setBiometricStatus(session.status);
      setRegistrationStage('biometric');
    } catch (error) {
      apiFailure(error, 'Falha ao iniciar a sessão biométrica.');
    } finally {
      setBusy(false);
    }
  }

  async function retryBiometric() {
    if (!biometricSessionId) return;
    setBusy(true);
    try {
      const session = await retryBiometricSession(biometricSessionId);
      setBiometricStatus(session.status);
      setView('registration');
      setRegistrationStage('created');
    } catch (error) {
      apiFailure(error, 'Falha ao repetir a sessão biométrica.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <CitizenShell onHome={goHome}>
      {view === 'home' && (
        <section className="home-card">
          <div className="home-copy">
            <p className="eyebrow">Portal SIVAB-SIGILO</p>
            <h1>O que pretende fazer?</h1>
            <p>O registo e as operações disponíveis são tratados pelo backend do sistema.</p>
          </div>
          <div className="home-actions">
            <button className="home-action primary-action" type="button" onClick={startRegistration}>
              <span className="home-action-icon" aria-hidden="true">＋</span>
              <span><strong>Registar cidadão</strong><small>Guardar os dados e iniciar uma sessão biométrica.</small></span>
              <span className="action-arrow" aria-hidden="true">→</span>
            </button>
            <button className="home-action" type="button" onClick={() => setView('voting')}>
              <span className="home-action-icon vote-icon" aria-hidden="true">✓</span>
              <span><strong>Participar numa eleição</strong><small>Consultar o estado actual da votação.</small></span>
              <span className="action-arrow" aria-hidden="true">→</span>
            </button>
          </div>
          <div className="home-reassurance"><span className="shield-icon" aria-hidden="true">i</span><span><strong>Precisa de assistência?</strong><small>Peça ajuda ao operador do posto.</small></span></div>
        </section>
      )}

      {view === 'registration' && (
        <RegistrationFlow
          stage={registrationStage}
          citizen={citizen}
          setCitizen={setCitizen}
          devices={devices}
          deviceId={deviceId}
          setDeviceId={setDeviceId}
          sessionStatus={biometricStatus}
          busy={busy}
          onSubmit={submitRegistration}
          onEdit={() => setRegistrationStage('form')}
          onCreate={() => void createCitizen()}
          onStartBiometric={() => void openDeviceSelection()}
          onBackToCreated={() => setRegistrationStage('created')}
          onStartCapture={() => void startBiometric()}
          onFinish={goHome}
        />
      )}

      {view === 'voting' && <VotingFlow onHome={goHome} />}
      {view === 'exception' && (
        <ExceptionalState
          code={exceptionCode}
          detail={exceptionDetail}
          onHome={goHome}
          extraAction={exceptionCode === 'operator-login-required' ? <a className="button button-primary" href="/admin">Aceder ao painel do operador</a> : undefined}
          onRetry={exceptionCode === 'sensor-offline' && biometricSessionId
            ? () => void retryBiometric()
            : exceptionCode === 'network-error' && biometricSessionId
              ? () => { setView('registration'); setRegistrationStage('biometric'); }
              : undefined}
        />
      )}
    </CitizenShell>
  );
}
