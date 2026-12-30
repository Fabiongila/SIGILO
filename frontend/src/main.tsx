import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { CitizenExperience } from './pages/voter/CitizenExperience';
import { AdminExperience } from './pages/admin/AdminExperience';
import './styles.css';

const currentPath = window.location.pathname.replace(/\/$/, '');
const root = currentPath === '/admin' ? <AdminExperience /> : <CitizenExperience />;

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {root}
  </StrictMode>,
);
