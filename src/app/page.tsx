import { connection } from "next/server";
import { BuyForm } from "@/components/buy-form";
import { BuyLink } from "@/components/buy-link";
import { Footer, Pending } from "@/components/footer";
import { HeroLoop } from "@/components/hero-loop";
import { IntroVideo } from "@/components/intro-video";
import { TrackVisit } from "@/components/track-visit";
import { examples, upcoming } from "@/content/landing";
import { PRICE_LABEL, site } from "@/content/site";

const BUY = `Acceder por ${PRICE_LABEL} · para siempre`;

export default async function LandingPage() {
  // La CSP lleva un nonce distinto en cada petición, así que la página no puede ser estática
  await connection();

  return (
    <>
      <TrackVisit />
      <header className="nav">
        <div className="wrap nav-row">
          <a href="#inicio" className="brand">
            {site.name}
          </a>
          <nav aria-label="Principal" className="nav-links">
            <a href="#pruebas">Pruebas</a>
            <a href="#clases">Clases</a>
            <a href="#preguntas">Preguntas</a>
          </nav>
          <BuyLink className="small">Acceder</BuyLink>
        </div>
      </header>

      <main id="inicio">
        <section className="hero">
          <div className="wrap hero-text">
            <h1>
              Soy Mario. Te enseño a hacer vídeos animados con IA por unos <em>4&nbsp;$</em>
            </h1>
            <p className="lead">Clases grabadas por mí, con mis números reales.</p>
            <BuyLink>{BUY}</BuyLink>
          </div>
          <HeroLoop />
        </section>

        <section className="band cream">
          <div className="wrap split me">
            <div className="intro">
              {site.introVideo ? <IntroVideo {...site.introVideo} /> : <VideoPending />}
            </div>
            <div className="stack">
              <h2>Te lo cuento yo</h2>
              <p className="lead">
                Estudio 4º de Ingeniería del Software, he creado tres webs e importo de China. He pagado cursos que no me
                sirvieron de nada, así que aquí solo enseño lo que he probado yo.
              </p>
              <Instagram />
            </div>
          </div>
        </section>

        <section className="scene" id="pruebas">
          <Render name="monedas" alt="Una montaña de 40 monedas frente a un montoncito de 4, que señala el personaje" />
          <div className="wrap scene-text">
            <h2>
              Mi primer vídeo me costó 40&nbsp;$. Ahora, unos <em>4&nbsp;$</em>
            </h2>
            <div className="examples">
              {examples.map((example) => (
                <figure key={example.name}>
                  {example.video ? (
                    <video className="media" controls playsInline preload="none" poster={example.video.poster} src={example.video.src} />
                  ) : (
                    <div className="media slot">
                      <Pending>vídeo</Pending>
                    </div>
                  )}
                  <figcaption>
                    <strong>{example.cost}</strong>
                    {example.name}
                  </figcaption>
                </figure>
              ))}
            </div>
            <p className="fine">
              Es lo que pagué yo a fal.ai, la herramienta que genera los clips, en diciembre de 2026. Ese gasto y Claude
              van aparte del precio de las clases.
            </p>
            {site.metricsImage && (
              // eslint-disable-next-line @next/next/no-img-element
              <img className="metrics" src={site.metricsImage.src} alt={site.metricsImage.alt} loading="lazy" />
            )}
          </div>
        </section>

        <section className="scene" id="clases">
          <div className="wrap scene-text">
            <h2>Hoy, vídeos animados. Lo próximo, sin pagar más</h2>
          </div>
          <Render name="futuro" alt="Tres pedestales iluminados con una web, unas gráficas y unas cajas de envío" />
          <ul className="wrap upcoming" aria-label="Próximas secciones">
            {upcoming.map((name) => (
              <li key={name}>{name}</li>
            ))}
          </ul>
        </section>

        <section className="scene buy" id="precio">
          <Render name="precio" alt="El personaje saluda sentado encima de un 20 € gigante" />
          <div className="wrap">
            <div className="price-card">
              <h2>{PRICE_LABEL}, una sola vez</h2>
              <p>IVA incluido, con factura. Cuando haya más clases, el precio subirá para quien llegue después.</p>
              <BuyForm>{BUY}</BuyForm>
            </div>
          </div>
        </section>

        <section className="band cream" id="preguntas">
          <div className="wrap narrow">
            <h2 className="center">Preguntas</h2>
            <div className="faq">
              <Question title="¿Qué necesito para hacer los vídeos?">
                Un ordenador, Claude de pago con navegador (app de escritorio o extensión de Chrome) y saldo en fal.ai.
                Con 10&nbsp;$ tienes para dos vídeos y algún fallo.
              </Question>
              <Question title="¿Necesito saber programar o editar?">
                No. Claude escribe el guion, genera los clips y puede montarlos.
              </Question>
              <Question title="¿En cuántos dispositivos puedo verlo?">
                {site.deviceLimit ? `En ${site.deviceLimit}.` : <Pending>número de dispositivos</Pending>} La cuenta es
                personal y no se puede compartir.
              </Question>
              <Question title="¿Puedo pedir un reembolso?">
                {site.refundPolicy ?? <Pending>política de reembolso</Pending>} Al pedir
                acceso inmediato pierdes el derecho de desistimiento de 14 días. Te lo preguntamos antes de pagar.
              </Question>
              <Question title="¿Y si me equivoco de correo al pagar?">
                Escríbeme a {site.contactEmail ?? <Pending>correo de contacto</Pending>} con el recibo de Stripe y lo
                cambio por el correcto.
              </Question>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}

function Question({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <details>
      <summary>{title}</summary>
      <p>{children}</p>
    </details>
  );
}

function Render({ name, alt }: { name: string; alt: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img className={`render ${name}`} src={`/3d/${name}.webp`} alt={alt} loading="lazy" />
  );
}

function VideoPending() {
  return (
    <div className="media slot">
      <svg viewBox="0 0 72 72" width="72" height="72" aria-hidden="true">
        <circle cx="36" cy="36" r="36" fill="#f6eddd" />
        <path d="M29 22 52 36 29 50Z" fill="#d9300f" />
      </svg>
      <Pending>vídeo de presentación</Pending>
    </div>
  );
}

function Instagram() {
  if (!site.instagramUser) return <Pending>usuario de Instagram</Pending>;
  return (
    <a href={`https://www.instagram.com/${site.instagramUser}/`} rel="noopener">
      @{site.instagramUser} en Instagram
    </a>
  );
}
