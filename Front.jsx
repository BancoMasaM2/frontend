import React, { useState, useEffect, useContext, createContext, useRef, useCallback } from 'react';

/* ══════════════════════════════════════════════════════════════
   THEME TOKENS
   ══════════════════════════════════════════════════════════════ */

const darkTheme = {
  bg: '#0B0F1A',
  bgSurface: '#111827',
  bgSurfaceAlt: '#1A2236',
  border: '#1E2D45',
  accent: '#2563EB',
  accentHover: '#1D4ED8',
  accentDim: '#172554',
  accentArs: '#064E3B',
  accentUsd: '#1E3A5F',
  success: '#16A34A',
  successBg: '#052E16',
  pending: '#64748B',
  pendingBg: '#1E293B',
  error: '#DC2626',
  errorBg: '#450A0A',
  textPrimary: '#E2E8F0',
  textSecondary: '#94A3B8',
  textMuted: '#475569',
  sidebar: '#0D1424',
};

const lightTheme = {
  bg: '#F0F4F8',
  bgSurface: '#FFFFFF',
  bgSurfaceAlt: '#F8FAFC',
  border: '#CBD5E1',
  accent: '#1D4ED8',
  accentHover: '#1E40AF',
  accentDim: '#DBEAFE',
  accentArs: '#D1FAE5',
  accentUsd: '#DBEAFE',
  success: '#15803D',
  successBg: '#F0FDF4',
  pending: '#64748B',
  pendingBg: '#F1F5F9',
  error: '#DC2626',
  errorBg: '#FEF2F2',
  textPrimary: '#0F172A',
  textSecondary: '#475569',
  textMuted: '#94A3B8',
  sidebar: '#1E3A5F',
};

/* ══════════════════════════════════════════════════════════════
   CONTEXTS
   ══════════════════════════════════════════════════════════════ */

const ThemeContext = createContext();
const PrivacyContext = createContext();
const AuthContext = createContext();

/* ══════════════════════════════════════════════════════════════
   UTILITY HELPERS
   ══════════════════════════════════════════════════════════════ */

const maskDNI = (val) => {
  const digits = val.replace(/\D/g, '').slice(0, 8);
  if (digits.length <= 2) return digits;
  if (digits.length <= 5) return `${digits.slice(0,2)}.${digits.slice(2)}`;
  return `${digits.slice(0,2)}.${digits.slice(2,5)}.${digits.slice(5)}`;
};

const maskCBU = (val) => {
  const digits = val.replace(/\D/g, '').slice(0, 22);
  const parts = [];
  for (let i = 0; i < digits.length; i += 4) {
    parts.push(digits.slice(i, i + 4));
  }
  return parts.join(' ');
};

const formatCurrency = (n) =>
  new Intl.NumberFormat('es-AR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n);

const getPasswordStrength = (pw) => {
  let score = 0;
  if (pw.length > 8) score++;
  if (/[A-Z]/.test(pw)) score++;
  if (/\d/.test(pw)) score++;
  if (/[^A-Za-z0-9]/.test(pw)) score++;
  if (score <= 1) return { level: 1, label: 'Débil' };
  if (score <= 3) return { level: 2, label: 'Media' };
  return { level: 3, label: 'Fuerte' };
};

const initialHistory = [
  { id: 1, date: '2025-06-17 09:14', dest: 'juan.perez.ar', currency: 'ARS', amount: 15000, status: 'COMPLETADA' },
  { id: 2, date: '2025-06-16 18:30', dest: '4220...1234 (CBU)', currency: 'USD', amount: 200, status: 'PENDIENTE' },
  { id: 3, date: '2025-06-16 11:05', dest: 'maria.gomez', currency: 'ARS', amount: 99000, status: 'RECHAZADA' },
  { id: 4, date: '2025-06-15 14:22', dest: 'empresa.sa', currency: 'ARS', amount: 5500, status: 'COMPLETADA' },
  { id: 5, date: '2025-06-14 09:00', dest: '4220...5678 (CBU)', currency: 'USD', amount: 850, status: 'PENDIENTE' },
  { id: 6, date: '2025-06-13 16:45', dest: 'sofia.torres', currency: 'ARS', amount: 3200, status: 'COMPLETADA' },
];

/* ══════════════════════════════════════════════════════════════
   SHARED COMPONENTS — PasswordStrengthBar
   ══════════════════════════════════════════════════════════════ */

const PasswordStrengthBar = ({ password }) => {
  const { theme } = useContext(ThemeContext);
  const { level, label } = getPasswordStrength(password || '');

  const colors = { 1: theme.error, 2: '#EAB308', 3: theme.success };
  const activeColor = colors[level];

  const segments = [1, 2, 3].map((i) => {
    const fill = i <= level ? activeColor : theme.border;
    return (
      <div key={i} style={{
        flex: 1, height: 4, borderRadius: 2, backgroundColor: fill,
        transition: 'background-color 0.2s', marginRight: i < 3 ? 4 : 0,
      }} />
    );
  });

  return (
    <div style={{ marginTop: 6 }}>
      <div style={{ display: 'flex', marginBottom: 2 }}>{segments}</div>
      <span style={{ fontSize: '0.75rem', color: activeColor, fontWeight: 500 }}>
        {password ? label : ''}
      </span>
    </div>
  );
};

/* ══════════════════════════════════════════════════════════════
   SHARED COMPONENTS — AmountDisplay
   ══════════════════════════════════════════════════════════════ */

const AmountDisplay = ({ amount, currency, size, mono, style: extraStyle }) => {
  const { isPrivate } = useContext(PrivacyContext);
  const { theme } = useContext(ThemeContext);

  const formatted = typeof amount === 'number' ? `${currency || ''} ${formatCurrency(amount)}` : `${currency || ''} ${amount}`;

  return (
    <span style={{
      fontFamily: "'Roboto Mono', monospace",
      fontSize: size || '1rem',
      fontWeight: mono ? 500 : 600,
      color: theme.textPrimary,
      filter: isPrivate ? 'blur(8px)' : 'blur(0)',
      transition: 'filter 0.2s ease',
      ...extraStyle,
    }}>
      {isPrivate ? '• • • • •' : formatted}
    </span>
  );
};

/* ══════════════════════════════════════════════════════════════
   SHARED COMPONENTS — OtpInput
   ══════════════════════════════════════════════════════════════ */

const OtpInput = ({ length = 6, onComplete, onError, reset }) => {
  const { theme } = useContext(ThemeContext);
  const [values, setValues] = useState(Array(length).fill(''));
  const [shake, setShake] = useState(false);
  const refs = useRef([]);

  useEffect(() => {
    if (reset) {
      setValues(Array(length).fill(''));
      refs.current[0]?.focus();
    }
  }, [reset, length]);

  const handleChange = (idx, e) => {
    const digit = e.target.value.replace(/\D/g, '').slice(-1);
    const next = [...values];
    next[idx] = digit;
    setValues(next);
    if (digit && idx < length - 1) refs.current[idx + 1]?.focus();
    const code = next.join('');
    if (code.length === length) {
      if (code === '123456') {
        onComplete();
      } else {
        onError();
        setShake(true);
        setTimeout(() => setShake(false), 500);
        setValues(Array(length).fill(''));
        refs.current[0]?.focus();
      }
    }
  };

  const handleKeyDown = (idx, e) => {
    if (e.key === 'Backspace' && !values[idx] && idx > 0) {
      refs.current[idx - 1]?.focus();
    }
    if (e.key === 'ArrowLeft' && idx > 0) refs.current[idx - 1]?.focus();
    if (e.key === 'ArrowRight' && idx < length - 1) refs.current[idx + 1]?.focus();
  };

  const handlePaste = (e) => {
    e.preventDefault();
    const data = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, length);
    if (data.length === length) {
      const next = data.split('');
      setValues(next);
      if (data === '123456') {
        onComplete();
      } else {
        onError();
        setShake(true);
        setTimeout(() => setShake(false), 500);
        setValues(Array(length).fill(''));
        refs.current[0]?.focus();
      }
    }
  };

  const inputs = values.map((v, i) => (
    <input
      key={i}
      ref={(el) => (refs.current[i] = el)}
      type="text"
      maxLength={1}
      value={v}
      onChange={(e) => handleChange(i, e)}
      onKeyDown={(e) => handleKeyDown(i, e)}
      onPaste={i === 0 ? handlePaste : undefined}
      autoFocus={i === 0}
      style={{
        width: 48, height: 56, margin: '0 4px', textAlign: 'center', fontSize: '1.25rem',
        fontFamily: "'Roboto Mono', monospace", fontWeight: 600,
        backgroundColor: theme.bgSurface, color: theme.textPrimary,
        border: `1.5px solid ${shake ? theme.error : theme.border}`,
        backgroundColor: shake ? theme.errorBg : 'transparent',
        borderRadius: 8, outline: 'none',
        transition: 'border-color 0.2s, background-color 0.2s',
        animation: shake ? 'shake 0.4s ease' : 'none',
      }}
    />
  ));

  return <div style={{ display: 'flex', justifyContent: 'center' }}>{inputs}</div>;
};

