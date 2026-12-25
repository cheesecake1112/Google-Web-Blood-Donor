import type { MouseEvent } from 'react';

interface ClosingCtaProps {
  onOpenForm: (event?: MouseEvent<HTMLButtonElement>) => void;
}

export default function ClosingCta({ onOpenForm }: ClosingCtaProps) {
  return (
    <section className="closing">
      <div className="closing-mark">✳</div>
      <h2>
        Ready to be someone&apos;s
        <br />
        <em>favorite plot twist?</em>
      </h2>
      <button type="button" className="button button-light" onClick={onOpenForm}>
        Count me in <span>↗</span>
      </button>
      <p>It takes a few minutes. It could mean everything.</p>
    </section>
  );
}
