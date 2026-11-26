import { useEffect, useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  BarChart3,
  Bell,
  Boxes,
  ChevronDown,
  CircleHelp,
  LayoutDashboard,
  LogOut,
  Menu,
  PackagePlus,
  ShoppingBag,
  Store,
  X
} from 'lucide-react';
import { useAuth } from '../context/useAuth';
import SyncStatus from '../components/SyncStatus';
import Alert from '../components/Alert';
import { settingsService } from '../api/services';

const navigationItems = [
  { to: '/dashboard', label: 'Inicio', icon: LayoutDashboard },
  { to: '/productos', label: 'Inventario', icon: Boxes },
  { to: '/ventas', label: 'Ventas', icon: ShoppingBag },
  { to: '/reportes', label: 'Reportes', icon: BarChart3 }
];
const currentYear = new Date().getFullYear();

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
  const [businessName, setBusinessName] = useState(user?.businessName || '');
  const [settingsError, setSettingsError] = useState('');
  const firstName = user?.displayName?.split(' ')[0] || 'Vendedor';

  useEffect(() => {
    let active = true;
    settingsService.get()
      .then((response) => {
        if (active) setBusinessName(response.data.businessName || '');
      })
      .catch((error) => {
        if (active) setSettingsError(`No se pudo cargar el nombre del negocio. ${error.message}`);
      });
    return () => { active = false; };
  }, [user?.id]);

  async function handleLogout() {
    try {
      await logout();
      navigate('/login', { replace: true });
    } catch (error) {
      navigate('/login', { replace: true, state: { logoutError: error.message } });
    }
  }

  return (
    <div className="app-shell">
      {isSidebarOpen && <button className="sidebar-backdrop" type="button" onClick={() => setIsSidebarOpen(false)} aria-label="Cerrar menú" />}
      <aside className={`sidebar ${isSidebarOpen ? 'sidebar--open' : ''}`}>
        <div className="brand">
          <span className="brand__mark"><Store size={20} strokeWidth={2.2} /></span>
          <span className="brand__name">venter<span>app</span></span>
          <button className="icon-button sidebar__close" onClick={() => setIsSidebarOpen(false)} type="button" aria-label="Cerrar menú">
            <X size={19} />
          </button>
        </div>

        <div className="sidebar__business">
          <span className="sidebar__business-label">TU NEGOCIO</span>
          <div className="business-card">
            <span className="business-card__icon"><Store size={17} /></span>
            <span className="business-card__name">{businessName || 'Mi negocio'}</span>
            <ChevronDown size={15} />
          </div>
        </div>

        <nav className="side-nav" aria-label="Navegación principal">
          <span className="sidebar__business-label">MENÚ PRINCIPAL</span>
          {navigationItems.map(({ to, label, icon: Icon }) => (
            <NavLink key={to} to={to} className={({ isActive }) => `side-nav__link ${isActive ? 'is-active' : ''}`} onClick={() => setIsSidebarOpen(false)}>
              <Icon size={18} strokeWidth={1.9} />
              <span>{label}</span>
              {to === '/productos' && <PackagePlus size={14} className="side-nav__hint" />}
            </NavLink>
          ))}
        </nav>

        <div className="sidebar__bottom">
          <div className="help-card">
            <span className="help-card__icon"><CircleHelp size={17} /></span>
            <div><strong>¿Necesitas ayuda?</strong><small>Estamos para apoyarte</small></div>
          </div>
          <div className="profile-menu">
            <button type="button" className="profile-menu__button" onClick={() => setIsUserMenuOpen(!isUserMenuOpen)}>
              <span className="avatar">{firstName.slice(0, 1).toUpperCase()}</span>
              <span className="profile-menu__details"><strong>{user?.displayName}</strong><small>{user?.role === 'admin' ? 'Administrador' : 'Vendedor'}</small></span>
              <ChevronDown size={16} />
            </button>
            {isUserMenuOpen && (
              <button className="profile-menu__logout" type="button" onClick={handleLogout}>
                <LogOut size={15} /> Cerrar sesión
              </button>
            )}
          </div>
        </div>
      </aside>

      <div className="main-area">
        <header className="topbar">
          <button className="icon-button topbar__menu" type="button" onClick={() => setIsSidebarOpen(true)} aria-label="Abrir menú">
            <Menu size={21} />
          </button>
          <div className="topbar__breadcrumb"><span>VenterApp</span><span className="breadcrumb-separator">/</span><strong>Gestión de negocio</strong></div>
          <div className="topbar__actions">
            <SyncStatus />
            <button className="icon-button topbar__notification" type="button" aria-label="Notificaciones">
              <Bell size={19} />
              <span className="notification-dot" />
            </button>
            <span className="topbar__divider" />
            <div className="topbar__welcome"><small>Hola,</small><strong>{firstName}</strong></div>
            <span className="avatar avatar--small">{firstName.slice(0, 1).toUpperCase()}</span>
          </div>
        </header>
        <main className="page-content">
          {settingsError && <Alert type="info" onClose={() => setSettingsError('')}>{settingsError}</Alert>}
          <Outlet />
        </main>
        <footer className="app-footer"><span>© {currentYear} VenterApp</span><span>Hecho para hacer crecer tu negocio <span aria-hidden="true">♥</span></span></footer>
      </div>
    </div>
  );
}