/* ══════════════════════════════════════════════════════════════
   SHARED COMPONENTS — StatusBadge
   ══════════════════════════════════════════════════════════════ */

const StatusBadge = ({ status }) => {
  const { theme } = useContext(ThemeContext);
  const config = {
    COMPLETADA: { color: theme.success, bg: theme.successBg, icon: '✓', text: 'Completada' },
    PENDIENTE: { color: theme.pending, bg: theme.pendingBg, icon: '⏳', text: 'Pendiente' },
    RECHAZADA: { color: theme.error, bg: theme.errorBg, icon: '✕', text: 'Saldo insuficiente' },
  };
  const c = config[status] || config.PENDIENTE;
  return (
    <span style={{
      display: 'inline-flex', alignItems: 'center', gap: 4,
      color: c.color, backgroundColor: c.bg,
      borderRadius: 20, padding: '3px 10px', fontSize: '0.8rem', fontWeight: 500,
      whiteSpace: 'nowrap',
    }}>
      <span style={{ fontSize: '0.7rem' }}>{c.icon}</span>
      {c.text}
    </span>
  );
};

/* ══════════════════════════════════════════════════════════════
   SHARED COMPONENTS — SkeletonLoader
   ══════════════════════════════════════════════════════════════ */

const SkeletonLoader = ({ lines = 3, height = 20 }) => {
  const { theme } = useContext(ThemeContext);
  return (
    <div>
      {Array.from({ length: lines }).map((_, i) => (
        <div key={i} style={{
          height, borderRadius: 6, marginBottom: 12,
          backgroundColor: theme.bgSurfaceAlt,
          animation: 'pulse 1.2s ease-in-out infinite',
          width: `${70 + Math.random() * 30}%`,
        }} />
      ))}
    </div>
  );
};

/* ══════════════════════════════════════════════════════════════
   SHARED COMPONENTS — ThemeToggle
   ══════════════════════════════════════════════════════════════ */

const ThemeToggle = () => {
  const { isDark, toggleTheme } = useContext(ThemeContext);
  return (
    <button
      onClick={toggleTheme}
      title={isDark ? 'Activar modo claro' : 'Activar modo oscuro'}
      style={{
        width: 48, height: 26, borderRadius: 13, border: 'none', cursor: 'pointer',
        position: 'relative', backgroundColor: isDark ? '#1E3A5F' : '#475569',
        transition: 'background-color 0.25s', flexShrink: 0, outline: 'none',
      }}
    >
      <div style={{
        width: 20, height: 20, borderRadius: '50%',
        backgroundColor: '#E2E8F0', position: 'absolute', top: 3,
        left: isDark ? 3 : 25, transition: 'left 0.25s ease',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        fontSize: 11, lineHeight: 1,
      }}>
        {isDark ? '☀' : '🌙'}
      </div>
    </button>
  );
};

/* ══════════════════════════════════════════════════════════════
   SHARED COMPONENTS — PrivacyToggle
   ══════════════════════════════════════════════════════════════ */

const PrivacyToggle = () => {
  const { isPrivate, togglePrivacy } = useContext(PrivacyContext);
  return (
    <button
      onClick={togglePrivacy}
      title={isPrivate ? 'Mostrar saldos' : 'Ocultar saldos'}
      style={{
        background: 'none', border: 'none', cursor: 'pointer', padding: 4,
        display: 'flex', alignItems: 'center', color: 'inherit', outline: 'none',
      }}
    >
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        {isPrivate ? (
          <>
            <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" />
            <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
            <line x1="1" y1="1" x2="23" y2="23" />
            <path d="M14.12 14.12a3 3 0 1 1-4.24-4.24" />
          </>
        ) : (
          <>
            <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
            <circle cx="12" cy="12" r="3" />
          </>
        )}
      </svg>
    </button>
  );
};

/* ══════════════════════════════════════════════════════════════
   SHARED COMPONENTS — AmountInput
   ══════════════════════════════════════════════════════════════ */

const AmountInput = ({ currency, value, onChange, error, disabled }) => {
  const { theme } = useContext(ThemeContext);
  const symbol = currency === 'USD' ? 'USD' : '$';

  return (
    <div style={{ position: 'relative' }}>
      <div style={{
        display: 'flex', alignItems: 'center',
        border: `1.5px solid ${error ? theme.error : theme.border}`,
        borderRadius: 8, backgroundColor: theme.bgSurface,
        transition: 'border-color 0.2s',
      }}>
        <span style={{
          padding: '12px 12px', fontFamily: "'Roboto Mono', monospace",
          fontWeight: 600, fontSize: '0.9rem',
          color: theme.textSecondary, borderRight: `1px solid ${theme.border}`,
          userSelect: 'none',
        }}>
          {symbol}
        </span>
        <input
          type="text"
          inputMode="decimal"
          value={value}
          disabled={disabled}
          onChange={(e) => {
            const raw = e.target.value.replace(/[^0-9.]/g, '');
            const parts = raw.split('.');
            const sanitized = parts.length > 2 ? `${parts[0]}.${parts.slice(1).join('')}` : raw;
            onChange(sanitized);
          }}
          placeholder="0.00"
          style={{
            flex: 1, padding: '12px 12px', border: 'none', outline: 'none',
            fontFamily: "'Roboto Mono', monospace", fontSize: '1.1rem', fontWeight: 600,
            backgroundColor: 'transparent', color: theme.textPrimary,
            width: '100%', boxSizing: 'border-box',
          }}
        />
      </div>
      {error && (
        <span style={{ fontSize: '0.78rem', color: theme.error, marginTop: 4, display: 'block' }}>
          {error}
        </span>
      )}
    </div>
  );
};

/* ══════════════════════════════════════════════════════════════
   VIEW COMPONENTS — LoginView
   ══════════════════════════════════════════════════════════════ */

const LoginView = ({ onNavigate }) => {
  const { theme } = useContext(ThemeContext);
  const { login } = useContext(AuthContext);
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [identifierDisplay, setIdentifierDisplay] = useState('');

  useEffect(() => {
    if (/^\d+$/.test(identifier)) {
      setIdentifierDisplay(maskDNI(identifier));
    } else {
      setIdentifierDisplay(identifier);
    }
  }, [identifier]);

  const handleSubmit = (e) => {
    e.preventDefault();
    login('mock-token-' + Date.now());
    onNavigate('dashboard');
  };

  const card = {
    width: 420, margin: '0 auto', padding: '40px 36px',
    backgroundColor: theme.bgSurface, borderRadius: 16,
    border: `1px solid ${theme.border}`,
  };

  return (
    <div style={{
      minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center',
      backgroundColor: theme.bg, fontFamily: 'Inter, sans-serif',
      position: 'relative',
    }}>
      <div style={{ position: 'absolute', top: 20, right: 20 }}>
        <ThemeToggle />
      </div>
      <form onSubmit={handleSubmit} style={card}>
        <div style={{ textAlign: 'center', marginBottom: 32 }}>
          <span style={{ fontSize: '1.5rem', fontWeight: 700, color: theme.accent }}>
            ●<span style={{ color: theme.textPrimary, fontWeight: 600 }}> ETec</span>
            <span style={{ color: theme.textSecondary, fontWeight: 300 }}> Bank</span>
          </span>
        </div>

        <label style={{
          display: 'block', marginBottom: 6, fontSize: '0.85rem',
          fontWeight: 500, color: theme.textSecondary,
        }}>
          Correo o DNI
        </label>
        <input
          value={identifierDisplay}
          onChange={(e) => {
            const v = e.target.value;
            if (/^[\d.\s]+$/.test(v)) {
              setIdentifier(v.replace(/\D/g, ''));
            } else {
              setIdentifier(v);
            }
          }}
          placeholder="ejemplo@correo.com"
          style={{
            width: '100%', padding: '12px 14px', marginBottom: 20, boxSizing: 'border-box',
            border: `1.5px solid ${theme.border}`, borderRadius: 8, outline: 'none',
            backgroundColor: theme.bg, color: theme.textPrimary, fontSize: '0.95rem',
            fontFamily: 'Inter, sans-serif',
          }}
        />

        <label style={{
          display: 'block', marginBottom: 6, fontSize: '0.85rem',
          fontWeight: 500, color: theme.textSecondary,
        }}>
          Contraseña
        </label>
        <div style={{ position: 'relative', marginBottom: 8 }}>
          <input
            type={showPw ? 'text' : 'password'}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
            style={{
              width: '100%', padding: '12px 44px 12px 14px', boxSizing: 'border-box',
              border: `1.5px solid ${theme.border}`, borderRadius: 8, outline: 'none',
              backgroundColor: theme.bg, color: theme.textPrimary, fontSize: '0.95rem',
              fontFamily: 'Inter, sans-serif',
            }}
          />
          <button type="button" onClick={() => setShowPw(!showPw)} style={{
            position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)',
            background: 'none', border: 'none', cursor: 'pointer', padding: 4,
            color: theme.textMuted, display: 'flex', outline: 'none',
          }}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              {showPw ? (
                <>
                  <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" />
                  <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
                  <line x1="1" y1="1" x2="23" y2="23" />
                  <path d="M14.12 14.12a3 3 0 1 1-4.24-4.24" />
                </>
              ) : (
                <>
                  <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                  <circle cx="12" cy="12" r="3" />
                </>
              )}
            </svg>
          </button>
        </div>

        <div style={{ textAlign: 'right', marginBottom: 24 }}>
          <button type="button" onClick={() => onNavigate('forgot')} style={{
            background: 'none', border: 'none', cursor: 'pointer', padding: 0,
            color: theme.accent, fontSize: '0.82rem', fontWeight: 500, fontFamily: 'Inter, sans-serif',
            textDecoration: 'underline', textUnderlineOffset: 2,
          }}>
            ¿Olvidaste tu contraseña?
          </button>
        </div>

        <button type="submit" disabled={!identifier || !password} style={{
          width: '100%', padding: '14px', border: 'none', borderRadius: 8, cursor: 'pointer',
          backgroundColor: identifier && password ? theme.accent : theme.textMuted,
          color: '#fff', fontSize: '0.95rem', fontWeight: 600, fontFamily: 'Inter, sans-serif',
          transition: 'background-color 0.2s',
        }}>
          Ingresar
        </button>

        <div style={{ textAlign: 'center', marginTop: 20 }}>
          <span style={{ color: theme.textSecondary, fontSize: '0.85rem' }}>
            ¿No tenés cuenta?{' '}
          </span>
          <button type="button" onClick={() => onNavigate('register')} style={{
            background: 'none', border: 'none', cursor: 'pointer', padding: 0,
            color: theme.accent, fontSize: '0.85rem', fontWeight: 600, fontFamily: 'Inter, sans-serif',
            textDecoration: 'underline', textUnderlineOffset: 2,
          }}>
            Crear cuenta
          </button>
        </div>
      </form>
    </div>
  );
};

