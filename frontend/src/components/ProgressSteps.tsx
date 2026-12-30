type ProgressStepsProps = {
  steps: string[];
  current: number;
};

export function ProgressSteps({ steps, current }: ProgressStepsProps) {
  return (
    <nav className="progress-steps" aria-label="Progresso do processo">
      {steps.map((step, index) => {
        const state = index < current ? 'done' : index === current ? 'current' : 'upcoming';
        return (
          <div className="progress-item" key={step} aria-current={state === 'current' ? 'step' : undefined}>
            <span className={`progress-marker ${state}`} aria-hidden="true">
              {state === 'done' ? '✓' : index + 1}
            </span>
            <span className={`progress-label ${state}`}>{step}</span>
            {index < steps.length - 1 && <span className={`progress-line ${index < current ? 'done' : ''}`} aria-hidden="true" />}
          </div>
        );
      })}
    </nav>
  );
}
