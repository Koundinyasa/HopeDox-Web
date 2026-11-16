import { Outlet } from 'react-router-dom';
import { FiShield, FiUsers, FiHeart } from 'react-icons/fi';
import { Logo } from '../ui';

export default function AuthLayout() {
  return (
    <div className="auth">
      <aside className="auth__aside">
        <Logo light size={36} />
        <div className="auth__aside-body">
          <h2>Your health journey to India, guided at every step.</h2>
          <ul className="auth__points">
            <li><FiShield /> Trusted doctors at accredited hospitals</li>
            <li><FiUsers /> A personal care coordinator from day one</li>
            <li><FiHeart /> Transparent, affordable treatment plans</li>
          </ul>
        </div>
      </aside>
      <main className="auth__main">
        <div className="auth__mobile-logo"><Logo size={32} /></div>
        <div className="auth__card">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
