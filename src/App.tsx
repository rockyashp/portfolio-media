import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import { Instagram, Moon, Sun } from 'lucide-react';
import { portfolioPhotos } from './data';
import Clothesline from './components/Clothesline';
import GalleryView from './components/GalleryView';
import WorkView from './components/WorkView';
import AboutView, { Reveal } from './components/AboutView';
import InquiryCard from './components/InquiryCard';
import { HeadlineReveal } from './components/HeadlineReveal';

const EASE = [0.22, 0.8, 0.25, 1] as const;
const VIEWS = ['main', 'work', 'gallery', 'about', 'contact'] as const;
type View = (typeof VIEWS)[number];
const HERO_COUNT = 11;

const readHash = (): View => {
  const v = location.hash.replace(/^#\/?/, '') as View;
  return VIEWS.includes(v) ? v : 'main';
};

function useTheme() {
  const [dark, setDark] = useState(() => document.documentElement.classList.contains('dark'));
  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark);
  }, [dark]);
  const toggle = () => setDark((d) => {
    // saved only on an explicit toggle, so visitors who never touch it keep following their OS
    try { localStorage.setItem('theme', d ? 'light' : 'dark'); } catch { /* private mode */ }
    return !d;
  });
  return [dark, toggle] as const;
}

export default function App() {
  const [view, setView] = useState<View>(readHash);
  const [dark, toggleTheme] = useTheme();
  const [heroIndex, setHeroIndex] = useState(0);

  useEffect(() => {
    const onHash = () => setView(readHash());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);
  useEffect(() => { window.scrollTo(0, 0); }, [view]);

  // Landscape frames read best on the line; fill with the rest if there aren't enough.
  const hero = useMemo(() => {
    const land = portfolioPhotos.filter((p) => (p.width ?? 0) > (p.height ?? 0));
    const rest = portfolioPhotos.filter((p) => !land.includes(p));
    return [...land, ...rest].slice(0, HERO_COUNT);
  }, []);

  return (
    <MotionConfig reducedMotion="user">
    <div className="min-h-screen bg-bg text-ink">
      <AnimatePresence mode="wait">
        <motion.main
          key={view}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.35, ease: EASE } }}
          transition={{ duration: 0.7, ease: EASE }}
        >
          {view === 'main' && (
            <div className="fixed inset-0 overflow-hidden">
              <Clothesline photos={hero} onIndexChange={setHeroIndex} />
              <div className="absolute left-5 top-20 sm:left-[80px] sm:top-[clamp(92px,11vh,104px)] pointer-events-none z-[2100]">
                <HeadlineReveal text="Yash Patil" size="clamp(48px,min(8.4vw,15vh),170px)" />
                <div className="mt-5 sm:mt-6 h-px w-10 bg-line" />
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.9, ease: EASE, delay: 0.55 }}
                  className="mt-3 sm:mt-4 max-w-[380px]"
                >
                  <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-ink-3">Freelance</p>
                  <p className="mt-2 text-[clamp(20px,1.6vw,28px)] leading-tight">Photographer, videographer &amp; cinematographer.</p>
                  <p className="mt-3 text-[13px] leading-[1.6] text-ink-2 hidden sm:block [@media(max-height:520px)]:hidden">
                    Portraits, events, sports and candid moments, told in stills and in motion. Available for shoots, coverage and films.
                  </p>
                  <p className="mt-3 text-[13px] leading-[1.6] text-ink-3 hidden sm:block [@media(max-height:520px)]:hidden">
                    Scroll or drag the line, click a print to look closer.
                  </p>
                </motion.div>
              </div>
              <div className="pill absolute right-5 top-5 sm:right-[60px] sm:top-[34px] h-10 px-4 text-[11px] tabular-nums z-[2100] hidden sm:inline-flex">
                {String(heroIndex + 1).padStart(2, '0')} — {String(hero.length).padStart(2, '0')}
              </div>
            </div>
          )}
          {view === 'gallery' && <GalleryView photos={portfolioPhotos} />}
          {view === 'work' && <WorkView />}
          {view === 'about' && <AboutView />}
          {view === 'contact' && (
            <div className="px-5 sm:px-[60px] pt-24 sm:pt-[120px] pb-40 max-w-[1400px] grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_minmax(0,576px)] gap-14 lg:gap-16 items-start">
              <div>
              <HeadlineReveal text="Contact" />
              <div className="mt-7 h-px w-10 bg-line" />
              <Reveal delay={0.3}>
                <p className="mt-6 max-w-[460px] text-[15px] leading-[1.7] text-ink-2 font-light">
                  Send a message to inquire about prints, organize photoshoot sessions, or collaborate on architectural/creative projects.
                </p>
                <a
                  href="https://www.instagram.com/me_n_yashp/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-6 inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.14em] text-ink hover:text-ink-3 transition-colors"
                >
                  <Instagram className="w-4 h-4" /> @me_n_yashp
                </a>
              </Reveal>
              </div>
              {/* form sits beside the heading on wide screens, below it on narrow ones */}
              <div className="lg:pt-3"><Reveal delay={0.4}><InquiryCard /></Reveal></div>
            </div>
          )}
        </motion.main>
      </AnimatePresence>

      {/* on scrolling pages, content fades out under the floating logo and nav instead of colliding with them */}
      {(view === 'work' || view === 'about' || view === 'contact') && (
        <>
          <div aria-hidden className="pointer-events-none fixed inset-x-0 top-0 h-20 sm:h-28 bg-gradient-to-b from-bg via-bg/85 to-transparent z-[2900]" />
          <div aria-hidden className="pointer-events-none fixed inset-x-0 bottom-0 h-24 sm:h-28 bg-gradient-to-t from-bg via-bg/85 to-transparent z-[2900]" />
        </>
      )}

      {/* chrome: logo, nav, theme — fixed over every view */}
      <motion.a
        href="#/main"
        className="pill fixed left-5 top-5 sm:left-[60px] sm:top-[34px] h-10 px-4 text-[13px] font-medium z-[3000]"
        initial={{ opacity: 0, y: -12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, ease: EASE, delay: 0.1 }}
      >
        Yash Patil
      </motion.a>

      <motion.nav
        aria-label="Main"
        className="pill fixed left-1/2 bottom-5 sm:bottom-[34px] p-1 z-[3000] text-[10px] sm:text-[11px]"
        initial={{ opacity: 0, y: 30, x: '-50%' }} animate={{ opacity: 1, y: 0, x: '-50%' }} transition={{ duration: 0.9, ease: EASE, delay: 0.6 }}
      >
        {VIEWS.map((v) => (
          <a
            key={v}
            href={`#/${v}`}
            aria-current={view === v ? 'page' : undefined}
            className={`relative h-9 px-3 sm:px-4 inline-flex items-center rounded-full transition-colors duration-300 ${view === v ? 'text-bg font-semibold' : 'text-ink hover:text-ink-3'}`}
          >
            {view === v && (
              <motion.span layoutId="nav-active" className="absolute inset-0 rounded-full bg-ink" transition={{ type: 'spring', bounce: 0.18, duration: 0.6 }} />
            )}
            <span className="relative">{v}</span>
          </a>
        ))}
      </motion.nav>

      <motion.button
        onClick={toggleTheme}
        aria-label={dark ? 'Switch to light theme' : 'Switch to dark theme'}
        className="pill fixed right-5 top-5 sm:right-auto sm:top-auto sm:left-[60px] sm:bottom-[34px] h-10 w-10 justify-center sm:w-auto sm:h-11 sm:justify-start sm:pl-1.5 sm:pr-4 gap-2.5 text-[11px] z-[3000] cursor-pointer"
        initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, ease: EASE, delay: 0.75 }}
      >
        <span className="w-8 h-8 rounded-full bg-ink text-bg grid place-items-center overflow-hidden">
          <AnimatePresence mode="wait" initial={false}>
            <motion.span
              key={dark ? 'moon' : 'sun'}
              initial={{ rotate: -90, opacity: 0 }} animate={{ rotate: 0, opacity: 1 }} exit={{ rotate: 90, opacity: 0 }}
              transition={{ duration: 0.3, ease: EASE }}
            >
              {dark ? <Moon className="w-3.5 h-3.5" /> : <Sun className="w-3.5 h-3.5" />}
            </motion.span>
          </AnimatePresence>
        </span>
        <span className="hidden sm:inline">{dark ? 'Dark' : 'Light'}</span>
      </motion.button>
    </div>
    </MotionConfig>
  );
}