/* ══════════════════════════════════════════════════════════════
   VIEW COMPONENTS — RegisterView
   ══════════════════════════════════════════════════════════════ */

const RegisterView = ({ onNavigate }) => {
  const { theme } = useContext(ThemeContext);
  const [step, setStep] = useState(1);
  const [form, setForm] = useState({ nombre: '', apellido: '', dni: '', email: '', password: '', confirm: '' });
  const [errors, setErrors] = useState({});
  const [otpError, setOtpError] = useState(false);
  const [otpSuccess, setOtpSuccess] = useState(false);
  const [countdown, setCountdown] = useState(60);
  const [resending, setResending] = useState(false);
  const [otpReset, setOtpReset] = useState(0);

  const validate = () => {
    const e = {};
    if (!form.nombre) e.nombre = 'Requerido';
    if (!form.apellido) e.apellido = 'Requerido';
    if (!/^\d{2}\.\d{3}\.\d{3}$/.test(form.dni)) e.dni = 'Formato: XX.XXX.XXX';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) e.email = 'Email inválido';
    if (form.password.length < 6) e.password = 'Mínimo 6 caracteres';
    if (form.password !== form.confirm) e.confirm = 'Las contraseñas no coinciden';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleContinue = () => {
    if (validate()) setStep(2);
  };

  const handleOtpComplete = () => {
    setOtpSuccess(true);
    setTimeout(() => onNavigate('login'), 1500);
  };

  const handleOtpError = () => {
    setOtpError(true);
    setTimeout(() => setOtpError(false), 600);
  };

  useEffect(() => {
    if (step === 2 && countdown > 0) {
      const t = setInterval(() => setCountdown((c) => c - 1), 1000);
      return () => clearInterval(t);
    }
  }, [step, countdown]);

  const handleResend = () => {
    setResending(true);
    setCountdown(60);
    setOtpReset((p) => p + 1);
    setTimeout(() => setResending(false), 2000);
  };

  const handleFieldChange = (field, value) => {
    const upd = { ...form };
    if (field === 'dni') {
      upd.dni = maskDNI(value);
    } else {
      upd[field] = value;
    }
    setForm(upd);
    if (field === 'confirm' || field === 'password') {
      if (field === 'password' && form.confirm && value !== form.confirm) {
        setErrors((prev) => ({ ...prev, confirm: 'Las contraseñas no coinciden' }));
      } else if (field === 'confirm' && form.password && value !== form.password) {
        setErrors((prev) => ({ ...prev, confirm: 'Las contraseñas no coinciden' }));
      } else {
        setErrors((prev) => ({ ...prev, confirm: undefined }));
      }
    }
  };

  const inputStyle = (field) => ({
    width: '100%', padding: '12px 14px', marginBottom: field === 'confirm' ? 4 : 16, boxSizing: 'border-box',
    border: `1.5px solid ${errors[field] ? theme.error : theme.border}`, borderRadius: 8, outline: 'none',
    backgroundColor: theme.bg, color: theme.textPrimary, fontSize: '0.95rem',
    fontFamily: 'Inter, sans-serif',
    transition: 'border-color 0.2s',
  });

  const isStep1Valid = form.nombre && form.apellido && /^\d{2}\.\d{3}\.\d{3}$/.test(form.dni) && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email) && form.password.length >= 6 && form.password === form.confirm;

  const card = {
    width: 460, margin: '0 auto', padding: '40px 36px',
    backgroundColor: theme.bgSurface, borderRadius: 16,
    border: `1px solid ${theme.border}`,
  };

  if (step === 1) {
    return (
      <div style={{
        minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center',
        backgroundColor: theme.bg, fontFamily: 'Inter, sans-serif',
      }}>
        <div style={card}>
          <h2 style={{ margin: '0 0 4px', color: theme.textPrimary, fontWeight: 600, fontSize: '1.3rem' }}>
            Crear cuenta
          </h2>
          <p style={{ margin: '0 0 28px', color: theme.textSecondary, fontSize: '0.85rem' }}>
            Completá tus datos personales
          </p>

          <div style={{ display: 'flex', gap: 12 }}>
            <div style={{ flex: 1 }}>
              <label style={{ display: 'block', marginBottom: 6, fontSize: '0.82rem', fontWeight: 500, color: theme.textSecondary }}>Nombre</label>
              <input value={form.nombre} onChange={(e) => handleFieldChange('nombre', e.target.value)} placeholder="Juan" style={inputStyle('nombre')} />
              {errors.nombre && <span style={{ fontSize: '0.75rem', color: theme.error, marginTop: -12, display: 'block', marginBottom: 8 }}>{errors.nombre}</span>}
            </div>
            <div style={{ flex: 1 }}>
              <label style={{ display: 'block', marginBottom: 6, fontSize: '0.82rem', fontWeight: 500, color: theme.textSecondary }}>Apellido</label>
              <input value={form.apellido} onChange={(e) => handleFieldChange('apellido', e.target.value)} placeholder="Pérez" style={inputStyle('apellido')} />
              {errors.apellido && <span style={{ fontSize: '0.75rem', color: theme.error, marginTop: -12, display: 'block', marginBottom: 8 }}>{errors.apellido}</span>}
            </div>
          </div>

          <label style={{ display: 'block', marginBottom: 6, fontSize: '0.82rem', fontWeight: 500, color: theme.textSecondary }}>DNI</label>
          <input value={form.dni} onChange={(e) => handleFieldChange('dni', e.target.value)} placeholder="XX.XXX.XXX" style={inputStyle('dni')} />
          {errors.dni && <span style={{ fontSize: '0.75rem', color: theme.error, marginTop: -12, display: 'block', marginBottom: 8 }}>{errors.dni}</span>}

          <label style={{ display: 'block', marginBottom: 6, fontSize: '0.82rem', fontWeight: 500, color: theme.textSecondary }}>Email</label>
          <input value={form.email} onChange={(e) => handleFieldChange('email', e.target.value)} placeholder="ejemplo@correo.com" style={inputStyle('email')} />
          {errors.email && <span style={{ fontSize: '0.75rem', color: theme.error, marginTop: -12, display: 'block', marginBottom: 8 }}>{errors.email}</span>}

          <label style={{ display: 'block', marginBottom: 6, fontSize: '0.82rem', fontWeight: 500, color: theme.textSecondary }}>Contraseña</label>
          <input type="password" value={form.password} onChange={(e) => handleFieldChange('password', e.target.value)} placeholder="••••••••" style={inputStyle('password')} />
          {errors.password && <span style={{ fontSize: '0.75rem', color: theme.error, marginTop: -12, display: 'block', marginBottom: 8 }}>{errors.password}</span>}
          <PasswordStrengthBar password={form.password} />

          <label style={{ display: 'block', marginBottom: 6, marginTop: 12, fontSize: '0.82rem', fontWeight: 500, color: theme.textSecondary }}>Confirmar contraseña</label>
          <input type="password" value={form.confirm} onChange={(e) => handleFieldChange('confirm', e.target.value)} placeholder="••••••••" style={inputStyle('confirm')} />
          {errors.confirm && <span style={{ fontSize: '0.75rem', color: theme.error, marginTop: -4, display: 'block', marginBottom: 8 }}>{errors.confirm}</span>}

          <button onClick={handleContinue} disabled={!isStep1Valid} style={{
            width: '100%', padding: '14px', marginTop: 16, border: 'none', borderRadius: 8, cursor: isStep1Valid ? 'pointer' : 'not-allowed',
            backgroundColor: isStep1Valid ? theme.accent : theme.textMuted,
            color: '#fff', fontSize: '0.95rem', fontWeight: 600, fontFamily: 'Inter, sans-serif',
            opacity: isStep1Valid ? 1 : 0.4,
          }}>
            Continuar
          </button>

          <div style={{ textAlign: 'center', marginTop: 16 }}>
            <span style={{ color: theme.textSecondary, fontSize: '0.82rem' }}>¿Ya tenés cuenta? </span>
            <button type="button" onClick={() => onNavigate('login')} style={{
              background: 'none', border: 'none', cursor: 'pointer', padding: 0,
              color: theme.accent, fontSize: '0.82rem', fontWeight: 600, fontFamily: 'Inter, sans-serif',
              textDecoration: 'underline', textUnderlineOffset: 2,
            }}>
              Iniciar sesión
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div style={{
      minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center',
      backgroundColor: theme.bg, fontFamily: 'Inter, sans-serif',
    }}>
      <div style={card}>
        <h2 style={{ margin: '0 0 4px', color: theme.textPrimary, fontWeight: 600, fontSize: '1.3rem' }}>
          Verificar identidad
        </h2>
        <p style={{ margin: '0 0 28px', color: theme.textSecondary, fontSize: '0.85rem' }}>
          Ingresá el código de 6 dígitos enviado a {form.email || 'tu correo'}
        </p>

        {otpSuccess ? (
          <div style={{ textAlign: 'center', padding: 20 }}>
            <span style={{ color: theme.success, fontSize: '1rem', fontWeight: 600 }}>✓ Código verificado correctamente</span>
          </div>
        ) : (
          <>
            <OtpInput length={6} onComplete={handleOtpComplete} onError={handleOtpError} reset={otpReset} />
            {otpError && (
              <p style={{ textAlign: 'center', color: theme.error, fontSize: '0.85rem', marginTop: 12 }}>
                Código incorrecto. Intentá nuevamente.
              </p>
            )}
            <div style={{ textAlign: 'center', marginTop: 24 }}>
              <button onClick={handleResend} disabled={countdown > 0 || resending} style={{
                background: 'none', border: 'none', cursor: countdown > 0 ? 'not-allowed' : 'pointer',
                color: countdown > 0 ? theme.textMuted : theme.accent, fontSize: '0.85rem',
                fontWeight: 500, fontFamily: 'Inter, sans-serif', textDecoration: 'underline', textUnderlineOffset: 2,
                opacity: countdown > 0 ? 0.5 : 1,
              }}>
                {countdown > 0 ? `Reenviar código (${countdown}s)` : 'Reenviar código'}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

/* ══════════════════════════════════════════════════════════════
   VIEW COMPONENTS — ForgotPasswordView
   ══════════════════════════════════════════════════════════════ */

const ForgotPasswordView = ({ onNavigate }) => {
  const { theme } = useContext(ThemeContext);
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (email) setSent(true);
  };

  return (
    <div style={{
      minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center',
      backgroundColor: theme.bg, fontFamily: 'Inter, sans-serif',
    }}>
      <div style={{
        width: 420, padding: '40px 36px', backgroundColor: theme.bgSurface,
        borderRadius: 16, border: `1px solid ${theme.border}`,
      }}>
        <div style={{ textAlign: 'center', marginBottom: 32 }}>
          <span style={{ fontSize: '1.5rem', fontWeight: 700, color: theme.accent }}>
            ●<span style={{ color: theme.textPrimary, fontWeight: 600 }}> ETec</span>
            <span style={{ color: theme.textSecondary, fontWeight: 300 }}> Bank</span>
          </span>
        </div>

        <h2 style={{ margin: '0 0 8px', color: theme.textPrimary, fontWeight: 600, fontSize: '1.15rem' }}>
          Recuperar contraseña
        </h2>
        <p style={{ margin: '0 0 28px', color: theme.textSecondary, fontSize: '0.85rem' }}>
          Ingresá tu correo y te enviaremos instrucciones.
        </p>

        {sent ? (
          <div style={{
            padding: '16px 20px', borderRadius: 8, backgroundColor: theme.successBg,
            color: theme.success, fontSize: '0.9rem', fontWeight: 500, textAlign: 'center',
          }}>
            Si este correo está registrado, recibirás un enlace en tu bandeja.
          </div>
        ) : (
          <form onSubmit={handleSubmit}>
            <label style={{ display: 'block', marginBottom: 6, fontSize: '0.85rem', fontWeight: 500, color: theme.textSecondary }}>
              Correo electrónico
            </label>
            <input
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="ejemplo@correo.com"
              style={{
                width: '100%', padding: '12px 14px', marginBottom: 24, boxSizing: 'border-box',
                border: `1.5px solid ${theme.border}`, borderRadius: 8, outline: 'none',
                backgroundColor: theme.bg, color: theme.textPrimary, fontSize: '0.95rem',
                fontFamily: 'Inter, sans-serif',
              }}
            />
            <button type="submit" disabled={!email} style={{
              width: '100%', padding: '14px', border: 'none', borderRadius: 8, cursor: email ? 'pointer' : 'not-allowed',
              backgroundColor: email ? theme.accent : theme.textMuted, color: '#fff',
              fontSize: '0.95rem', fontWeight: 600, fontFamily: 'Inter, sans-serif',
            }}>
              Enviar instrucciones
            </button>
          </form>
        )}

        <div style={{ textAlign: 'center', marginTop: 20 }}>
          <button type="button" onClick={() => onNavigate('login')} style={{
            background: 'none', border: 'none', cursor: 'pointer', padding: 0,
            color: theme.accent, fontSize: '0.85rem', fontWeight: 500, fontFamily: 'Inter, sans-serif',
            textDecoration: 'underline', textUnderlineOffset: 2,
          }}>
            Volver al inicio de sesión
          </button>
        </div>
      </div>
    </div>
  );
};

/* ══════════════════════════════════════════════════════════════
   VIEW COMPONENTS — ResetPasswordView
   ══════════════════════════════════════════════════════════════ */

const ResetPasswordView = ({ onNavigate }) => {
  const { theme } = useContext(ThemeContext);
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [success, setSuccess] = useState(false);

  const doMatch = password === confirm && password.length >= 6;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (doMatch) {
      setSuccess(true);
      setTimeout(() => onNavigate('login'), 2000);
    }
  };

  return (
    <div style={{
      minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center',
      backgroundColor: theme.bg, fontFamily: 'Inter, sans-serif',
    }}>
      <form onSubmit={handleSubmit} style={{
        width: 420, padding: '40px 36px', backgroundColor: theme.bgSurface,
        borderRadius: 16, border: `1px solid ${theme.border}`,
      }}>
        <div style={{ textAlign: 'center', marginBottom: 32 }}>
          <span style={{ fontSize: '1.5rem', fontWeight: 700, color: theme.accent }}>
            ●<span style={{ color: theme.textPrimary, fontWeight: 600 }}> ETec</span>
            <span style={{ color: theme.textSecondary, fontWeight: 300 }}> Bank</span>
          </span>
        </div>

        {success ? (
          <div style={{
            padding: '16px 20px', borderRadius: 8, backgroundColor: theme.successBg,
            color: theme.success, fontSize: '0.9rem', fontWeight: 500, textAlign: 'center',
          }}>
            ✓ Contraseña guardada correctamente. Redirigiendo...
          </div>
        ) : (
          <>
            <h2 style={{ margin: '0 0 24px', color: theme.textPrimary, fontWeight: 600, fontSize: '1.15rem' }}>
              Nueva contraseña
            </h2>

            <label style={{ display: 'block', marginBottom: 6, fontSize: '0.82rem', fontWeight: 500, color: theme.textSecondary }}>
              Nueva contraseña
            </label>
            <input type="password" value={password} onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              style={{
                width: '100%', padding: '12px 14px', marginBottom: 4, boxSizing: 'border-box',
                border: `1.5px solid ${theme.border}`, borderRadius: 8, outline: 'none',
                backgroundColor: theme.bg, color: theme.textPrimary, fontSize: '0.95rem',
                fontFamily: 'Inter, sans-serif',
              }}
            />
            <PasswordStrengthBar password={password} />

            <label style={{ display: 'block', marginBottom: 6, marginTop: 16, fontSize: '0.82rem', fontWeight: 500, color: theme.textSecondary }}>
              Confirmar contraseña
            </label>
            <input type="password" value={confirm} onChange={(e) => setConfirm(e.target.value)}
              placeholder="••••••••"
              style={{
                width: '100%', padding: '12px 14px', marginBottom: 24, boxSizing: 'border-box',
                border: `1.5px solid ${confirm && password !== confirm ? theme.error : theme.border}`, borderRadius: 8, outline: 'none',
                backgroundColor: theme.bg, color: theme.textPrimary, fontSize: '0.95rem',
                fontFamily: 'Inter, sans-serif',
              }}
            />
            {confirm && password !== confirm && (
              <span style={{ fontSize: '0.78rem', color: theme.error, marginTop: -20, display: 'block', marginBottom: 16 }}>
                Las contraseñas no coinciden
              </span>
            )}

            <button type="submit" disabled={!doMatch} style={{
              width: '100%', padding: '14px', border: 'none', borderRadius: 8,
              cursor: doMatch ? 'pointer' : 'not-allowed',
              backgroundColor: doMatch ? theme.accent : theme.textMuted, color: '#fff',
              fontSize: '0.95rem', fontWeight: 600, fontFamily: 'Inter, sans-serif',
              opacity: doMatch ? 1 : 0.4,
            }}>
              Guardar contraseña
            </button>
          </>
        )}
      </form>
    </div>
  );
};

/* ══════════════════════════════════════════════════════════════
   VIEW COMPONENTS — DashboardView
   ══════════════════════════════════════════════════════════════ */

const DashboardView = ({ onNavigate, activeCurrency, setActiveCurrency, recentTransactions }) => {
  const { theme } = useContext(ThemeContext);
  const [bcraData, setBcraData] = useState(null);
  const [bcraLoading, setBcraLoading] = useState(true);
  const [bcraTimestamp, setBcraTimestamp] = useState(null);
  const [minutesAgo, setMinutesAgo] = useState(0);

  const mockBcra = { oficial: 1050, blue: 1280, mep: 1265 };

  useEffect(() => {
    let cancelled = false;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 5000);

    fetch('https://api.estadisticasbcra.com/usd_of', { signal: controller.signal })
      .then((r) => r.json())
      .then((data) => {
        if (!cancelled) {
          setBcraData(data);
          setBcraTimestamp(Date.now());
          setBcraLoading(false);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setBcraData(mockBcra);
          setBcraTimestamp(Date.now());
          setBcraLoading(false);
        }
      })
      .finally(() => clearTimeout(timeout));

    return () => { cancelled = true; controller.abort(); };
  }, []);

  useEffect(() => {
    if (!bcraTimestamp) return;
    const interval = setInterval(() => {
      setMinutesAgo(Math.floor((Date.now() - bcraTimestamp) / 60000));
    }, 60000);
    setMinutesAgo(Math.floor((Date.now() - bcraTimestamp) / 60000));
    return () => clearInterval(interval);
  }, [bcraTimestamp]);

  const userData = { name: 'Manuel', arsBalance: 245890.75, usdBalance: 5230.00, cbuArs: '0000003100054321098765', cbuUsd: '0000003100059876543210' };

  return (
    <div style={{ fontFamily: 'Inter, sans-serif', color: theme.textPrimary }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 28 }}>
        <div>
          <h1 style={{ margin: 0, fontSize: '1.5rem', fontWeight: 600 }}>
            Hola, {userData.name}
          </h1>
          <p style={{ margin: '4px 0 0', color: theme.textSecondary, fontSize: '0.85rem' }}>
            Bienvenido de nuevo a tu panel financiero
          </p>
        </div>
        <PrivacyToggle />
      </div>

      <div style={{ display: 'flex', gap: 20, marginBottom: 28 }}>
        <BalanceCard
          currency="ARS"
          label="Pesos"
          flag="🇦🇷"
          balance={userData.arsBalance}
          cbu={userData.cbuArs}
          active={activeCurrency === 'ARS'}
          onActivate={() => setActiveCurrency('ARS')}
        />
        <BalanceCard
          currency="USD"
          label="Dólares"
          flag="🇺🇸"
          balance={userData.usdBalance}
          cbu={userData.cbuUsd}
          active={activeCurrency === 'USD'}
          onActivate={() => setActiveCurrency('USD')}
        />
      </div>

      <BcraWidget data={bcraData} loading={bcraLoading} minutesAgo={minutesAgo} isMock={bcraData === mockBcra} />

      <div style={{
        backgroundColor: theme.bgSurface, borderRadius: 12,
        border: `1px solid ${theme.border}`, padding: 20, marginTop: 20,
      }}>
        <h3 style={{ margin: '0 0 16px', fontWeight: 600, fontSize: '1rem' }}>
          Últimos movimientos
        </h3>
        <TransactionTable transactions={(recentTransactions || initialHistory).slice(0, 5)} compact />
      </div>
    </div>
  );
};

