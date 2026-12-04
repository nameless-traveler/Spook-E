import type { GhostMood } from './ghost';

/**
 * The spirit sitting across the table. Decorative only (aria-hidden): the status text is the
 * accessible source of the same information. Original inline SVG.
 */
export function GhostOpponent({ mood }: { mood: GhostMood }) {
  return (
    <div className={`ghost-opponent mood-${mood}`} aria-hidden="true" data-mood={mood}>
      <svg viewBox="0 0 240 150" width="100%" height="100%" focusable="false">
        <defs>
          <radialGradient id="g-body" cx="0.5" cy="0.28" r="0.75">
            <stop offset="0" stopColor="#f4f1e6" stopOpacity="0.9" />
            <stop offset="0.45" stopColor="#c9d8d2" stopOpacity="0.55" />
            <stop offset="1" stopColor="#8fffd0" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="g-hood" cx="0.5" cy="0.4" r="0.6">
            <stop offset="0" stopColor="#050406" />
            <stop offset="0.75" stopColor="#120f14" />
            <stop offset="1" stopColor="#2a2a2e" stopOpacity="0.6" />
          </radialGradient>
          <filter id="g-soft" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="2.2" />
          </filter>
        </defs>
        <g className="ghost-sway">
          {/* shroud */}
          <path
            className="ghost-shroud"
            d="M120 8 C 160 8, 178 40, 180 70 C 182 96, 206 110, 232 150 L 8 150 C 34 110, 58 96, 60 70 C 62 40, 80 8, 120 8 Z"
            fill="url(#g-body)"
            filter="url(#g-soft)"
          />
          {/* the dark of the hood */}
          <ellipse cx="120" cy="58" rx="34" ry="40" fill="url(#g-hood)" />
          {/* eyes: one set per mood family */}
          <g className="ghost-eyes eyes-open">
            <ellipse cx="106" cy="56" rx="6" ry="4.2" />
            <ellipse cx="134" cy="56" rx="6" ry="4.2" />
          </g>
          <g className="ghost-eyes eyes-pleased">
            <path d="M99 58 Q106 50 113 58" />
            <path d="M127 58 Q134 50 141 58" />
          </g>
          <path className="ghost-grin" d="M104 76 Q120 88 136 76 Q120 82 104 76 Z" />
          {/* bony hands resting on the edge of the table */}
          <g className="ghost-hands">
            <path d="M58 138 C 60 128, 72 124, 82 128 L 90 138 Z" />
            <path d="M182 138 C 180 128, 168 124, 158 128 L 150 138 Z" />
          </g>
        </g>
      </svg>
    </div>
  );
}
