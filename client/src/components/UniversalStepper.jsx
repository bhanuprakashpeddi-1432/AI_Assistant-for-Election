import React, { useEffect, useState } from 'react';
import { Check, Calendar, FileText, Megaphone, Vote, BarChart3 } from 'lucide-react';

const STAGES = [
  { id: 'registration', label: 'Registration', icon: Calendar },
  { id: 'nomination',   label: 'Nomination',   icon: FileText },
  { id: 'campaigning',  label: 'Campaigning',  icon: Megaphone },
  { id: 'polling',      label: 'Polling',       icon: Vote },
  { id: 'counting',     label: 'Counting',      icon: BarChart3 },
];

const UniversalStepper = ({ currentStage }) => {
  const currentIdx = STAGES.findIndex(s => s.id === currentStage);
  const [animatedIdx, setAnimatedIdx] = useState(-1);

  // Stagger animation on mount
  useEffect(() => {
    const timers = STAGES.map((_, i) =>
      setTimeout(() => setAnimatedIdx(i), 150 + i * 120)
    );
    return () => timers.forEach(clearTimeout);
  }, []);

  return (
    <section
      aria-label="Election Timeline"
      style={{
        background: 'linear-gradient(180deg, var(--color-parchment) 0%, #f7f3eb 100%)',
        padding: '32px 20px 28px',
        position: 'relative',
        overflow: 'hidden',
      }}
    >
      {/* Decorative background pattern */}
      <div
        aria-hidden="true"
        style={{
          position: 'absolute', inset: 0, opacity: 0.03,
          backgroundImage: 'radial-gradient(circle at 2px 2px, var(--color-navy) 1px, transparent 0)',
          backgroundSize: '24px 24px',
        }}
      />

      <p
        style={{
          fontFamily: 'var(--font-serif)', fontSize: 14, fontWeight: 700,
          letterSpacing: '0.08em', textTransform: 'uppercase',
          color: 'var(--color-navy)', textAlign: 'center',
          marginBottom: 28, position: 'relative',
        }}
      >
        ━━  Election Timeline  ━━
      </p>

      <div className="mx-auto" style={{ maxWidth: 780, position: 'relative' }}>
        {/* Track line (background) */}
        <div
          aria-hidden="true"
          style={{
            position: 'absolute', top: 28, left: '10%', right: '10%',
            height: 3, borderRadius: 2,
            background: '#ddd6c8',
          }}
        />
        {/* Track line (progress fill) */}
        <div
          aria-hidden="true"
          style={{
            position: 'absolute', top: 28, left: '10%',
            width: currentIdx >= 0 ? `${(currentIdx / (STAGES.length - 1)) * 80}%` : '0%',
            height: 3, borderRadius: 2,
            background: 'linear-gradient(90deg, var(--color-navy), var(--color-gold))',
            transition: 'width 1s cubic-bezier(0.4,0,0.2,1)',
          }}
        />

        <div role="list" style={{ display: 'flex', justifyContent: 'space-between', position: 'relative' }}>
          {STAGES.map((stage, idx) => {
            const isDone   = idx < currentIdx;
            const isActive = idx === currentIdx;
            const isVisible = idx <= animatedIdx;
            const Icon = stage.icon;

            return (
              <div
                key={stage.id}
                role="listitem"
                aria-current={isActive ? 'step' : undefined}
                style={{
                  display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10,
                  flex: 1, cursor: 'default', position: 'relative', zIndex: 2,
                  opacity: isVisible ? 1 : 0,
                  transform: isVisible ? 'translateY(0)' : 'translateY(12px)',
                  transition: 'opacity 0.4s ease, transform 0.4s ease',
                }}
              >
                {/* Dot/icon */}
                <div
                  style={{
                    width: 56, height: 56, borderRadius: '50%',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    border: `2.5px solid ${isDone ? 'var(--color-navy)' : isActive ? 'var(--color-gold)' : '#ccc5b5'}`,
                    background: isDone ? 'var(--color-navy)' : isActive ? 'var(--color-gold)' : '#fff',
                    color: isDone || isActive ? '#fff' : 'var(--color-subtle)',
                    boxShadow: isActive
                      ? '0 0 0 6px rgba(184,148,63,0.18), 0 4px 16px rgba(184,148,63,0.30)'
                      : isDone ? '0 2px 8px rgba(26,43,60,0.15)' : 'none',
                    transition: 'all 0.4s ease',
                  }}
                  onMouseEnter={e => {
                    if (!isDone && !isActive) {
                      e.currentTarget.style.transform = 'scale(1.12)';
                      e.currentTarget.style.boxShadow = '0 0 0 4px rgba(184,148,63,0.15)';
                    }
                  }}
                  onMouseLeave={e => {
                    if (!isDone && !isActive) {
                      e.currentTarget.style.transform = 'scale(1)';
                      e.currentTarget.style.boxShadow = 'none';
                    }
                  }}
                >
                  {isDone ? <Check strokeWidth={2.5} size={22} /> : <Icon size={20} />}
                </div>

                {/* Label */}
                <span
                  style={{
                    fontFamily: 'var(--font-sans)',
                    fontSize: 11, fontWeight: isActive ? 700 : 600,
                    letterSpacing: '0.05em', textTransform: 'uppercase',
                    color: isActive ? 'var(--color-gold)' : isDone ? 'var(--color-navy)' : 'var(--color-subtle)',
                    textAlign: 'center', whiteSpace: 'nowrap',
                    transition: 'color 0.3s',
                  }}
                >
                  {stage.label}
                </span>

                {/* Active pulse ring */}
                {isActive && (
                  <div
                    aria-hidden="true"
                    style={{
                      position: 'absolute', top: 0,
                      width: 56, height: 56, borderRadius: '50%',
                      border: '2px solid var(--color-gold)',
                      animation: 'pulseRing 2s ease-in-out infinite',
                    }}
                  />
                )}
              </div>
            );
          })}
        </div>
      </div>

      <style>{`
        @keyframes pulseRing {
          0% { transform: scale(1); opacity: 0.6; }
          50% { transform: scale(1.35); opacity: 0; }
          100% { transform: scale(1); opacity: 0; }
        }
      `}</style>
    </section>
  );
};

export default UniversalStepper;
