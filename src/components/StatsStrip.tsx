import { IMPACT_STATS } from '../data/content';

export default function StatsStrip() {
  return (
    <section className="stats-strip" id="stories">
      {IMPACT_STATS.map((stat) => (
        <div key={stat.value}>
          <strong>{stat.value}</strong>
          <span>{stat.label}</span>
        </div>
      ))}
      <div className="stats-aside">
        Your everyday
        <br />
        can be extraordinary <span>↗</span>
      </div>
    </section>
  );
}
