import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { ArrowRight, Eye, EyeOff, Leaf, LockKeyhole, Mail, Store } from 'lucide-react';
import { useAuth } from '../context/useAuth';
import Alert from '../components/Alert';
import Loader from '../components/Loader';

export default function Login() {
  const { user, isLoading, login, register } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [isRegistering, setIsRegistering] = useState(location.pathname === '/registro');
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState(location.state?.logoutError || '');
  const [form, setForm] = useState({ businessName: '', displayName: '', email: '', password: '' });

  if (isLoading) return <Loader label="Preparando VenterApp…" />;
  if (user) return <Navigate to="/dashboard" replace />;

  function updateField(event) {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setIsSubmitting(true);
    try {
      if (isRegistering) {
        await register(form);
      } else {
        await login({ email: form.email, password: form.password });
      }
      navigate(location.state?.from?.pathname || '/dashboard', { replace: true });
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setIsSubmitting(false);
    }
  }

  function toggleMode() {
    setError('');
    setIsRegistering((current) => !current);
    navigate(isRegistering ? '/login' : '/registro', { replace: true });
  }

  return (
    <main className="auth-page">
      <section className="auth-intro">
        <Link className="brand brand--auth" to="/login">
          <span className="brand__mark"><Store size={20} /></span><span className="brand__name">venter<span>app</span></span>
        </Link>
        <div className="auth-intro__content">
          <span className="eyebrow"><Leaf size={14} /> TU NEGOCIO, MÁS SIMPLE</span>
          <h1>Todo lo que necesitas para <span>crecer</span>, en un solo lugar.</h1>
          <p>Organiza tu inventario, registra tus ventas y conoce cómo va tu negocio cada día.</p>
          <div className="auth-intro__features">
            <span><span className="feature-check">✓</span> Control sencillo de inventario</span>
            <span><span className="feature-check">✓</span> Ventas siempre bajo control</span>
            <span><span className="feature-check">✓</span> Tus datos, seguros y organizados</span>
          </div>
        </div>
        <div className="auth-intro__footer">Diseñado para quienes hacen que las cosas pasen.</div>
        <div className="auth-decoration auth-decoration--one" /><div className="auth-decoration auth-decoration--two" />
      </section>

      <section className="auth-panel">
        <div className="auth-panel__mobile-brand"><Store size={20} /><strong>venter<span>app</span></strong></div>
        <div className="auth-form-wrap">
          <span className="auth-welcome">{isRegistering ? 'EMPECEMOS' : 'QUÉ BUENO TENERTE DE VUELTA'}</span>
          <h2>{isRegistering ? 'Crea tu cuenta' : 'Inicia sesión'}</h2>
          <p className="auth-subtitle">{isRegistering ? 'Registra tu negocio y ten todo bajo control.' : 'Ingresa tus datos para continuar con tu negocio.'}</p>
          {error && <Alert type="error">{error}</Alert>}
          <form className="form auth-form" onSubmit={handleSubmit}>
            {isRegistering && (
              <>
                <label className="field">
                  <span>Nombre de tu negocio</span>
                  <div className="input-wrap"><Store size={17} /><input name="businessName" value={form.businessName} onChange={updateField} placeholder="Ej. Frutas El Paraíso" minLength={2} maxLength={120} required /></div>
                </label>
                <label className="field">
                  <span>Tu nombre</span>
                  <input name="displayName" value={form.displayName} onChange={updateField} placeholder="Nombre completo" minLength={2} maxLength={100} required />
                </label>
              </>
            )}
            <label className="field">
              <span>Correo electrónico</span>
              <div className="input-wrap"><Mail size={17} /><input name="email" type="email" value={form.email} onChange={updateField} placeholder="nombre@correo.com" autoComplete="email" required /></div>
            </label>
            <label className="field">
              <span>Contraseña</span>
              <div className="input-wrap"><LockKeyhole size={17} /><input name="password" type={showPassword ? 'text' : 'password'} value={form.password} onChange={updateField} placeholder="••••••••••" minLength={isRegistering ? 10 : 1} autoComplete={isRegistering ? 'new-password' : 'current-password'} required /><button className="password-toggle" type="button" onClick={() => setShowPassword(!showPassword)} aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}>{showPassword ? <EyeOff size={17} /> : <Eye size={17} />}</button></div>
              {isRegistering && <small className="field-hint">Mínimo 10 caracteres, con al menos una letra y un número.</small>}
            </label>
            {!isRegistering && <div className="auth-form__forgot"><span>Acceso protegido</span><LockKeyhole size={13} /></div>}
            <button className="button button--primary button--large auth-submit" type="submit" disabled={isSubmitting}>
              {isSubmitting ? 'Un momento…' : isRegistering ? 'Crear mi cuenta' : 'Ingresar'} {!isSubmitting && <ArrowRight size={17} />}
            </button>
          </form>
          <p className="auth-switch">
            {isRegistering ? '¿Ya tienes una cuenta?' : '¿Aún no tienes una cuenta?'}
            <button type="button" onClick={toggleMode}>{isRegistering ? 'Inicia sesión' : 'Crea una cuenta'}</button>
          </p>
        </div>
        <div className="auth-panel__footer"><span>Al continuar aceptas nuestros términos de uso.</span><span>Hecho en Colombia <span aria-hidden="true">🇨🇴</span></span></div>
      </section>
    </main>
  );
}
