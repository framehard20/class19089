import { connection } from "next/server";
import { BuyForm } from "@/components/buy-form";
import { BuyLink } from "@/components/buy-link";
import { Footer, Pending } from "@/components/footer";
import { AnalyticsArt, SkitArt, SocialArt, WebArt } from "@/components/illustrations";
import { IntroVideo } from "@/components/intro-video";
import { TrackVisit } from "@/components/track-visit";
import { costs, examples, sections, steps } from "@/content/landing";
import { PRICE_LABEL, site } from "@/content/site";

const BUY = `Acceder por ${PRICE_LABEL} · para siempre`;
const art = [SkitArt, WebArt, AnalyticsArt, SocialArt];
const maxCost = Math.max(...costs.map((cost) => cost.usd));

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
            <a href="#clases">Clases</a>
            <a href="#pruebas">Pruebas</a>
            <a href="#preguntas">Preguntas</a>
          </nav>
          <BuyLink className="small">Acceder</BuyLink>
        </div>
      </header>

      <main id="inicio">
        <section className="hero">
          <div className="wrap center">
            <h1>{site.title}</h1>
            <p className="lead">
              Clases grabadas por mí, con mis números reales. Pagas una vez y tienes todo lo que vaya grabando.
            </p>
          </div>
          <div className="stage">
            <div className="stage-side">
              <WebArt />
            </div>
            <div className="stage-video">
              {site.introVideo ? <IntroVideo {...site.introVideo} /> : <VideoPending />}
            </div>
            <div className="stage-side">
              <AnalyticsArt />
            </div>
          </div>
          <div className="wrap center">
            <BuyLink>{BUY}</BuyLink>
            <dl className="proof">
              <div>
                <dt>seguidores en Instagram</dt>
                <dd>Casi 10.000</dd>
              </div>
              <div>
                <dt>de visualizaciones en total</dt>
                <dd>Millones</dd>
              </div>
            </dl>
            <Instagram />
          </div>
        </section>

        <section className="band grey" id="clases">
          <div className="wrap">
            <div className="center">
              <h2>Qué vas a aprender</h2>
              <p className="lead">Hoy entras a la primera sección. Las demás llegan sin pagar otra vez.</p>
            </div>
            <div className="lessons" role="group" aria-label="Secciones" tabIndex={0}>
              {sections.map((section, i) => {
                const Art = art[i];
                return (
                  <article key={section.title} className="lesson">
                    <div className="lesson-art">
                      <Art />
                    </div>
                    <div className="lesson-text">
                      <span className={section.available ? "tag on" : "tag"}>
                        {section.available ? "Disponible" : "Próximamente"}
                      </span>
                      <h3>{section.title}</h3>
                      <p>{section.text}</p>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        <section className="band dark" id="pruebas">
          <div className="wrap">
            <h2 className="center">De 40&nbsp;$ a unos 4&nbsp;$ por vídeo</h2>
            <ul className="costs">
              {costs.map((cost) => (
                <li key={cost.name}>
                  <span>{cost.name}</span>
                  <strong>{cost.label}</strong>
                  <svg viewBox="0 0 100 1" preserveAspectRatio="none" aria-hidden="true">
                    <rect width={(cost.usd / maxCost) * 100} height="1" fill={cost.usd === maxCost ? "#fff" : "#ff6a48"} />
                  </svg>
                </li>
              ))}
            </ul>
            <p className="fine">
              Lo que pagué a fal.ai por generar los clips de cada vídeo, en diciembre de 2026. Claude va aparte.
            </p>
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
            {site.metricsImage && (
              // eslint-disable-next-line @next/next/no-img-element
              <img className="metrics" src={site.metricsImage.src} alt={site.metricsImage.alt} loading="lazy" />
            )}
          </div>
        </section>

        <section className="band">
          <div className="wrap split">
            {site.photo ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img className="portrait" src={site.photo} alt="Mario" loading="lazy" />
            ) : (
              <div className="portrait slot">
                <Pending>foto de Mario</Pending>
              </div>
            )}
            <div className="stack">
              <h2>Soy Mario, y pruebo las cosas antes de enseñarlas</h2>
              <p>
                Estudio 4º de Ingeniería del Software e importo de China. Llevo dos años estudiando redes y ventas, y he
                creado tres webs y una cuarta para medirlas.
              </p>
            </div>
          </div>
        </section>

        <section className="band grey" id="precio">
          <div className="wrap split">
            <div className="stack">
              <h2>Pagas una vez y ya está</h2>
              <p>Cuando haya más clases, el precio subirá para quien llegue después. Tú ya lo tendrás todo.</p>
              <ol className="steps">
                {steps.map((step) => (
                  <li key={step}>{step}</li>
                ))}
              </ol>
            </div>
            <div className="price-card">
              <p className="price">{PRICE_LABEL}</p>
              <p>Pago único, IVA incluido. Con factura y acceso de por vida.</p>
              <BuyForm>{BUY}</BuyForm>
            </div>
          </div>
        </section>

        <section className="band" id="preguntas">
          <div className="wrap narrow">
            <h2 className="center">Preguntas frecuentes</h2>
            <div className="faq">
              <Question title="¿Qué necesito para hacer los skits?">
                Un ordenador, Claude de pago con navegador (app de escritorio o extensión de Chrome) y saldo en fal.ai.
                Con 10&nbsp;$ tienes para dos vídeos y algún fallo.
              </Question>
              <Question title="¿Necesito saber programar o editar?">
                Para los skits, no. Claude escribe el guion, genera los clips y puede montarlos.
              </Question>
              <Question title="¿En cuántos dispositivos puedo verlo?">
                {site.deviceLimit ? `En ${site.deviceLimit}.` : <Pending>número de dispositivos</Pending>} La cuenta es
                personal y no se puede compartir.
              </Question>
              <Question title="¿Puedo pedir un reembolso?">
                {site.refundPolicy ?? <Pending>política de reembolso</Pending>} Al pedir acceso inmediato pierdes el derecho de desistimiento de 14 días. Te lo preguntamos antes de pagar.
              </Question>
              <Question title="¿Y si me equivoco de correo al pagar?">
                Escríbeme a {site.contactEmail ?? <Pending>correo de contacto</Pending>} con el recibo de Stripe y lo
                cambio por el correcto.
              </Question>
              <Question title="¿Cómo te contacto?">
                Escríbeme a {site.contactEmail ?? <Pending>correo de contacto</Pending>} o por Instagram.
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

function VideoPending() {
  return (
    <div className="media slot">
      <svg viewBox="0 0 72 72" width="72" height="72" aria-hidden="true">
        <circle cx="36" cy="36" r="36" fill="#fff" />
        <path d="M29 22 52 36 29 50Z" fill="#1d1d1f" />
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
