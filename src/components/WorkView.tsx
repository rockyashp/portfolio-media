import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Maximize, Play, Volume2, VolumeX } from 'lucide-react';
import { portfolioPhotos, videoCovers } from '../data';
import { PhotoItem } from '../types';
import { Viewer } from './GalleryView';
import { HeadlineReveal } from './HeadlineReveal';

const EASE = [0.22, 0.8, 0.25, 1] as const;

interface VideoItem {
  id: string;
  videoUrl: string;
  coverUrl: string;
}

// Covers come from media/covers/<name>.* via `npm run media`.
const portfolioVideos: VideoItem[] = [
  { id: 'vid-1', videoUrl: '/Videos/Vid1.mp4', coverUrl: videoCovers.Vid1 },
  { id: 'vid-2', videoUrl: '/Videos/Vid2.mp4', coverUrl: videoCovers.Vid2 },
  { id: 'vid-3', videoUrl: '/Videos/Vid3.mp4', coverUrl: videoCovers.Vid3 },
  { id: 'vid-4', videoUrl: 'https://drive.google.com/file/d/1FkipFZNhgNZSiGLIeoFWzQyQhYer0W_J/view', coverUrl: videoCovers.Vid4 },
];

function VideoCard({ video, index }: { video: VideoItem; index: number }) {
  const [isHovered, setIsHovered] = useState(false);
  // the pop-out is ~2x the card; pin it to the edge it would otherwise spill over
  const [align, setAlign] = useState<'center' | 'left' | 'right'>('center');
  const [isMuted, setIsMuted] = useState(true);
  const videoRef = useRef<HTMLVideoElement>(null);

  return (
    <motion.div
      initial={{ opacity: 0, y: 40 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 1, ease: EASE, delay: 0.25 + index * 0.08 }}
      onMouseEnter={(e) => {
        const r = e.currentTarget.getBoundingClientRect();
        const spill = r.width * 0.6;
        setAlign(r.right + spill > window.innerWidth ? 'right' : r.left - spill < 0 ? 'left' : 'center');
        setIsHovered(true);
      }}
      className="relative aspect-[3/4] bg-white p-[3%] shadow-[0_2px_6px_rgba(0,0,0,.1),0_24px_50px_-24px_rgba(0,0,0,.45)] cursor-pointer"
    >
      <div className="relative w-full h-full overflow-hidden bg-well">
        <img
          src={video.coverUrl}
          alt="Video cover"
          loading="lazy"
          decoding="async"
          className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 ease-out-soft hover:scale-105"
        />
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="w-12 h-12 rounded-full bg-white/85 backdrop-blur flex items-center justify-center shadow-lg">
            <Play className="w-4 h-4 text-black fill-black ml-0.5" />
          </div>
        </div>
      </div>

      {/* 16:9 preview that pops out on hover */}
      <AnimatePresence>
        {isHovered && (
          <motion.div
            initial={{ opacity: 0, scale: 0.85, x: align === 'center' ? '-50%' : 0, y: '-50%' }}
            animate={{ opacity: 1, scale: 1, x: align === 'center' ? '-50%' : 0, y: '-50%' }}
            exit={{ opacity: 0, scale: 0.85, x: align === 'center' ? '-50%' : 0, y: '-50%' }}
            style={{ transformOrigin: align === 'center' ? '50% 50%' : align === 'left' ? '0 50%' : '100% 50%' }}
            transition={{ duration: 0.35, ease: EASE }}
            onMouseLeave={() => setIsHovered(false)}
            className={`absolute top-1/2 ${align === 'center' ? 'left-1/2' : align === 'left' ? 'left-0' : 'right-0'} w-[160%] sm:w-[180%] md:w-[210%] aspect-[16/9] overflow-hidden bg-black border-[6px] border-white shadow-[0_40px_100px_-20px_rgba(0,0,0,.7)] z-50`}
          >
            {video.videoUrl.includes('drive.google.com') ? (
              <iframe
                src={video.videoUrl.replace('/view', '/preview')}
                className="w-full h-full border-0"
                allow="autoplay; encrypted-media; picture-in-picture"
                allowFullScreen
              />
            ) : (
              <video ref={videoRef} src={video.videoUrl} autoPlay loop muted={isMuted} playsInline className="w-full h-full object-cover" />
            )}
            <button
              onClick={(e) => {
                e.stopPropagation();
                const v = videoRef.current as (HTMLVideoElement & { webkitRequestFullscreen?: () => void }) | null;
                if (v?.requestFullscreen) v.requestFullscreen();
                else v?.webkitRequestFullscreen?.();
              }}
              className="absolute bottom-3 right-14 bg-black/70 hover:bg-white hover:text-black text-white p-2 rounded-full backdrop-blur-md transition-colors duration-300 cursor-pointer"
              title="Fullscreen"
            >
              <Maximize className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={(e) => { e.stopPropagation(); setIsMuted(!isMuted); }}
              className="absolute bottom-3 right-3 bg-black/70 hover:bg-white hover:text-black text-white p-2 rounded-full backdrop-blur-md transition-colors duration-300 cursor-pointer"
              title={isMuted ? 'Unmute' : 'Mute'}
            >
              {isMuted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

// Photos grouped by their media/photos/<Category> folder; unsorted ones go last under "More frames".
function usePhotoGroups() {
  return useMemo(() => {
    const groups = new Map<string, PhotoItem[]>();
    for (const p of portfolioPhotos) {
      const key = p.category ?? '';
      groups.set(key, [...(groups.get(key) ?? []), p]);
    }
    return [...groups.entries()]
      .sort(([a], [b]) => (a === '' ? 1 : b === '' ? -1 : 0))
      .map(([key, items]) => ({ key: key || 'more', title: key || (groups.size > 1 ? 'More frames' : 'Photographs'), items }));
  }, []);
}

function SectionTitle({ kicker, title, count }: { kicker: string; title: string; count?: number }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-60px' }}
      transition={{ duration: 0.9, ease: EASE }}
      className="flex items-end justify-between gap-4 border-t border-line pt-8"
    >
      <div>
        <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-ink-3">{kicker}</span>
        <h2 className="mt-2 font-display uppercase text-[clamp(34px,4vw,68px)] leading-[0.95] text-ink">{title}</h2>
      </div>
      {count !== undefined && <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-ink-3 tabular-nums">{count} frames</span>}
    </motion.div>
  );
}

// How many columns the grid has at the current window width. steps: [minWidth, columns], widest first, ending at 0.
function useColumns(steps: [number, number][]) {
  const pick = () => (steps.find(([w]) => window.innerWidth >= w) ?? steps[steps.length - 1])[1];
  const [n, setN] = useState(pick);
  useEffect(() => {
    const onResize = () => setN(pick());
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);
  return n;
}

const ROWS = 2; // rows shown per section before "Show all"

function ShowAll({ total, expanded, onToggle }: { total: number; expanded: boolean; onToggle: () => void }) {
  return (
    <div className="mt-10 flex justify-center">
      <button
        onClick={onToggle}
        aria-expanded={expanded}
        className="group h-11 px-6 rounded-full border border-line font-mono text-[11px] uppercase tracking-[0.14em] text-ink inline-flex items-center gap-3 cursor-pointer transition-colors duration-300 ease-out-soft hover:bg-ink hover:text-bg hover:border-ink"
      >
        {expanded ? 'Show less' : 'Show all'}
        {!expanded && <span className="tabular-nums text-ink-3 group-hover:text-bg/70 transition-colors duration-300">{total}</span>}
        <span aria-hidden className={`transition-transform duration-500 ease-out-soft ${expanded ? 'rotate-180' : ''}`}>↓</span>
      </button>
    </div>
  );
}

export default function WorkView() {
  const groups = usePhotoGroups();
  const videoCols = useColumns([[1024, 4], [768, 3], [640, 2], [0, 1]]); // matches the films grid classes
  const photoCols = useColumns([[1280, 4], [768, 3], [0, 2]]); // matches the photo grid classes
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const toggle = (key: string) => {
    const closing = expanded[key];
    setExpanded((e) => ({ ...e, [key]: !e[key] }));
    // after collapsing, bring the section's top back into view rather than leaving the reader far below it
    if (closing) document.getElementById(`work-${key}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };
  const [open, setOpen] = useState<{ group: number; index: number } | null>(null);
  const [hidden, setHidden] = useState<{ group: number; index: number } | null>(null);

  return (
    <div className="px-5 sm:px-[60px] pt-24 sm:pt-[120px] pb-40">
      <HeadlineReveal text="Work" />
      <div className="mt-7 h-px w-10 bg-line" />
      <p className="mt-6 max-w-[420px] text-[13px] leading-[1.6] text-ink-3">
        Films, reels and photographs, by category. Hover a film to play it, click a photo to look closer.
      </p>
      {groups.length > 0 && (
        <nav aria-label="Work sections" className="mt-6 flex flex-wrap gap-2">
          {[{ key: 'films', title: 'Films & reels' }, ...groups].map((g) => (
            <a
              key={g.key}
              href={`#work-${g.key}`}
              onClick={(e) => { e.preventDefault(); document.getElementById(`work-${g.key}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' }); }}
              className="h-10 px-4 inline-flex items-center rounded-full border border-line font-mono text-[11px] uppercase tracking-[0.14em] text-ink hover:border-ink-3 transition-colors duration-300"
            >
              {g.title}
            </a>
          ))}
        </nav>
      )}

      <section id="work-films" className="mt-16 scroll-mt-10">
        <SectionTitle kicker="Moving pictures" title="Films & reels" />
      <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-8 lg:gap-10">
        {(expanded.films ? portfolioVideos : portfolioVideos.slice(0, videoCols * ROWS)).map((v, i) => (
          <VideoCard key={v.id} video={v} index={i} />
        ))}
      </div>
      {portfolioVideos.length > videoCols * ROWS && (
        <ShowAll total={portfolioVideos.length} expanded={!!expanded.films} onToggle={() => toggle('films')} />
      )}
      </section>

      {groups.map((g, gi) => (
        <section key={g.key} id={`work-${g.key}`} className="mt-24 scroll-mt-10">
          <SectionTitle kicker="Photographs" title={g.title} count={g.items.length} />
          <div className="mt-10 grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-5 sm:gap-8">
            {(expanded[g.key] ? g.items : g.items.slice(0, photoCols * ROWS)).map((p, i) => (
              <motion.button
                key={p.id}
                data-scope={`work-${g.key}`}
                data-i={i}
                onClick={() => { setOpen({ group: gi, index: i }); setHidden({ group: gi, index: i }); }}
                aria-label={`Open ${g.title} photo ${i + 1} of ${g.items.length}`}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-40px' }}
                transition={{ duration: 0.9, ease: EASE, delay: (i % 4) * 0.06 }}
                className={`group block w-full bg-white p-[3%] shadow-[0_2px_6px_rgba(0,0,0,.1),0_20px_44px_-24px_rgba(0,0,0,.45)] cursor-zoom-in ${hidden?.group === gi && hidden.index === i ? 'invisible' : ''}`}
              >
                {/* even 4:5 tiles keep the rows tidy; the viewer and Gallery show the full frame */}
                <div className="overflow-hidden bg-well aspect-[4/5]">
                  <img
                    src={p.thumbUrl ?? p.imageUrl}
                    alt={p.category ? `${p.category} photograph` : 'Photograph'}
                    loading="lazy"
                    decoding="async"
                    draggable={false}
                    className="w-full h-full object-cover transition-transform duration-700 ease-out-soft group-hover:scale-[1.04]"
                  />
                </div>
              </motion.button>
            ))}
          </div>
          {g.items.length > photoCols * ROWS && (
            <ShowAll total={g.items.length} expanded={!!expanded[g.key]} onToggle={() => toggle(g.key)} />
          )}
        </section>
      ))}

      <AnimatePresence onExitComplete={() => setHidden(null)}>
        {open && groups[open.group]?.items[open.index] && (
          <Viewer
            key="viewer"
            items={groups[open.group].items}
            index={open.index}
            rot={0}
            stage={{ W: window.innerWidth, H: window.innerHeight }}
            scope={`work-${groups[open.group].key}`}
            onIndex={(i) => { setOpen({ group: open.group, index: i }); setHidden({ group: open.group, index: i }); }}
            onClose={() => setOpen(null)}
          />
        )}
      </AnimatePresence>

      <motion.div
        initial={{ opacity: 0, y: 30 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: '-60px' }}
        transition={{ duration: 1, ease: EASE }}
        className="mt-24 border-t border-line pt-10 flex flex-col md:flex-row md:items-end justify-between gap-6"
      >
        <div>
          <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-ink-3">Featured cinematography release</span>
          <h2 className="mt-3 font-display uppercase text-[clamp(40px,5vw,84px)] leading-[0.9] text-ink">Featured Short Film</h2>
          <p className="mt-4 max-w-[520px] text-[13px] leading-[1.6] text-ink-3">
            Watch the official cinematic short film presentation capturing human transience and structural geometries on YouTube.
          </p>
        </div>
        <a
          href="https://www.youtube.com/watch?v=NA-libeGYMo"
          target="_blank"
          rel="noopener noreferrer"
          className="self-start md:self-auto h-12 px-6 rounded-full bg-ink text-bg inline-flex items-center gap-3 font-mono text-[11px] uppercase tracking-[0.14em] transition-transform duration-500 ease-out-soft hover:scale-[1.04]"
        >
          Watch on YouTube <Play className="w-3.5 h-3.5 fill-current" />
        </a>
      </motion.div>
    </div>
  );
}