/* ══════════════════════════════════════════════════════════════
   SHARED COMPONENTS — BalanceCard
   ══════════════════════════════════════════════════════════════ */

const BalanceCard = ({ currency, label, flag, balance, cbu, active, onActivate }) => {
  const { theme } = useContext(ThemeContext);
  const borderColor = currency === 'ARS' ? theme.accentArs : theme.accentUsd;
  const glowColor = currency === 'ARS' ? 'rgba(6,78,59,0.3)' : 'rgba(30,58,95,0.3)';

  return (
    <div style={{
      flex: 1, padding: 24, borderRadius: 12,
      backgroundColor: theme.bgSurface, border: `1px solid ${theme.border}`,
      borderTop: `3px solid ${borderColor}`,
      boxShadow: active ? `0 0 0 2px ${glowColor}` : 'none',
      opacity: active ? 1 : 0.7,
      transition: 'box-shadow 0.2s, opacity 0.2s',
    }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span style={{ fontSize: '1.3rem' }}>{flag}</span>
          <span style={{ fontWeight: 600, fontSize: '1rem' }}>{label}</span>
        </div>
        {active && (
          <span style={{
            fontSize: '0.7rem', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.5px',
            color: theme.success, backgroundColor: theme.successBg,
            padding: '2px 8px', borderRadius: 10,
          }}>
            Activa
          </span>
        )}
      </div>

      <AmountDisplay amount={balance} currency={currency === 'ARS' ? '$' : 'USD'} size="2.25rem" />

      <div style={{ marginTop: 16, fontSize: '0.78rem', color: theme.textMuted }}>
        <span>CBU: </span>
        <AmountDisplay amount={cbu.replace(/(\d{4})(?=\d)/g, '$1 ')} size="0.78rem" mono />
      </div>

      <label style={{
        display: 'flex', alignItems: 'center', gap: 8, marginTop: 12, cursor: 'pointer',
        fontSize: '0.82rem', color: theme.textSecondary,
      }}>
        <input type="radio" name="activeCurrency" checked={active} onChange={onActivate} style={{
          accentColor: currency === 'ARS' ? theme.accentArs : theme.accentUsd,
          width: 16, height: 16, cursor: 'pointer',
        }} />
        Usar como predeterminada
      </label>
    </div>
  );
};

/* ══════════════════════════════════════════════════════════════
   SHARED COMPONENTS — BcraWidget
   ══════════════════════════════════════════════════════════════ */

const BcraWidget = ({ data, loading, minutesAgo, isMock }) => {
  const { theme } = useContext(ThemeContext);

  const rows = data ? [
    { label: 'Dólar Oficial', value: data.oficial },
    { label: 'Dólar Blue', value: data.blue },
    { label: 'Dólar MEP', value: data.mep },
  ] : [];

  return (
    <div style={{
      backgroundColor: theme.bgSurface, borderRadius: 12,
      border: `1px solid ${theme.border}`, padding: 20,
    }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
        <h3 style={{ margin: 0, fontWeight: 600, fontSize: '1rem' }}>
          Cotización BCRA
        </h3>
        {data && !loading && (
          <span style={{ fontSize: '0.75rem', color: theme.textMuted, fontWeight: 500 }}>
            {isMock ? 'Usando última cotización guardada' : `Actualizado hace ${minutesAgo} min`}
          </span>
        )}
      </div>

      {loading ? (
        <SkeletonLoader lines={3} height={24} />
      ) : (
        <>
          {rows.map((r, i) => (
            <div key={r.label} style={{
              display: 'flex', justifyContent: 'space-between', alignItems: 'center',
              padding: '10px 0', borderBottom: i < rows.length - 1 ? `1px solid ${theme.border}` : 'none',
            }}>
              <span style={{ fontSize: '0.88rem', color: theme.textSecondary, fontWeight: 500 }}>{r.label}</span>
              <span style={{
                fontFamily: "'Roboto Mono', monospace", fontSize: '0.95rem',
                fontWeight: 600, color: theme.textPrimary,
              }}>
                $ {formatCurrency(r.value)}
              </span>
            </div>
          ))}
        </>
      )}
    </div>
  );
};

/* ══════════════════════════════════════════════════════════════
   SHARED COMPONENTS — TransactionTable
   ══════════════════════════════════════════════════════════════ */

const TransactionTable = ({ transactions, compact }) => {
  const { theme } = useContext(ThemeContext);

  return (
    <div style={{ overflowX: 'auto' }}>
      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: compact ? '0.85rem' : '0.9rem' }}>
        <thead>
          <tr style={{ borderBottom: `1px solid ${theme.border}`, fontSize: '0.78rem', color: theme.textMuted, textTransform: 'uppercase', letterSpacing: '0.5px' }}>
            <th style={{ textAlign: 'left', padding: '8px 12px', fontWeight: 500 }}>Fecha y hora</th>
            <th style={{ textAlign: 'left', padding: '8px 12px', fontWeight: 500 }}>Destinatario</th>
            <th style={{ textAlign: 'left', padding: '8px 12px', fontWeight: 500 }}>Moneda</th>
            <th style={{ textAlign: 'right', padding: '8px 12px', fontWeight: 500 }}>Monto</th>
            <th style={{ textAlign: 'center', padding: '8px 12px', fontWeight: 500 }}>Estado</th>
          </tr>
        </thead>
        <tbody>
          {transactions.map((tx, i) => (
            <tr key={tx.id} style={{
              backgroundColor: i % 2 === 0 ? theme.bgSurface : theme.bgSurfaceAlt,
              transition: 'background-color 0.15s',
              cursor: 'default',
            }}
              onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = theme.accentDim; }}
              onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = i % 2 === 0 ? theme.bgSurface : theme.bgSurfaceAlt; }}
            >
              <td style={{ padding: '10px 12px', color: theme.textSecondary, whiteSpace: 'nowrap' }}>
                {tx.date}
              </td>
              <td style={{ padding: '10px 12px', color: theme.textPrimary, fontWeight: 500 }}>
                {tx.dest}
              </td>
              <td style={{ padding: '10px 12px', fontFamily: "'Roboto Mono', monospace", fontWeight: 600, color: tx.currency === 'USD' ? '#3B82F6' : theme.textPrimary }}>
                {tx.currency}
              </td>
              <td style={{ padding: '10px 12px', textAlign: 'right', fontFamily: "'Roboto Mono', monospace", fontWeight: 500 }}>
                <AmountDisplay amount={tx.amount} currency={tx.currency === 'ARS' ? '$' : 'USD'} size="0.9rem" mono />
              </td>
              <td style={{ padding: '10px 12px', textAlign: 'center' }}>
                <StatusBadge status={tx.status} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

/* ══════════════════════════════════════════════════════════════
   VIEW COMPONENTS — TransferView
   ══════════════════════════════════════════════════════════════ */

const TransferView = ({ onNavigate, activeCurrency, onTransferSuccess }) => {
  const { theme } = useContext(ThemeContext);
  const [currency, setCurrency] = useState(activeCurrency || 'ARS');
  const [recipientRaw, setRecipientRaw] = useState('');
  const [recipientType, setRecipientType] = useState(null);
  const [amount, setAmount] = useState('');
  const [errors, setErrors] = useState({});
  const [showModal, setShowModal] = useState(false);

  const mockBalances = { ARS: 245890.75, USD: 5230.00 };

  useEffect(() => {
    const raw = recipientRaw.replace(/\s/g, '');
    if (/^\d{22}$/.test(raw)) {
      setRecipientType('CBU/CVU');
    } else if (/^[a-zA-Z0-9._-]{1,20}$/.test(raw) && raw.includes('.')) {
      setRecipientType('Alias');
    } else {
      setRecipientType(null);
    }
  }, [recipientRaw]);

  const preview = (() => {
    const raw = recipientRaw.replace(/\s/g, '');
    if (/^\d{22}$/.test(raw)) return maskCBU(raw);
    return recipientRaw;
  })();

  const numAmount = parseFloat(amount) || 0;
  const balance = mockBalances[currency];
  const exceedsBalance = numAmount > balance;
  const isValid = numAmount > 0 && !exceedsBalance && recipientType && amount;

  const handleTransfer = () => {
    if (isValid) setShowModal(true);
  };

  const handleTransferSuccess = () => {
    const tx = {
      id: Date.now(),
      date: new Date().toISOString().replace('T', ' ').slice(0, 16),
      dest: recipientRaw.replace(/\s/g, '').slice(0, 20) + (recipientType === 'CBU/CVU' ? ' (CBU)' : ''),
      currency,
      amount: numAmount,
      status: 'COMPLETADA',
    };
    onTransferSuccess(tx);
    setShowModal(false);
    onNavigate('history');
  };

  return (
    <div style={{ fontFamily: 'Inter, sans-serif' }}>
      <h1 style={{ margin: '0 0 28px', fontWeight: 600, fontSize: '1.4rem', color: theme.textPrimary }}>
        Transferir dinero
      </h1>

      <div style={{
        maxWidth: 560, backgroundColor: theme.bgSurface, borderRadius: 12,
        border: `1px solid ${theme.border}`, padding: 28,
      }}>
        <label style={{ display: 'block', marginBottom: 8, fontSize: '0.82rem', fontWeight: 500, color: theme.textSecondary }}>
          Moneda
        </label>
        <div style={{ display: 'flex', gap: 8, marginBottom: 24 }}>
          {['ARS', 'USD'].map((c) => (
            <button key={c} onClick={() => { setCurrency(c); setAmount(''); setErrors({}); }}
              style={{
                padding: '10px 24px', borderRadius: 20, border: 'none', cursor: 'pointer',
                fontSize: '0.9rem', fontWeight: 600, fontFamily: 'Inter, sans-serif',
                backgroundColor: currency === c ? theme.accent : theme.bgSurfaceAlt,
                color: currency === c ? '#fff' : theme.textSecondary,
                transition: 'all 0.2s',
              }}>
              {c} {c === 'ARS' ? '🇦🇷' : '🇺🇸'}
            </button>
          ))}
        </div>

        <label style={{ display: 'block', marginBottom: 6, fontSize: '0.82rem', fontWeight: 500, color: theme.textSecondary }}>
          Destinatario
        </label>
        <input value={preview} onChange={(e) => setRecipientRaw(e.target.value)}
          placeholder="Alias o CBU/CVU"
          style={{
            width: '100%', padding: '12px 14px', marginBottom: 6, boxSizing: 'border-box',
            border: `1.5px solid ${theme.border}`, borderRadius: 8, outline: 'none',
            backgroundColor: theme.bg, color: theme.textPrimary, fontSize: '0.95rem',
            fontFamily: "'Roboto Mono', monospace",
          }}
        />
        {recipientType && (
          <span style={{ fontSize: '0.78rem', color: theme.success, display: 'block', marginBottom: 16 }}>
            {recipientType} detectado ✓
          </span>
        )}
        {!recipientType && recipientRaw && (
          <span style={{ fontSize: '0.78rem', color: theme.textMuted, display: 'block', marginBottom: 16 }}>
            Ingresá un CBU (22 dígitos) o Alias de hasta 20 caracteres
          </span>
        )}

        <label style={{ display: 'block', marginBottom: 6, fontSize: '0.82rem', fontWeight: 500, color: theme.textSecondary }}>
          Monto
        </label>
        <AmountInput
          currency={currency}
          value={amount}
          onChange={setAmount}
          error={exceedsBalance ? `Saldo insuficiente. Disponible: ${currency === 'ARS' ? '$' : 'USD'} ${formatCurrency(balance)}` : undefined}
        />

        <button onClick={handleTransfer} disabled={!isValid}
          style={{
            width: '100%', padding: '14px', marginTop: 24, border: 'none', borderRadius: 8,
            cursor: isValid ? 'pointer' : 'not-allowed', fontFamily: 'Inter, sans-serif',
            backgroundColor: isValid ? theme.accent : theme.textMuted,
            color: '#fff', fontSize: '0.95rem', fontWeight: 600, opacity: isValid ? 1 : 0.4,
            transition: 'background-color 0.2s',
          }}>
          Transferir
        </button>
      </div>

      {showModal && (
        <TransferModal
          currency={currency}
          amount={numAmount}
          recipient={recipientRaw}
          recipientType={recipientType}
          onClose={() => setShowModal(false)}
          onSuccess={handleTransferSuccess}
        />
      )}
    </div>
  );
};

/* ══════════════════════════════════════════════════════════════
   VIEW COMPONENTS — HistoryView
   ══════════════════════════════════════════════════════════════ */

const HistoryView = ({ transactions: externalTransactions }) => {
  const { theme } = useContext(ThemeContext);
  const [filter, setFilter] = useState('Todas');
  const [localTx, setLocalTx] = useState(externalTransactions || initialHistory);

  useEffect(() => {
    if (externalTransactions) setLocalTx(externalTransactions);
  }, [externalTransactions]);

  const filters = ['Todas', 'Completadas', 'Pendientes', 'Rechazadas'];
  const filtered = filter === 'Todas' ? localTx : localTx.filter((t) => t.status === filter.toUpperCase());

  return (
    <div style={{ fontFamily: 'Inter, sans-serif' }}>
      <h1 style={{ margin: '0 0 20px', fontWeight: 600, fontSize: '1.4rem', color: theme.textPrimary }}>
        Historial de movimientos
      </h1>

      <div style={{ display: 'flex', gap: 8, marginBottom: 20 }}>
        {filters.map((f) => (
          <button key={f} onClick={() => setFilter(f)}
            style={{
              padding: '8px 20px', borderRadius: 20, border: 'none', cursor: 'pointer',
              fontSize: '0.85rem', fontWeight: 500, fontFamily: 'Inter, sans-serif',
              backgroundColor: filter === f ? theme.accent : theme.bgSurfaceAlt,
              color: filter === f ? '#fff' : theme.textSecondary,
              transition: 'all 0.2s',
            }}>
            {f}
          </button>
        ))}
      </div>

      <div style={{
        backgroundColor: theme.bgSurface, borderRadius: 12,
        border: `1px solid ${theme.border}`, padding: 4, overflow: 'hidden',
      }}>
        <TransactionTable transactions={filtered} />
      </div>
    </div>
  );
};

/* ══════════════════════════════════════════════════════════════
   SIDEBAR
   ══════════════════════════════════════════════════════════════ */

const Sidebar = ({ currentView, onNavigate, onLogout }) => {
  const { theme, isDark } = useContext(ThemeContext);

  const items = [
    { id: 'dashboard', label: 'Dashboard', icon: 'M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6' },
    { id: 'transfer', label: 'Transferir', icon: 'M12 19l9 2-9-18-9 18 9-2zm0 0v-8' },
    { id: 'history', label: 'Historial', icon: 'M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01' },
  ];

  const logoSpan = (text, w) => <span key={text} style={{ fontWeight: w, color: text === 'ETec' ? '#E2E8F0' : '#94A3B8' }}>{text}</span>;

  return (
    <div style={{
      width: 240, minWidth: 240, height: '100vh', display: 'flex', flexDirection: 'column',
      backgroundColor: theme.sidebar, color: '#E2E8F0',
      borderRight: `1px solid ${isDark ? '#1E2D45' : 'rgba(255,255,255,0.08)'}`,
      position: 'sticky', top: 0,
    }}>
      <div style={{ padding: '24px 20px', borderBottom: `1px solid rgba(255,255,255,0.06)` }}>
        <div style={{ fontSize: '1.4rem', display: 'flex', alignItems: 'center', gap: 6 }}>
          <span style={{ color: theme.accent, fontSize: '1.8rem', lineHeight: 1 }}>●</span>
          <span style={{ display: 'flex', gap: 2 }}>
            {logoSpan('ETec', 600)}
            {logoSpan('Bank', 300)}
          </span>
        </div>
      </div>

      <nav style={{ flex: 1, padding: '12px 0' }}>
        {items.map((item) => {
          const active = currentView === item.id;
          return (
            <button key={item.id} onClick={() => onNavigate(item.id)}
              style={{
                width: '100%', display: 'flex', alignItems: 'center', gap: 12,
                padding: '12px 20px', border: 'none', background: 'none', cursor: 'pointer',
                fontFamily: 'Inter, sans-serif', fontSize: '0.9rem', fontWeight: active ? 600 : 400,
                color: active ? theme.accent : '#94A3B8',
                backgroundColor: active ? 'rgba(37,99,235,0.1)' : 'transparent',
                borderLeft: active ? `3px solid ${theme.accent}` : '3px solid transparent',
                transition: 'all 0.15s', textAlign: 'left',
              }}
              onMouseEnter={(e) => { if (!active) { e.currentTarget.style.backgroundColor = 'rgba(255,255,255,0.04)'; e.currentTarget.style.color = '#E2E8F0'; } }}
              onMouseLeave={(e) => { if (!active) { e.currentTarget.style.backgroundColor = 'transparent'; e.currentTarget.style.color = '#94A3B8'; } }}
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}>
                <path d={item.icon} />
              </svg>
              {item.label}
            </button>
          );
        })}
      </nav>

      <div style={{ padding: '12px 20px', borderTop: `1px solid rgba(255,255,255,0.06)` }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
          <span style={{ fontSize: '0.78rem', color: '#64748B', fontWeight: 500 }}>Tema</span>
          <ThemeToggle />
        </div>
        <button onClick={onLogout}
          style={{
            width: '100%', display: 'flex', alignItems: 'center', gap: 10,
            padding: '10px 0', border: 'none', background: 'none', cursor: 'pointer',
            fontFamily: 'Inter, sans-serif', fontSize: '0.88rem', fontWeight: 400,
            color: '#94A3B8', transition: 'color 0.15s',
          }}
          onMouseEnter={(e) => { e.currentTarget.style.color = '#E2E8F0'; }}
          onMouseLeave={(e) => { e.currentTarget.style.color = '#94A3B8'; }}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4" />
            <polyline points="16 17 21 12 16 7" />
            <line x1="21" y1="12" x2="9" y2="12" />
          </svg>
          Cerrar sesión
        </button>
      </div>
    </div>
  );
};

/* ══════════════════════════════════════════════════════════════
   TRANSFER MODAL
   ══════════════════════════════════════════════════════════════ */

const TransferModal = ({ currency, amount, recipient, recipientType, onClose, onSuccess }) => {
  const { theme } = useContext(ThemeContext);
  const [status, setStatus] = useState('waiting');

  useEffect(() => {
    if (status === 'waiting') {
      const t = setTimeout(() => setStatus('approved'), 8000);
      return () => clearTimeout(t);
    }
    if (status === 'approved') {
      const t = setTimeout(() => onSuccess(), 2000);
      return () => clearTimeout(t);
    }
  }, [status, onSuccess]);

  const symbol = currency === 'USD' ? 'USD' : '$';

  return (
    <div style={{
      position: 'fixed', inset: 0, zIndex: 1000,
      backgroundColor: 'rgba(0,0,0,0.6)',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      fontFamily: 'Inter, sans-serif',
    }}>
      <div style={{
        width: 480, padding: 40, backgroundColor: theme.bgSurface, borderRadius: 16,
        border: `1px solid ${theme.border}`, textAlign: 'center',
      }}>
        {status === 'waiting' && (
          <>
            <div style={{ marginBottom: 20 }}>
              <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke={theme.accent} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ animation: 'spin 2s linear infinite' }}>
                <circle cx="12" cy="12" r="10" opacity="0.3" />
                <path d="M12 2a10 10 0 0 1 10 10" />
              </svg>
            </div>
            <h3 style={{ margin: '0 0 8px', color: theme.textPrimary, fontWeight: 600, fontSize: '1.1rem' }}>
              Autorización requerida
            </h3>
            <p style={{ margin: '0 0 4px', color: theme.textSecondary, fontSize: '0.88rem' }}>
              Hemos enviado un correo de autorización a tu cuenta registrada.
            </p>
            <p style={{ margin: '0 0 28px', color: theme.textMuted, fontSize: '0.8rem' }}>
              Esta pantalla se actualizará automáticamente.
            </p>
            <div style={{ display: 'flex', justifyContent: 'center', gap: 12 }}>
              <button style={{
                padding: '10px 24px', borderRadius: 8, border: `1.5px solid ${theme.accent}`,
                background: 'none', cursor: 'pointer', color: theme.accent, fontSize: '0.88rem',
                fontWeight: 500, fontFamily: 'Inter, sans-serif',
              }}>
                Reenviar correo
              </button>
              <button onClick={onClose} style={{
                padding: '10px 24px', borderRadius: 8, border: 'none',
                background: 'none', cursor: 'pointer', color: theme.textMuted, fontSize: '0.88rem',
                fontWeight: 500, fontFamily: 'Inter, sans-serif',
              }}>
                Cancelar
              </button>
            </div>
          </>
        )}

        {status === 'approved' && (
          <>
            <div style={{
              width: 64, height: 64, borderRadius: '50%', backgroundColor: theme.successBg,
              display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 20px',
            }}>
              <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke={theme.success} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="20 6 9 17 4 12" style={{ strokeDasharray: 30, strokeDashoffset: 0, animation: 'checkDraw 0.6s ease forwards' }} />
              </svg>
            </div>
            <h3 style={{ margin: '0 0 8px', color: theme.success, fontWeight: 600, fontSize: '1.15rem' }}>
              Transferencia aprobada
            </h3>
            <p style={{ margin: 0, color: theme.textSecondary, fontSize: '0.9rem' }}>
              {symbol} {formatCurrency(amount)} a {recipient}
            </p>
          </>
        )}

        {status === 'rejected' && (
          <>
            <div style={{
              width: 64, height: 64, borderRadius: '50%', backgroundColor: theme.errorBg,
              display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 20px',
            }}>
              <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke={theme.error} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="10" />
                <line x1="15" y1="9" x2="9" y2="15" />
                <line x1="9" y1="9" x2="15" y2="15" />
              </svg>
            </div>
            <h3 style={{ margin: '0 0 8px', color: theme.error, fontWeight: 600, fontSize: '1.15rem' }}>
              Transferencia rechazada
            </h3>
            <p style={{ margin: 0, color: theme.textSecondary, fontSize: '0.9rem' }}>
              La transferencia no pudo ser procesada.
            </p>
          </>
        )}
      </div>
    </div>
  );
};

