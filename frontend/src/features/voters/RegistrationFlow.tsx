import type { FormEvent, ReactNode } from 'react';
import { ProgressSteps } from '../../components/ProgressSteps';
import type { ApiBiometricSession, ApiDevice } from '../../services/adminApi';
import type { CitizenDetails } from '../../types/citizen';

type RegistrationFlowProps = {
  stage: 'form' | 'review' | 'created' | 'device' | 'biometric' | 'success';
  citizen: CitizenDetails;
  setCitizen: (citizen: CitizenDetails) => void;
  devices: ApiDevice[];
  deviceId: string;
  setDeviceId: (deviceId: string) => void;
  sessionStatus: ApiBiometricSession['status'] | null;
  busy: boolean;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  onEdit: () => void;
  onCreate: () => void;
  onStartBiometric: () => void;
  onBackToCreated: () => void;
  onStartCapture: () => void;
  onFinish: () => void;
};

export function RegistrationFlow({
  stage, citizen, setCitizen, devices, deviceId, setDeviceId, sessionStatus, busy,
  onSubmit, onEdit, onCreate, onStartBiometric, onBackToCreated, onStartCapture,
  onFinish,
}: RegistrationFlowProps) {
  const steps = ['Dados pessoais', 'Revisão', 'Biometria', 'Conclusão'];
  const progress = stage === 'form' ? 0 : stage === 'review' ? 1 : stage === 'created' || stage === 'device' || stage === 'biometric' ? 2 : 3;

  return (
    <section className="flow-card" aria-labelledby="registration-title">
      <ProgressSteps steps={steps} current={progress} />

      {stage === 'form' && (
        <>
          <div className="section-heading">
            <p className="eyebrow">Registo do cidadão · etapa 1 de 4</p>
            <h1 id="registration-title">Dados do cidadão</h1>
            <p>Os dados serão enviados ao backend depois da revisão.</p>
          </div>
          <form className="registration-form" onSubmit={onSubmit}>
            <label className="field field-wide"><span>Nome completo <b>*</b></span><input value={citizen.fullName} onChange={event => setCitizen({ ...citizen, fullName: event.target.value })} autoComplete="name" required /></label>
            <label className="field"><span>Número do Bilhete de Identidade <b>*</b></span><input value={citizen.identificationNumber} onChange={event => setCitizen({ ...citizen, identificationNumber: event.target.value.toUpperCase() })} required /></label>
            <label className="field"><span>Data de nascimento <b>*</b></span><input type="date" value={citizen.birthDate} onChange={event => setCitizen({ ...citizen, birthDate: event.target.value })} required /></label>
            <label className="field"><span>Sexo <b>*</b></span><select value={citizen.sex} onChange={event => setCitizen({ ...citizen, sex: event.target.value })} required><option value="">Seleccione</option><option value="F">Feminino</option><option value="M">Masculino</option><option value="O">Outro</option></select></label>
            <label className="field"><span>Província <b>*</b></span><input value={citizen.province} onChange={event => setCitizen({ ...citizen, province: event.target.value })} autoComplete="address-level1" required /></label>
            <label className="field field-wide"><span>Município <b>*</b></span><input value={citizen.municipality} onChange={event => setCitizen({ ...citizen, municipality: event.target.value })} autoComplete="address-level2" required /></label>
            <div className="form-note field-wide"><span className="note-icon" aria-hidden="true">i</span><span>Ao confirmar, o backend guarda o cidadão e cria a sessão biométrica pendente.</span></div>
            <div className="form-actions field-wide"><button className="button button-quiet" type="button" onClick={onFinish}>Voltar ao início</button><button className="button button-primary" type="submit">Rever dados <span aria-hidden="true">→</span></button></div>
          </form>
        </>
      )}

      {stage === 'review' && (
        <>
          <div className="section-heading"><p className="eyebrow">Registo do cidadão · etapa 2 de 4</p><h1 id="registration-title">Confirme os dados</h1><p>Verifique a informação antes de a enviar ao backend.</p></div>
          <dl className="review-grid"><div><dt>Nome completo</dt><dd>{citizen.fullName}</dd></div><div><dt>Número do BI</dt><dd>{citizen.identificationNumber}</dd></div><div><dt>Data de nascimento</dt><dd>{citizen.birthDate}</dd></div><div><dt>Sexo</dt><dd>{citizen.sex === 'F' ? 'Feminino' : citizen.sex === 'M' ? 'Masculino' : 'Outro'}</dd></div><div><dt>Província</dt><dd>{citizen.province}</dd></div><div><dt>Município</dt><dd>{citizen.municipality}</dd></div></dl>
          <div className="form-actions review-actions"><button className="button button-quiet" type="button" onClick={onEdit}>← Corrigir dados</button><button className="button button-primary" type="button" disabled={busy} onClick={onCreate}>{busy ? 'A guardar na API…' : 'Enviar e guardar'}</button></div>
        </>
      )}

      {stage === 'created' && <StatusPanel icon="✓" eyebrow="Registo guardado na API" title="Cidadão criado" text="O backend criou uma sessão biométrica pendente. Seleccione um posto que esteja online para continuar." action={<button className="button button-primary" type="button" disabled={busy} onClick={onStartBiometric}>{busy ? 'A carregar postos…' : 'Seleccionar posto'} <span aria-hidden="true">→</span></button>} />}

      {stage === 'device' && (
        <>
          <div className="section-heading"><p className="eyebrow">Registo do cidadão · etapa 3 de 4</p><h1 id="registration-title">Seleccione um posto online</h1><p>A lista vem da API e inclui apenas dispositivos activos com comunicação recente.</p></div>
          {devices.length ? <div className="device-list">{devices.map(device => <label className={`device-choice ${deviceId === device.id ? 'selected' : ''}`} key={device.id}><input type="radio" name="device" checked={deviceId === device.id} onChange={() => setDeviceId(device.id)} /><span className="device-symbol" aria-hidden="true">⌁</span><span className="device-copy"><strong>{device.name}</strong><small>{device.id}</small></span><span className="online-badge"><i />Online</span></label>)}</div> : <div className="form-note"><span className="note-icon" aria-hidden="true">i</span><span>Não há dispositivos activos online na resposta da API. Verifique a ligação e a última comunicação do ESP32 no painel.</span></div>}
          <div className="form-actions review-actions"><button className="button button-quiet" type="button" onClick={onBackToCreated}>← Voltar</button><button className="button button-primary" type="button" disabled={busy || !deviceId} onClick={onStartCapture}>{busy ? 'A enviar sessão…' : 'Enviar sessão ao posto'} <span aria-hidden="true">→</span></button></div>
        </>
      )}

      {stage === 'biometric' && <BiometricCapture status={sessionStatus} />}

      {stage === 'success' && <StatusPanel icon="✓" eyebrow="Registo concluído" title="Biometria associada" text="O backend confirmou a associação biométrica e concluiu a sessão." action={<button className="button button-primary" type="button" onClick={onFinish}>Concluir</button>} />}
    </section>
  );
}

