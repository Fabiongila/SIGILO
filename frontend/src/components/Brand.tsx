type BrandProps = {
  onClick?: () => void;
};

export function Brand({ onClick }: BrandProps) {
  return (
    <button className="brand" type="button" onClick={onClick} aria-label="Voltar ao início SIVAB-SIGILO">
      <span className="brand-mark" aria-hidden="true">SS</span>
      <span className="brand-copy">
        <strong>SIVAB-SIGILO</strong>
        <small>Portal do cidadão</small>
      </span>
    </button>
  );
}