/* ══════════════════════════════════════════════════════════════
   APP ROUTER
   ══════════════════════════════════════════════════════════════ */

const AppRouter = () => {
  const { theme } = useContext(ThemeContext);
  const [view, setView] = useState('login');
  const [transitionClass, setTransitionClass] = useState('view-active');
  const prevViewRef = useRef(view);
  const [globalHistory, setGlobalHistory] = useState(initialHistory);
  const [activeCurrency, setActiveCurrency] = useState(() => sessionStorage.getItem('etec_active_currency') || 'ARS');

  useEffect(() => {
    sessionStorage.setItem('etec_active_currency', activeCurrency);
  }, [activeCurrency]);

  const navigate = useCallback((target) => {
    if (target === view) return;
    setTransitionClass('view-enter');
    prevViewRef.current = view;
    setTimeout(() => {
      setView(target);
      requestAnimationFrame(() => {
        requestAnimationFrame(() => setTransitionClass('view-active'));
      });
    }, 50);
  }, [view]);

  useEffect(() => {
    const token = sessionStorage.getItem('etec_token');
    const publicViews = ['login', 'register', 'forgot', 'reset'];
    if (!token && !publicViews.includes(view)) {
      setView('login');
    }
  }, [view]);

  const addTransaction = useCallback((tx) => {
    setGlobalHistory((prev) => [tx, ...prev]);
  }, []);

  const handleLogout = () => {
    sessionStorage.removeItem('etec_token');
    setView('login');
  };

  const isPublicView = ['login', 'register', 'forgot', 'reset'].includes(view);

  const contentStyle = isPublicView
    ? {}
    : { flex: 1, marginLeft: 0, padding: '32px 36px', overflowY: 'auto', height: '100vh', boxSizing: 'border-box' };

  const renderView = () => {
    switch (view) {
      case 'login': return <LoginView onNavigate={navigate} />;
      case 'register': return <RegisterView onNavigate={navigate} />;
      case 'forgot': return <ForgotPasswordView onNavigate={navigate} />;
      case 'reset': return <ResetPasswordView onNavigate={navigate} />;
      case 'dashboard': return <DashboardView onNavigate={navigate} activeCurrency={activeCurrency} setActiveCurrency={setActiveCurrency} recentTransactions={globalHistory} />;
      case 'transfer': return <TransferView onNavigate={navigate} activeCurrency={activeCurrency} onTransferSuccess={addTransaction} />;
      case 'history': return <HistoryView transactions={globalHistory} />;
      default: return <LoginView onNavigate={navigate} />;
    }
  };

  return (
    <div style={{
      display: 'flex', minHeight: '100vh', backgroundColor: theme.bg,
      transition: 'background-color 0.25s',
    }}>
      {!isPublicView && (
        <Sidebar currentView={view} onNavigate={navigate} onLogout={handleLogout} />
      )}
      <div style={contentStyle} className={transitionClass}>
        {renderView()}
      </div>
    </div>
  );
};

