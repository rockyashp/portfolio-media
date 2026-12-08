import { motion } from 'motion/react';
import { ReactNode } from 'react';
import { HeadlineReveal } from './HeadlineReveal';
import SkillsSection from './SkillsSection';
import ExperienceSection from './ExperienceSection';

const EASE = [0.22, 0.8, 0.25, 1] as const;

// Fades a block up the first time it scrolls into view.
export function Reveal({ children, delay = 0 }: { children: ReactNode; delay?: number }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 36 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-80px' }}
      transition={{ duration: 1, ease: EASE, delay }}
    >
      {children}
    </motion.div>
  );
}

export default function AboutView() {
  return (
    <div className="px-5 sm:px-[60px] pt-24 sm:pt-[120px] pb-40 max-w-[1400px]">
      <div className="grid grid-cols-1 md:grid-cols-12 gap-10 md:gap-16 items-end">
        <div className="md:col-span-7">
          <HeadlineReveal text="About" />
          <div className="mt-7 h-px w-10 bg-line" />
          <Reveal delay={0.3}>
            <h2 className="mt-6 text-[clamp(22px,2.2vw,32px)] leading-tight text-ink">Hello, I am Yash.</h2>
            <p className="mt-4 max-w-[560px] text-[15px] leading-[1.7] text-ink-2 font-light">
              I am Yash, a fine-art photographer exploring the interplay of severe shadows, brutalist geometries, and spontaneous human interactions.
              Embracing the constraints of manual rangefinder optics, my work serves as an archival check on urban transience.
            </p>
          </Reveal>
        </div>
        <motion.div
          className="md:col-span-5 justify-self-start md:justify-self-end w-full max-w-[340px]"
          initial={{ opacity: 0, y: 60, rotate: 4 }}
          animate={{ opacity: 1, y: 0, rotate: -2 }}
          transition={{ duration: 1.2, ease: EASE, delay: 0.25 }}
        >
          <div className="bg-white p-[4%] pb-[14%] shadow-[0_2px_6px_rgba(0,0,0,.1),0_40px_80px_-30px_rgba(0,0,0,.5)]">
            <img
              src="/images/yash_portrait_1783008963693.jpg"
              alt="Yash Patil portrait"
              decoding="async"
              className="w-full aspect-[3/4] object-cover grayscale contrast-110"
            />
            <p className="mt-3 font-mono text-[11px] uppercase tracking-[0.14em] text-neutral-500">Yash Patil</p>
          </div>
        </motion.div>
      </div>

      <div className="mt-28 space-y-24">
        <Reveal><SkillsSection /></Reveal>
        <Reveal><ExperienceSection /></Reveal>
      </div>
    </div>
  );
}
