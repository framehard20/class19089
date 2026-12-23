import { connection } from "next/server";
import { BuyForm } from "@/components/buy-form";
import { BuyLink } from "@/components/buy-link";
import { Footer, Pending } from "@/components/footer";
import { HeroLoop } from "@/components/hero-loop";
import { IntroVideo } from "@/components/intro-video";
import { TrackVisit } from "@/components/track-visit";
import { examples, topics } from "@/content/landing";
import { PRICE_LABEL, site } from "@/content/site";

const BUY = `Entrar por ${PRICE_LABEL} · para siempre`;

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
            <a href="#pruebas">Vídeos</a>
            <a href="#clases">Qué aprendes</a>
            <a href="#preguntas">Preguntas</a>
          </nav>
          <BuyLink className="small">Entrar</BuyLink>
        </div>
      </header>

      <main id="inicio">
        <section className="hero">
          <div className="wrap hero-text">
            <h1>
              Te enseño todo lo que me ha funcionado.
              <br />
              <em>{PRICE_LABEL}, para siempre</em>
            </h1>
            <p className="lead">
              Soy Mario, estudio 4º de Ingeniería del Software. Vídeos con IA, webs, edición y lo que he aplicado de la
              carrera, paso a paso.
            </p>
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
              <h2>Te lo explicamos Yiltec y yo</h2>
              <p className="lead">
                He pagado cursos que no me sirvieron de nada. Por eso aquí solo enseño lo que he probado con mi dinero,
                también lo que me ha fallado.
              </p>
              <p className="lead">
                Yiltec es el robot. Se llama como la primera comunidad que creé, hace cuatro años, justo antes de empezar
                la carrera. Con ella empecé a emprender.
              </p>
              <Instagram />
            </div>
          </div>
        </section>

        <section className="scene" id="pruebas">
          <Render name="monedas" alt="Una montaña de 40 monedas frente a un montoncito de 4, que señala Yiltec" />
          <div className="wrap scene-text">
            <h2>
              Mi primer vídeo me costó 40&nbsp;$. Ahora, unos <em>4&nbsp;$</em>
            </h2>
            <p className="lead">Te enseño el proceso entero, con los fallos que ya he pagado yo.</p>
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
              Es lo que pagué por generar cada vídeo con IA, en diciembre de 2026. Ese gasto y Claude van aparte del
              precio.
            </p>
            {site.metricsImage && (
              // eslint-disable-next-line @next/next/no-img-element
              <img className="metrics" src={site.metricsImage.src} alt={site.metricsImage.alt} loading="lazy" />
            )}
          </div>
        </section>

        <section className="scene" id="clases">
          <div className="wrap">
            <div className="scene-text">
              <h2>Pagas una vez y entras a todo</h2>
            </div>
            <ul className="topics">
              {topics.map((topic) => (
                <li key={topic.image}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={`/3d/${topic.image}.webp`} alt="" loading="lazy" />
                  <div>
                    <span className="tag">{topic.status}</span>
                    <h3>{topic.title}</h3>
                    <p>{topic.text}</p>
                  </div>
                </li>
              ))}
            </ul>
            <p className="promise">
              La IA cambia cada poco. Si una clase se queda vieja, <em>la grabo otra vez</em> y ya la tienes pagada.
            </p>
          </div>
        </section>

        <section className="scene buy" id="precio">
          <Render name="precio" alt="Yiltec saluda sentado encima de un 20 € gigante" />
          <div className="wrap">
            <div className="price-card">
              <h2>{PRICE_LABEL}, una sola vez</h2>
              <ul className="included">
                <li>La primera materia y todas las que añada después</li>
                <li>Las clases que vuelva a grabar cuando algo cambie</li>
                <li>Sin suscripción. IVA incluido y con factura</li>
              </ul>
              <BuyForm>{BUY}</BuyForm>
            </div>
          </div>
        </section>

        <section className="band cream" id="preguntas">
          <div className="wrap narrow">
            <h2 className="center">Preguntas</h2>
            <div className="faq">
              <Question title="¿Está ya todo grabado?">
                No. Empiezo por los vídeos animados con IA y voy añadiendo el resto. Lo nuevo no se paga aparte.
              </Question>
              <Question title="¿Qué necesito para hacer los vídeos?">
                Un ordenador, Claude de pago con navegador (app de escritorio o extensión de Chrome) y saldo en la IA que
                genera los clips, que te enseño en la primera clase. Con 10&nbsp;$ tienes para dos vídeos y algún fallo.
              </Question>
              <Question title="¿Necesito saber programar o editar?">
                Para los vídeos animados, no. Claude escribe el guion, genera los clips y puede montarlos.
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
