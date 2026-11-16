import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  FiArrowRight,
  FiGlobe,
  FiMenu,
  FiX,
  FiPlay,
  FiPause,
  FiRotateCcw,
  FiMaximize2,
  FiUser,
  FiShield,
  FiHeart,
  FiMonitor,
  FiCalendar,
} from 'react-icons/fi';
import { MdOutlineLocalHospital, MdOutlineFlight, MdOutlineHealthAndSafety } from 'react-icons/md';
import { Button, Logo, IconBubble, Modal } from '../components/ui';
import { useAuth } from '../context/AuthContext';
import heroImg from '../assets/images/hero.jpg';
import hero1Img from '../assets/images/hero1.jpg';
import '../styles/pages/home.css';

const SERVICES = [
  { icon: <FiMonitor />, title: 'Consult Online', text: 'Video or phone consultations with specialists before you travel.' },
  { icon: <MdOutlineLocalHospital />, title: 'Choose Hospital', text: 'Compare accredited hospitals, outcomes and estimates.' },
  { icon: <FiCalendar />, title: 'Plan Your Visit', text: 'Dates, admissions and follow-ups organised for you.' },
  { icon: <MdOutlineFlight />, title: 'Travel & Visa Support', text: 'Medical visa letters, flights and airport pickup.' },
  { icon: <MdOutlineHealthAndSafety />, title: 'End-to-End Care', text: 'One coordinator from first report to recovery at home.' },
];

const WHY = [
  { icon: <FiUser />, title: 'Trusted Doctors', text: 'Verified specialists with years of international patient experience.' },
  { icon: <MdOutlineLocalHospital />, title: 'Top Hospitals in India', text: 'JCI and NABH accredited partner hospitals across major cities.' },
  { icon: <FiHeart />, title: 'Personalised Care Coordination', text: 'A dedicated coordinator who speaks your language.' },
  { icon: <FiShield />, title: 'Affordable Treatment', text: 'Clear cost estimates with no hidden charges.' },
];

const LINKS = [
  { href: '#services', label: 'Services' },
  { href: '#why', label: 'Why HopeDox' },
  { href: '#journey', label: 'How it works' },
];

const VIDEO_DURATION_MS = 5000; // 5 seconds

