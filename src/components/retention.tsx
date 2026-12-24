import { retention } from "@/content/landing";

const W = 340;
const H = 150;
const x = (second: number) => 6 + (second / retention.seconds) * (W - 12);
const y = (percent: number) => 10 + (1 - percent / 100) * (H - 20);

/** Curva de retención leída de la captura de Instagram, segundo a segundo. El eje va de 0 a 100 % sin recortar. */
export function Retention() {
  const { points, mark, seconds } = retention;
  const line = points.map(([s, p], i) => `${i ? "L" : "M"}${x(s).toFixed(1)} ${y(p).toFixed(1)}`).join("");
  return (
    <figure className="retention">
      <div className="retention-head">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/granizado.webp" alt="Fotograma del vídeo del granizado azul" width="220" height="334" loading="lazy" />
        <div>
          <h3>
            La mitad seguía mirando en el segundo {mark.second} de {seconds}
          </h3>
          <p>Es otro vídeo mío, el del granizado. No es ninguno de los tres de arriba.</p>
        </div>
      </div>
      <svg
        viewBox={`0 0 ${W} ${H + 22}`}
        role="img"
        aria-label={`De cada 100 personas que empiezan el vídeo, ${mark.percent} siguen en el segundo ${mark.second} y ${points[points.length - 1][1]} llegan al final`}
      >
        {[0, 50, 100].map((p) => (
          <path key={p} className="retention-grid" d={`M6 ${y(p)}H${W - 6}`} />
        ))}
        <path className="retention-fill" d={`${line}L${x(seconds)} ${y(0)}L${x(0)} ${y(0)}Z`} />
        <path className="retention-line" d={line} />
        <circle cx={x(mark.second)} cy={y(mark.percent)} r="5.5" />
        <text className="retention-mark" x={x(mark.second) + 8} y={y(mark.percent) - 14} textAnchor="end">
          {mark.percent} %
        </text>
        <text x="6" y={H + 15}>
          Empieza
        </text>
        <text x={W - 6} y={H + 15} textAnchor="end">
          Segundo {seconds}
        </text>
      </svg>
      <figcaption>
        Porcentaje de gente que sigue viendo, según Instagram, el 23 de diciembre de 2026. Es un solo vídeo, no una media
        ni una promesa.
      </figcaption>
    </figure>
  );
}
