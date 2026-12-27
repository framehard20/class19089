import { retention } from "@/content/landing";

/** Mismas proporciones que la gráfica de Instagram: más alta, la misma curva parecería caer mucho más. */
const LEFT = 42;
const TOP = 26;
const WIDTH = 292;
const HEIGHT = 83;
const x = (second: number) => LEFT + (second / retention.seconds) * WIDTH;
const y = (percent: number) => TOP + (1 - percent / 100) * HEIGHT;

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
        viewBox={`0 0 ${LEFT + WIDTH + 6} ${TOP + HEIGHT + 24}`}
        role="img"
        aria-label={`De cada 100 personas que empiezan el vídeo, ${mark.percent} siguen en el segundo ${mark.second} y ${Math.round(points[points.length - 1][1])} llegan al final`}
      >
        {[0, 50, 100].map((p) => (
          <g key={p}>
            <path className="retention-grid" d={`M${LEFT} ${y(p)}h${WIDTH}`} />
            <text className="retention-axis" x={LEFT - 8} y={y(p) + 4} textAnchor="end">
              {p} %
            </text>
          </g>
        ))}
        <path className="retention-fill" d={`${line}L${x(seconds)} ${y(0)}L${x(0)} ${y(0)}Z`} />
        <path className="retention-line" d={line} />
        <circle cx={x(mark.second)} cy={y(mark.percent)} r="5" />
        <text className="retention-mark" x={x(mark.second) + 8} y={y(mark.percent) - 12} textAnchor="end">
          {mark.percent} %
        </text>
        <text x={LEFT} y={TOP + HEIGHT + 18}>
          Empieza
        </text>
        <text x={LEFT + WIDTH} y={TOP + HEIGHT + 18} textAnchor="end">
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
