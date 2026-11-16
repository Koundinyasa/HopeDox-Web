import { useEffect, useId, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { FiArrowLeft, FiEye, FiEyeOff, FiX, FiCheck, FiAlertCircle, FiChevronDown } from 'react-icons/fi';
import { initials } from '../../utils/format';

/* ---------- Brand ---------- */
export function LogoMark({ size = 32, light = false, className = '' }) {
  const src = light ? '/hopedox-mark-light.png' : '/hopedox-mark.png';
  return (
    <img
      src={src}
      alt="HopeDox"
      className={`logo-mark ${className}`}
      width={size}
      height={Math.round(size * (239 / 257))}
      style={{ width: size, height: 'auto', display: 'inline-block', verticalAlign: 'middle' }}
    />
  );
}

export function Logo({ to = '/', light = false, size = 32, className = '' }) {
  const src = light ? '/hopedox-logo-light.png' : '/hopedox-logo.png';
  return (
    <Link to={to} className={`logo ${light ? 'logo--light' : ''} ${className}`} aria-label="HopeDox home">
      <img
        src={src}
        alt="HopeDox"
        className="logo__img"
        height={size}
        style={{ height: size, width: 'auto', display: 'inline-block', verticalAlign: 'middle' }}
      />
    </Link>
  );
}

/* ---------- Buttons ---------- */
export function Button({ variant = 'primary', size = 'md', block, loading, icon, iconRight, children, className = '', as, ...rest }) {
  const cls = `btn btn--${variant} btn--${size} ${block ? 'btn--block' : ''} ${className}`;
  const content = (
    <>
      {loading ? <Spinner size={16} /> : icon}
      {children && <span>{children}</span>}
      {!loading && iconRight}
    </>
  );
  if (as === 'link') return <Link className={cls} {...rest}>{content}</Link>;
  return <button className={cls} disabled={loading || rest.disabled} {...rest}>{content}</button>;
}

export function IconButton({ label, children, className = '', badge, ...rest }) {
  return (
    <button className={`icon-btn ${className}`} aria-label={label} title={label} {...rest}>
      {children}
      {badge ? <span className="icon-btn__badge" aria-hidden="true" /> : null}
    </button>
  );
}

export function Spinner({ size = 20 }) {
  return <span className="spinner" style={{ width: size, height: size }} role="status" aria-label="Loading" />;
}

/* ---------- Forms ---------- */
export function Field({ label, error, hint, children, htmlFor, action }) {
  return (
    <div className={`field ${error ? 'field--error' : ''}`}>
      {(label || action) && (
        <div className="field__head">
          {label && <label htmlFor={htmlFor} className="field__label">{label}</label>}
          {action}
        </div>
      )}
      {children}
      {error ? <p className="field__error">{error}</p> : hint ? <p className="field__hint">{hint}</p> : null}
    </div>
  );
}

export function Input({ label, error, hint, icon, type = 'text', id, action, className = '', ...rest }) {
  const autoId = useId();
  const inputId = id || autoId;
  const [show, setShow] = useState(false);
  const isPassword = type === 'password';
  return (
    <Field label={label} error={error} hint={hint} htmlFor={inputId} action={action}>
      <div className={`input ${icon ? 'input--icon' : ''} ${className}`}>
        {icon && <span className="input__icon">{icon}</span>}
        <input id={inputId} type={isPassword && show ? 'text' : type} aria-invalid={!!error} {...rest} />
        {isPassword && (
          <button type="button" className="input__toggle" onClick={() => setShow((s) => !s)} aria-label={show ? 'Hide password' : 'Show password'}>
            {show ? <FiEyeOff /> : <FiEye />}
          </button>
        )}
      </div>
    </Field>
  );
}

export function Select({ label, error, hint, options = [], placeholder, id, className = '', ...rest }) {
  const autoId = useId();
  const selectId = id || autoId;
  return (
    <Field label={label} error={error} hint={hint} htmlFor={selectId}>
      <div className={`input input--select ${className}`}>
        <select id={selectId} aria-invalid={!!error} {...rest}>
          {placeholder !== undefined && <option value="">{placeholder}</option>}
          {options.map((o) => {
            const opt = typeof o === 'string' ? { value: o, label: o } : o;
            return <option key={opt.value} value={opt.value}>{opt.label}</option>;
          })}
        </select>
        <FiChevronDown className="input__chev" aria-hidden="true" />
      </div>
    </Field>
  );
}

export function Textarea({ label, error, hint, id, ...rest }) {
  const autoId = useId();
  const tid = id || autoId;
  return (
    <Field label={label} error={error} hint={hint} htmlFor={tid}>
      <div className="input input--textarea"><textarea id={tid} rows={4} {...rest} /></div>
    </Field>
  );
}

export function Checkbox({ label, ...rest }) {
  return (
    <label className="checkbox">
      <input type="checkbox" {...rest} />
      <span className="checkbox__box"><FiCheck /></span>
      <span>{label}</span>
    </label>
  );
}

/* ---------- Feedback ---------- */
export function Alert({ tone = 'error', children, onClose }) {
  if (!children) return null;
  return (
    <div className={`alert alert--${tone}`} role={tone === 'error' ? 'alert' : 'status'}>
      {tone === 'error' ? <FiAlertCircle /> : <FiCheck />}
      <div className="grow">{children}</div>
      {onClose && <button className="alert__close" onClick={onClose} aria-label="Dismiss"><FiX /></button>}
    </div>
  );
}

export function Loader({ label = 'Loading…', block }) {
  return <div className={`loader ${block ? 'loader--block' : ''}`}><Spinner /><span>{label}</span></div>;
}

export function Skeleton({ h = 16, w = '100%', r = 8, style }) {
  return <span className="skeleton" style={{ height: h, width: w, borderRadius: r, ...style }} />;
}

export function EmptyState({ icon, title, text, action }) {
  return (
    <div className="empty">
      {icon && <div className="empty__icon">{icon}</div>}
      <h3>{title}</h3>
      {text && <p className="muted">{text}</p>}
      {action}
    </div>
  );
}

export function ErrorState({ error, onRetry }) {
  return (
    <EmptyState
      icon={<FiAlertCircle />}
      title="Couldn't load this"
      text={error?.message || 'Something went wrong.'}
      action={onRetry && <Button variant="outline" onClick={onRetry}>Try again</Button>}
    />
  );
}

/* ---------- Display ---------- */
export function Card({ className = '', children, as: Tag = 'div', ...rest }) {
  return <Tag className={`card ${className}`} {...rest}>{children}</Tag>;
}

export function Tag({ tone = 'green', children }) {
  return <span className={`tag tag--${tone}`}>{children}</span>;
}

const AVATAR_TONES = ['#2e6b3e', '#3a6ea5', '#8a5a9e', '#b5653a', '#2f8a83', '#6b7a2e'];
export function Avatar({ name = '', src, size = 44, online, className = '' }) {
  const tone = AVATAR_TONES[[...name].reduce((a, c) => a + c.charCodeAt(0), 0) % AVATAR_TONES.length];
  return (
    <span className={`avatar ${className}`} style={{ width: size, height: size, fontSize: size * 0.38, '--av': tone }}>
      {src ? <img src={src} alt="" /> : initials(name)}
      {online !== undefined && <span className={`avatar__dot ${online ? 'is-online' : ''}`} />}
    </span>
  );
}

export function IconBubble({ children, tone = 'green', size = 44 }) {
  return <span className={`icon-bubble icon-bubble--${tone}`} style={{ width: size, height: size }}>{children}</span>;
}

/* ---------- Navigation helpers ---------- */
export function PageHeader({ title, subtitle, back, actions }) {
  const navigate = useNavigate();
  return (
    <div className="page-header">
      <div className="row grow" style={{ alignItems: 'flex-start' }}>
        {back && (
          <button className="page-header__back" onClick={() => (typeof back === 'string' ? navigate(back) : navigate(-1))} aria-label="Go back">
            <FiArrowLeft />
          </button>
        )}
        <div className="grow">
          <h1 className="page-title">{title}</h1>
          {subtitle && <p className="muted page-subtitle">{subtitle}</p>}
        </div>
      </div>
      {actions && <div className="page-header__actions">{actions}</div>}
    </div>
  );
}

export function Stepper({ steps, current, compact }) {
  return (
    <ol className={`stepper ${compact ? 'stepper--compact' : ''}`}>
      {steps.map((s, i) => {
        const state = i < current ? 'done' : i === current ? 'active' : 'todo';
        return (
          <li key={s} className={`stepper__item is-${state}`} aria-current={state === 'active' ? 'step' : undefined}>
            <span className="stepper__dot">{state === 'done' ? <FiCheck /> : i + 1}</span>
            <span className="stepper__label">{s}</span>
          </li>
        );
      })}
    </ol>
  );
}

export function Modal({ open, onClose, title, children, footer, size = 'md' }) {
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => e.key === 'Escape' && onClose?.();
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = prev; };
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="modal" role="dialog" aria-modal="true" aria-label={title} onMouseDown={(e) => e.target === e.currentTarget && onClose?.()}>
      <div className={`modal__panel modal__panel--${size}`}>
        <div className="modal__head">
          <h2>{title}</h2>
          <IconButton label="Close" onClick={onClose}><FiX /></IconButton>
        </div>
        <div className="modal__body">{children}</div>
        {footer && <div className="modal__foot">{footer}</div>}
      </div>
    </div>
  );
}

export function Tabs({ tabs, value, onChange }) {
  return (
    <div className="tabs" role="tablist">
      {tabs.map((t) => (
        <button key={t.value} role="tab" aria-selected={value === t.value} className={`tabs__tab ${value === t.value ? 'is-active' : ''}`} onClick={() => onChange(t.value)}>
          {t.label}
          {t.count !== undefined && <span className="tabs__count">{t.count}</span>}
        </button>
      ))}
    </div>
  );
}