function JourneyVideoPlayer({ onExpand }) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [progress, setProgress] = useState(0); // 0 to 100%
  const [currentTime, setCurrentTime] = useState(0); // 0 to 5 seconds
  const [hasEnded, setHasEnded] = useState(false);
  const timerRef = useRef(null);
  const startTimeRef = useRef(null);
  const pausedTimeRef = useRef(0);

  const startPlayback = () => {
    setIsPlaying(true);
    setHasEnded(false);
    startTimeRef.current = Date.now() - pausedTimeRef.current;

    clearInterval(timerRef.current);
    timerRef.current = setInterval(() => {
      const elapsed = Date.now() - startTimeRef.current;
      if (elapsed >= VIDEO_DURATION_MS) {
        clearInterval(timerRef.current);
        setProgress(100);
        setCurrentTime(5);
        setIsPlaying(false);
        setHasEnded(true);
        pausedTimeRef.current = 0;
      } else {
        const p = (elapsed / VIDEO_DURATION_MS) * 100;
        setProgress(p);
        setCurrentTime(elapsed / 1000);
        pausedTimeRef.current = elapsed;
      }
    }, 35);
  };

  const pausePlayback = () => {
    setIsPlaying(false);
    clearInterval(timerRef.current);
  };

  const replay = () => {
    pausedTimeRef.current = 0;
    setProgress(0);
    setCurrentTime(0);
    startPlayback();
  };

  const togglePlay = () => {
    if (isPlaying) {
      pausePlayback();
    } else if (hasEnded) {
      replay();
    } else {
      startPlayback();
    }
  };

  useEffect(() => {
    return () => clearInterval(timerRef.current);
  }, []);

  const formattedSeconds = Math.min(5, Math.floor(currentTime));

  return (
    <div className={`journey__media ${isPlaying ? 'is-playing' : ''}`}>
      <img
        src={hero1Img}
        alt="Patients on their health journey"
        className="journey__video-img"
      />
      <div className="journey__video-overlay" />

      {/* Video Badge */}
      <div className={`journey__badge ${isPlaying ? 'is-live' : ''}`}>
        <span className="journey__badge-dot" />
        <span>{isPlaying ? 'Playing • 5s Story' : hasEnded ? 'Completed • 5s' : '5s Video Story'}</span>
      </div>

      {/* Main Center Play / Pause / Replay Button */}
      <button
        className="journey__play"
        aria-label={isPlaying ? 'Pause video' : hasEnded ? 'Replay video' : 'Play video: Your health journey'}
        onClick={togglePlay}
      >
        {isPlaying ? <FiPause /> : hasEnded ? <FiRotateCcw /> : <FiPlay className="icon-play" />}
      </button>

      {hasEnded && (
        <div className="journey__ended-badge">
          <span>✓ 5s Story Finished • Click to Replay</span>
        </div>
      )}

      {/* Video Controls Bar */}
      <div className="journey__controls">
        <div
          className="journey__progress-track"
          onClick={(e) => {
            const rect = e.currentTarget.getBoundingClientRect();
            const clickX = e.clientX - rect.left;
            const newP = Math.max(0, Math.min(100, (clickX / rect.width) * 100));
            const newElapsed = (newP / 100) * VIDEO_DURATION_MS;
            pausedTimeRef.current = newElapsed;
            setProgress(newP);
            setCurrentTime(newElapsed / 1000);
            if (isPlaying) startPlayback();
          }}
        >
          <div className="journey__progress-fill" style={{ width: `${progress}%` }} />
        </div>

        <div className="journey__controls-bar">
          <div className="row" style={{ gap: 8, alignItems: 'center' }}>
            <button className="journey__btn-mini" onClick={togglePlay} aria-label={isPlaying ? 'Pause' : 'Play'}>
              {isPlaying ? <FiPause /> : hasEnded ? <FiRotateCcw /> : <FiPlay className="icon-play" />}
            </button>
            <span>0:0{formattedSeconds} / 0:05</span>
          </div>
          {onExpand && (
            <button className="journey__btn-mini" onClick={onExpand} aria-label="Expand video">
              <FiMaximize2 />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export default function Home() {
  const { isAuthenticated } = useAuth();
  const [menu, setMenu] = useState(false);
  const [video, setVideo] = useState(false);
  const ctaTo = isAuthenticated ? '/consultations/new' : '/register';

  return (
    <div className="home">
      <header className="site-header">
        <div className="container site-header__inner">
          <Logo size={34} />
          <nav className="site-nav" aria-label="Primary">
            {LINKS.map((l) => <a key={l.href} href={l.href}>{l.label}</a>)}
            <Link to="/doctors">Find Doctors</Link>
          </nav>
          <div className="site-header__actions">
            <button className="lang-btn" aria-label="Change language"><FiGlobe /> EN</button>
            {isAuthenticated ? (
              <Button as="link" to="/dashboard" size="sm">My Dashboard</Button>
            ) : (
              <>
                <Button as="link" to="/login" variant="ghost" size="sm">Login</Button>
                <Button as="link" to="/register" size="sm">Register</Button>
              </>
            )}
            <button className="icon-btn site-menu-btn" aria-label="Open menu" onClick={() => setMenu(true)}><FiMenu /></button>
          </div>
        </div>
      </header>

      {menu && (
        <div className="drawer" onClick={() => setMenu(false)}>
          <div className="drawer__panel" onClick={(e) => e.stopPropagation()}>
            <div className="row-between" style={{ marginBottom: 12 }}>
              <Logo />
              <button className="icon-btn" aria-label="Close menu" onClick={() => setMenu(false)}><FiX /></button>
            </div>
            {LINKS.map((l) => <a key={l.href} href={l.href} onClick={() => setMenu(false)}>{l.label}</a>)}
            <Link to="/doctors" onClick={() => setMenu(false)}>Find Doctors</Link>
            <div style={{ marginTop: 'auto' }} className="stack">
              {isAuthenticated ? <Button as="link" to="/dashboard" block>My Dashboard</Button> : (
                <>
                  <Button as="link" to="/register" block>Create account</Button>
                  <Button as="link" to="/login" variant="outline" block>Login</Button>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Hero Section with hero.jpg */}
      <section className="hero">
        <img
          src={heroImg}
          alt="Healthcare in India - Scenic Palace View"
          className="hero__img"
        />
        <div className="hero__fade" />
        <div className="container hero__inner">
          <div className="hero__copy">
            <h1>Quality Healthcare in India <span>Made Simple</span></h1>
            <p>Trusted doctors. World-class hospitals. Personalised support for your journey.</p>
            <div className="hero__ctas">
              <Button as="link" to={ctaTo} size="lg" iconRight={<FiArrowRight />}>Plan Your Treatment</Button>
              <Button as="link" to="/doctors" size="lg" variant="outline">Find a Doctor</Button>
            </div>
          </div>
        </div>
      </section>

      {/* Services Strip */}
      <section className="container services-wrap" id="services">
        <div className="services card">
          {SERVICES.map((s) => (
            <Link key={s.title} to={ctaTo} className="service">
              <IconBubble>{s.icon}</IconBubble>
              <strong>{s.title}</strong>
              <span className="service__text">{s.text}</span>
            </Link>
          ))}
        </div>
      </section>

      {/* Why HopeDox Section */}
      <section className="container section" id="why">
        <h2 className="section__title">Why Choose HopeDox</h2>
        <div className="why">
          {WHY.map((w) => (
            <div key={w.title} className="why__item">
              <IconBubble size={52}>{w.icon}</IconBubble>
              <strong>{w.title}</strong>
              <p className="muted text-sm">{w.text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Journey Section with hero1.jpg 5-second video player */}
      <section className="container section" id="journey">
        <div className="journey card">
          <JourneyVideoPlayer onExpand={() => setVideo(true)} />

          <div className="journey__copy">
            <h2>Your Health Journey, Our Care</h2>
            <p className="muted">From consultation to recovery — we are with you at every step. Share your reports, get expert opinions within 48 hours, and travel with everything arranged.</p>
            <ol className="journey__steps">
              <li><span>1</span> Upload your medical reports</li>
              <li><span>2</span> Get doctor opinions & treatment estimates</li>
              <li><span>3</span> Travel, treat and recover with support</li>
            </ol>
            <Button as="link" to={ctaTo} iconRight={<FiArrowRight />}>Get started</Button>
          </div>
        </div>
      </section>

      <footer className="site-footer">
        <div className="container">
          <div className="site-footer__grid">
            <div className="site-footer__brand">
              <Logo light size={34} />
              <p className="text-sm" style={{ marginTop: 12, maxWidth: 320 }}>Helping international patients access trusted, affordable healthcare in India.</p>
            </div>
            <div><h4>Patients</h4><Link to="/doctors">Find Doctors</Link><Link to="/register">Plan Treatment</Link><Link to="/travel">Travel & Visa</Link></div>
            <div><h4>Company</h4><a href="#why">About us</a><a href="#journey">How it works</a><a href="#services">Services</a></div>
            <div><h4>Support</h4><Link to="/care">Contact coordinator</Link><a href="#top">Privacy policy</a><a href="#top">Terms of use</a></div>
          </div>
          <div className="site-footer__bottom">
            <span>© {new Date().getFullYear()} HopeDox. All rights reserved.</span>
            <span>Your data is encrypted and shared only with your consent.</span>
          </div>
        </div>
      </footer>

      {/* Video Modal with 5s player */}
      <Modal open={video} onClose={() => setVideo(false)} title="Your Health Journey (5s Story)" size="lg">
        <div className="modal-video-box">
          <JourneyVideoPlayer />
        </div>
      </Modal>
    </div>
  );
}
