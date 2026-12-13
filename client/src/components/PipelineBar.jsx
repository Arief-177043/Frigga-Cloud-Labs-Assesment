import { STATUSES } from './constants.js';

// The pipeline: a proportional bar plus one button per stage.
// Clicking a stage filters the list below; clicking it again clears the filter.
export default function PipelineBar({ stats, active, onSelect }) {
  const total = stats?.total || 0;

  return (
    <section aria-label="Pipeline overview" className="pipeline">
      <div className="pipeline-bar" role="img" aria-label={`${total} applications across four stages`}>
        {total === 0 ? (
          <span className="pipeline-seg empty" style={{ flexGrow: 1 }} />
        ) : (
          STATUSES.filter((s) => stats[s] > 0).map((s) => (
            <span key={s} className={`pipeline-seg s-${s}`} style={{ flexGrow: stats[s] }} />
          ))
        )}
      </div>
      <div className="pipeline-stages">
        {STATUSES.map((s) => (
          <button
            key={s}
            type="button"
            className={`stage s-${s} ${active === s ? 'active' : ''}`}
            aria-pressed={active === s}
            onClick={() => onSelect(active === s ? '' : s)}
          >
            <span className="stage-count">{stats ? stats[s] : '–'}</span>
            <span className="stage-name">{s}</span>
          </button>
        ))}
      </div>
    </section>
  );
}