/* ══════════════════════════════════════════════════════════════
   APP — ROOT COMPONENT
   ══════════════════════════════════════════════════════════════ */

const App = () => {
  const [isDark, setIsDark] = useState(() => {
    const saved = sessionStorage.getItem('etec_theme');
    return saved ? saved === 'dark' : true;
  });

  const [isPrivate, setIsPrivate] = useState(false);
  const [user, setUser] = useState(() => sessionStorage.getItem('etec_token') || null);

  useEffect(() => {
    sessionStorage.setItem('etec_theme', isDark ? 'dark' : 'light');
  }, [isDark]);

  useEffect(() => {
    const link = document.createElement('link');
    link.href = "https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&family=Roboto+Mono:wght@400;500;600&display=swap";
    link.rel = "stylesheet";
    document.head.appendChild(link);
    return () => { if (link.parentNode) document.head.removeChild(link); };
  }, []);

  const toggleTheme = useCallback(() => setIsDark((p) => !p), []);
  const togglePrivacy = useCallback(() => setIsPrivate((p) => !p), []);

  const login = useCallback((token) => {
    sessionStorage.setItem('etec_token', token);
    setUser(token);
  }, []);

  const logout = useCallback(() => {
    sessionStorage.removeItem('etec_token');
    setUser(null);
  }, []);

  const theme = isDark ? darkTheme : lightTheme;

  return (
    <ThemeContext.Provider value={{ theme, isDark, toggleTheme }}>
      <PrivacyContext.Provider value={{ isPrivate, togglePrivacy }}>
        <AuthContext.Provider value={{ user, login, logout }}>
          <div style={{
            backgroundColor: theme.bg,
            color: theme.textPrimary,
            transition: 'background-color 0.25s, color 0.25s',
            minHeight: '100vh',
          }}>
            <AppRouter />
          </div>
        </AuthContext.Provider>
      </PrivacyContext.Provider>
    </ThemeContext.Provider>
  );
};

