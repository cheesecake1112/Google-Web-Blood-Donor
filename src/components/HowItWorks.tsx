import type { MouseEvent } from 'react';
import { HOW_STEPS } from '../data/content';

interface HowItWorksProps {
  onOpenForm: (event?: MouseEvent<HTMLAnchorElement>) => void;
}

export default function HowItWorks({ onOpenForm }: HowItWorksProps) {
  return (
    <section className="how-section" id="how">
      <div className="section-heading">
        <div>
          <div className="eyebrow">No cape required</div>
          <h2>
            Good can be
            <br />
            <em>this simple.</em>
          </h2>
        </div>
        <p>
          We make it easier to connect willing donors with people and local organizations who need
          them. Every step is built around care, clarity, and your comfort.
        </p>
      </div>
      <div className="steps">
        {HOW_STEPS.map((step) => (
          <article
            key={step.number}
            className={`step-card${step.highlight ? ' step-highlight' : ''}`}
          >
            <div className="step-top">
              <span>{step.number}</span>
              <span className="step-icon">{step.icon}</span>
            </div>
            <h3>
              {step.titleLine1}
              <br />
              {step.titleLine2}
            </h3>
            <p>{step.description}</p>
            <a href={step.href} onClick={step.opensForm ? onOpenForm : undefined}>
              {step.actionLabel} <span>↗</span>
            </a>
          </article>
        ))}
      </div>
    </section>
  );
}
