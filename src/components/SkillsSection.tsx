import React from 'react';

interface SkillItem {
  name: string;
  category: string;
  logoUrl: string;
  borderColor: string;
}

export default function SkillsSection() {
  const photoSkills: SkillItem[] = [
    {
      name: "Adobe Lightroom",
      category: "RAW Development & Precision Color Grading",
      logoUrl: "/logo/adobe-lightroom-seeklogo.svg",
      borderColor: "border-sky-900/30 hover:border-sky-500/50"
    },
    {
      name: "Premiere Pro",
      category: "High-End Video Editing & Storytelling",
      logoUrl: "/logo/adobe-premiere-seeklogo.svg",
      borderColor: "border-purple-900/30 hover:border-purple-500/50"
    },
    {
      name: "DaVinci Resolve",
      category: "Cinematic Color Science & Color Correction",
      logoUrl: "/logo/davinci-resolve-seeklogo.png",
      borderColor: "border-amber-900/30 hover:border-amber-500/50"
    },
    {
      name: "Canva",
      category: "Social Media Graphics & Visual Design",
      logoUrl: "/logo/canva.webp",
      borderColor: "border-cyan-900/30 hover:border-cyan-500/50"
    }
  ];

  return (
    <section id="photo-skills" className="py-8 scroll-mt-24">
      <div className="space-y-6">
        <div>
          <span className="font-mono text-[9px] text-ink-3 uppercase tracking-[0.25em] block mb-1">
            CREATIVE TOOLKIT & INFRASTRUCTURE
          </span>
          <h2 className="font-display text-[clamp(40px,5vw,84px)] leading-[0.9] text-ink uppercase">
            Skills & Software
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {photoSkills.map((skill, index) => (
            <div
              key={index}
              className={`flex items-center gap-4 p-4 rounded-xl bg-card border border-line transition-all duration-300 hover:scale-[1.01] hover:bg-well shadow-lg ${skill.borderColor}`}
            >
              {/* Left Side: Logo Container */}
              <div className="w-16 h-16 rounded-lg flex items-center justify-center shrink-0 bg-well p-1 shadow-inner">
                <img 
                  src={skill.logoUrl} 
                  alt={skill.name} 
                  className="w-full h-full object-contain"
                />
              </div>

              {/* Right Side: Skill Info */}
              <div className="space-y-0.5 overflow-hidden">
                <h4 className="text-[13px] font-bold text-ink tracking-wide uppercase truncate">
                  {skill.name}
                </h4>
                <p className="text-[10px] text-ink-2 leading-tight">
                  {skill.category}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
