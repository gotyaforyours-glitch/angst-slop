import type { CSSProperties } from "react";
import Image from "next/image";

type CoverProps = {
  title: string;
  /** Stable seed (story slug) used to keep gradient ids unique per cover. */
  seed: string;
  coverUrl?: string;
  showTitle?: boolean;
  style?: CSSProperties;
};

/**
 * Story cover. Renders uploaded art when present, otherwise a folded-page
 * placeholder drawn entirely in SVG/CSS (a sheet with a dog-eared corner and a
 * faint margin rule). No raster assets required.
 */
export function CoverPlaceholder({
  title,
  seed,
  coverUrl,
  showTitle = false,
  style,
}: CoverProps) {
  if (coverUrl) {
    return (
      <div className="cover-frame" style={style}>
        <Image
          className="cover-art"
          src={coverUrl}
          alt={`Cover art for ${title}`}
          fill
          sizes="(max-width: 720px) 188px, 250px"
          unoptimized
        />
      </div>
    );
  }

  const id = seed.replace(/[^a-z0-9]/gi, "");
  const pageGrad = `pg-${id}`;
  const foldGrad = `fg-${id}`;
  const clip = `clip-${id}`;

  return (
    <div className="cover-frame" style={style}>
      <div className="cover-placeholder">
        <svg viewBox="0 0 120 160" role="presentation">
          <defs>
            <linearGradient id={pageGrad} x1="0" y1="0" x2="0.5" y2="1">
              <stop offset="0%" stopColor="#33213e" />
              <stop offset="55%" stopColor="#21172d" />
              <stop offset="100%" stopColor="#0f0c16" />
            </linearGradient>
            <linearGradient id={foldGrad} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#4a304d" />
              <stop offset="100%" stopColor="#08070c" />
            </linearGradient>
            <clipPath id={clip}>
              <path d="M0 0 H98 L120 22 V160 H0 Z" />
            </clipPath>
          </defs>

          {/* page body */}
          <path
            d="M0 0 H98 L120 22 V160 H0 Z"
            fill={`url(#${pageGrad})`}
            stroke="rgba(70,64,83,0.9)"
            strokeWidth="1"
          />

          {/* soft violet glow + margin rule, clipped to the page silhouette */}
          <g clipPath={`url(#${clip})`}>
            <ellipse
              cx="30"
              cy="26"
              rx="78"
              ry="58"
              fill="rgba(184,109,134,0.16)"
            />
            <line
              x1="24"
              y1="12"
              x2="24"
              y2="150"
              stroke="rgba(216,199,170,0.18)"
              strokeWidth="1"
            />
          </g>

          {/* folded corner */}
          <path d="M98 0 L120 22 L98 22 Z" fill={`url(#${foldGrad})`} />
          <path
            d="M98 0 L98 22"
            stroke="rgba(216,199,170,0.16)"
            strokeWidth="1"
          />
        </svg>
      </div>
      {showTitle ? <span className="cover-title">{title}</span> : null}
    </div>
  );
}

export default CoverPlaceholder;
