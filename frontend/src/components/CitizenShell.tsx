import type { ReactNode } from 'react';
import { Brand } from './Brand';

type CitizenShellProps = {
  children: ReactNode;
  onHome: () => void;
};

export function CitizenShell({ children, onHome }: CitizenShellProps) {
  return (
    <div className="app-shell">
      <header className="topbar">
        <Brand onClick={onHome} />
        <a className="operator-link" href="/admin">Acesso do operador</a>
        <div className="help-link" aria-label="Peça ajuda ao operador">
          <span className="help-icon" aria-hidden="true">?</span>
          <span>Precisa de ajuda? Peça ao operador.</span>
        </div>
      </header>
      <main className="main-content">{children}</main>
      <footer className="site-footer">
        <span>SIVAB-SIGILO · Portal de operações eleitorais</span>
        <span>Angola · Português</span>
      </footer>
    </div>
  );
}