function StatusPanel({ icon, eyebrow, title, text, action }: { icon: string; eyebrow: string; title: string; text: string; action: ReactNode }) {
  return <div className="status-panel"><span className="status-symbol success" aria-hidden="true">{icon}</span><p className="eyebrow">{eyebrow}</p><h1>{title}</h1><p className="status-copy">{text}</p>{action}</div>;
}

function BiometricCapture({ status }: { status: ApiBiometricSession['status'] | null }) {
  const queued = status === 'queued' || status === 'pending';
  return (
    <div className="biometric-screen" aria-live="polite">
      <p className="eyebrow">Registo do cidadão · etapa 3 de 4</p>
      <h1 id="registration-title">{queued ? 'A aguardar o posto biométrico' : 'Captura biométrica em curso'}</h1>
      <p className="section-description">{queued ? 'A sessão foi enfileirada no dispositivo escolhido. Aguarde junto ao posto.' : 'O ESP32 está a realizar a captura. O backend actualizará este ecrã quando receber o resultado.'}</p>
      <span className="loading-ring" aria-hidden="true" />
      <div className="capture-state" role="status"><span className="capture-state-dot" />Estado recebido da API: {status || 'a consultar'}</div>
      <div className="privacy-note"><span className="note-icon" aria-hidden="true">i</span> O sensor mantém o template biométrico. O backend recebe apenas a referência da sessão, o dispositivo e o ID local da impressão.</div>
    </div>
  );
}
