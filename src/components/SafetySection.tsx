import type { MouseEvent } from 'react';

interface SafetySectionProps {
  onOpenForm: (event?: MouseEvent<HTMLAnchorElement>) => void;
}

export default function SafetySection({ onOpenForm }: SafetySectionProps) {
  return (
    <section className="safety-section" id="safety">
      <div className="safety-badge">✚</div>
      <div>
        <div className="eyebrow">Your wellbeing comes first</div>
        <h2>
          Kindness should
          <br />
          feel <em>safe, too.</em>
        </h2>
      </div>
      <div className="safety-copy">
        <p>
          This profile helps with preliminary matching. It does not decide whether you can donate.
          A qualified blood center will ask its own questions and make the final decision on the
          day.
        </p>
        <a href="#" onClick={onOpenForm}>
          Complete a donor profile <span>↗</span>
        </a>
      </div>
    </section>
  );
}
