import { useState } from 'react';

interface BloodGroupInfo {
  label: string;
  canDonateTo: string;
  note: string;
}

const BLOOD_GROUPS: readonly BloodGroupInfo[] = [
  { label: 'A+', canDonateTo: 'A+, AB+', note: 'Most common A blood group.' },
  { label: 'A−', canDonateTo: 'A+, A−, AB+, AB−', note: 'In steady demand for platelets.' },
  { label: 'B+', canDonateTo: 'B+, AB+', note: 'Vital support for B and AB patients.' },
  { label: 'B−', canDonateTo: 'B+, B−, AB+, AB−', note: 'Rare and deeply needed.' },
  { label: 'AB+', canDonateTo: 'AB+', note: 'Universal plasma donor.' },
  { label: 'AB−', canDonateTo: 'AB+, AB−', note: 'Rarest ABO/Rh blood group.' },
  { label: 'O+', canDonateTo: 'O+, A+, B+, AB+', note: 'Needed most frequently in hospitals.' },
  { label: 'O−', canDonateTo: 'All blood types', note: 'Universal red cell donor.' },
];

export default function Hero() {
  const [selected, setSelected] = useState<string>('O+');
  const activeGroup = BLOOD_GROUPS.find((group) => group.label === selected) ?? BLOOD_GROUPS[6];

  return (
    <section className="hero">
      <div className="hero-copy">
        <div className="eyebrow">
          <span className="pulse" /> A little kindness goes a long way
        </div>
        <h1>
          Your blood is
          <br />
          <em>someone else’s</em>
          <br />
          second chance.
        </h1>
        <p className="hero-lede">
          One donation can give someone more birthdays, more hugs, more ordinary Tuesdays. Be the
          reason they get them.
        </p>
        <div className="trust-line">
          <div className="avatar-stack">
            <span>R</span>
            <span>M</span>
            <span>A</span>
            <span>+</span>
          </div>
          <span>
            <strong>2,400+</strong> kind humans have joined
          </span>
        </div>
      </div>

      <div className="hero-art hero-art-grid" aria-label="Interactive blood type compatibility grid">
        <div className="sun-disc" />

        <div className="blood-matrix-card">
          <div className="blood-matrix-head">
            <span>Blood groups</span>
            <small>Select a type</small>
          </div>

          <div className="blood-matrix" role="group" aria-label="Blood types">
            {BLOOD_GROUPS.map((group) => {
              const isActive = group.label === selected;
              return (
                <button
                  key={group.label}
                  type="button"
                  className={`blood-tile${isActive ? ' active' : ''}`}
                  aria-pressed={isActive}
                  onClick={() => setSelected(group.label)}
                >
                  {group.label}
                </button>
              );
            })}
          </div>

          <div className="blood-matrix-footer" aria-live="polite">
            <span className="blood-meta-label">{activeGroup.label} can donate to</span>
            <strong>{activeGroup.canDonateTo}</strong>
            <small>{activeGroup.note}</small>
          </div>
        </div>
      </div>

      <div className="hero-bottom">
        <span>01 / 03</span>
        <span className="scroll-line" />
        <span>Scroll to meet your people</span>
      </div>
    </section>
  );
}