/* ══════════════════════════════════════════════════════════════
   GLOBAL STYLES (injected via <style> tag on mount)
   ══════════════════════════════════════════════════════════════ */

const GlobalStyles = () => {
  useEffect(() => {
    const style = document.createElement('style');
    style.textContent = `
      *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
      body {
        font-family: 'Inter', sans-serif;
        -webkit-font-smoothing: antialiased;
        -moz-osx-font-smoothing: grayscale;
      }
      input::placeholder { color: #64748B; opacity: 0.6; }
      .view-enter {
        opacity: 0;
        transform: translateY(6px);
      }
      .view-active {
        opacity: 1;
        transform: translateY(0);
        transition: opacity 0.2s ease, transform 0.2s ease;
      }
      @keyframes shake {
        0%, 100% { transform: translateX(0); }
        25% { transform: translateX(-6px); }
        50% { transform: translateX(6px); }
        75% { transform: translateX(-4px); }
      }
      @keyframes pulse {
        0%, 100% { opacity: 0.4; }
        50% { opacity: 0.8; }
      }
      @keyframes spin {
        from { transform: rotate(0deg); }
        to { transform: rotate(360deg); }
      }
      @keyframes checkDraw {
        from { stroke-dashoffset: 30; }
        to { stroke-dashoffset: 0; }
      }
      ::-webkit-scrollbar { width: 6px; }
      ::-webkit-scrollbar-track { background: transparent; }
      ::-webkit-scrollbar-thumb { background: #1E2D45; border-radius: 3px; }
    `;
    document.head.appendChild(style);
    return () => { if (style.parentNode) document.head.removeChild(style); };
  }, []);

  return null;
};

const AppWithStyles = () => (
  <>
    <GlobalStyles />
    <App />
  </>
);

export default AppWithStyles;
