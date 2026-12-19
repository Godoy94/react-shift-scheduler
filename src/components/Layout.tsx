import { NavLink, Outlet } from 'react-router-dom';
import { useApp } from '../hooks/useApp';
import { useTheme } from '../hooks/useTheme';

export function Layout() {
  const { theme, toggleTheme } = useTheme();
  const { resetData } = useApp();

  return (
    <div className="app">
      <a className="skip-link" href="#conteudo">
        Ir para o conteúdo
      </a>
      <header className="topbar no-print">
        <div className="topbar__inner">
          <NavLink to="/" className="brand" aria-label="EscalaCerta — início">
            <span className="brand__logo" aria-hidden="true">
              EC
            </span>
            <span>
              <span className="brand__name">EscalaCerta</span>
              <span className="brand__tagline">Escalas de trabalho e turnos</span>
            </span>
          </NavLink>
          <nav className="nav" aria-label="Navegação principal">
            <NavLink to="/" end>
              Escala semanal
            </NavLink>
            <NavLink to="/equipe">Equipe</NavLink>
            <NavLink to="/indicadores">Indicadores</NavLink>
          </nav>
          <div className="topbar__tools">
            <button
              type="button"
              className="button button--ghost button--small"
              onClick={() => {
                if (window.confirm('Restaurar os dados de exemplo? As alterações feitas serão perdidas.')) resetData();
              }}
            >
              Restaurar exemplo
            </button>
            <button
              type="button"
              className="icon-button theme-toggle"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'Ativar modo claro' : 'Ativar modo escuro'}
              aria-pressed={theme === 'dark'}
            >
              <span aria-hidden="true">{theme === 'dark' ? '☀️' : '🌙'}</span>
            </button>
          </div>
        </div>
      </header>
      <main id="conteudo" className="container" tabIndex={-1}>
        <Outlet />
      </main>
      <footer className="footer no-print">
        <p>EscalaCerta · Projeto de portfólio de Gustavo Godoy · Dados fictícios armazenados localmente no navegador.</p>
      </footer>
    </div>
  );
}
