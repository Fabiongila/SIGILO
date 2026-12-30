import { ProgressSteps } from '../../components/ProgressSteps';

export function VotingFlow({ onHome }: { onHome: () => void }) {
  return (
    <section className="flow-card voting-card">
      <ProgressSteps steps={['Identificação', 'Elegibilidade', 'Eleição', 'Escolha', 'Confirmação', 'Conclusão']} current={0} />
      <div className="status-panel compact-status">
        <span className="status-symbol warning" aria-hidden="true">!</span>
        <p className="eyebrow">Votação</p>
        <h1>Submissão de voto indisponível</h1>
        <p className="status-copy">A API actual ainda não implementa identificação biométrica do eleitor, validação de elegibilidade, registo de participação ou comprovativo. Nenhuma escolha será apresentada nem marcada como registada.</p>
        <div className="form-actions review-actions"><button className="button button-primary" type="button" onClick={onHome}>Voltar ao início</button></div>
      </div>
    </section>
  );
}
