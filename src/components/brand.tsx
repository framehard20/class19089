import { site } from "@/content/site";

const LETRAS =
  "M126 14L158 49L190 14M158 49V86M215 14V86M243 14V86H278M296 14H350M323 14V86M414 14H375V86H414M375 50H408M501 27A37 37 0 1 0 501 73";

/**
 * Logo: la cabeza de Yiltec y el nombre. Las letras toman el color del texto y el alto se pone con CSS.
 * Sobre fondos claros, `light` pinta la capucha de naranja para que no se pierda.
 */
export function Brand({ light = false, className = "" }: { light?: boolean; className?: string }) {
  return (
    <svg className={`logo ${className}`} viewBox="0 0 508 100" role="img" aria-label={site.name}>
      <g transform="rotate(-8 50 50)">
        <rect x="2" y="4" width="96" height="90" rx="44" fill={light ? "#ff7a45" : "#f6eddd"} />
        <rect x="11.5" y="18" width="77" height="60" rx="30" fill="#140201" />
        <g className="eyes" fill="#f6eddd">
          <ellipse cx="35" cy="44" rx="6.6" ry="10.5" />
          <ellipse cx="65" cy="44" rx="6.6" ry="10.5" />
        </g>
        <path d="M41 60.5Q51 69 62 59.5" fill="none" stroke="#f6eddd" strokeWidth="6" strokeLinecap="round" />
      </g>
      <path
        d={LETRAS}
        fill="none"
        stroke="currentColor"
        strokeWidth="13"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
