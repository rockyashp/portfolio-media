import { motion } from 'motion/react';

// Big condensed title that slides up out of a mask, letter by letter.
export function HeadlineReveal({ text, size = "clamp(64px,9.6vw,190px)", className = "" }: { text: string; size?: string; className?: string }) {
  return (
    <h1
      aria-label={text}
      // the mask gets headroom above the caps (Anton overshoots a tight line-height); the negative margin keeps layout unchanged
      style={{ fontSize: size, paddingTop: '0.16em', marginTop: '-0.16em' }}
      className={`font-display uppercase leading-[0.86] tracking-[-0.01em] text-ink overflow-hidden pb-[0.04em] ${className}`}
    >
      {[...text].map((ch, i) => (
        <motion.span
          key={i}
          aria-hidden
          className="inline-block"
          initial={{ y: '105%' }}
          animate={{ y: '0%' }}
          transition={{ duration: 0.9, ease: [0.22, 0.8, 0.25, 1], delay: 0.08 + i * 0.035 }}
        >
          {ch === ' ' ? ' ' : ch}
        </motion.span>
      ))}
    </h1>
  );
}
