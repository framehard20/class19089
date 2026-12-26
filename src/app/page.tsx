import { connection } from "next/server";
import { Brand } from "@/components/brand";
import { BuyForm } from "@/components/buy-form";
import { BuyLink } from "@/components/buy-link";
import { Footer, Pending } from "@/components/footer";
import { IntroVideo } from "@/components/intro-video";
import { Loop } from "@/components/loop";
import { Reel } from "@/components/reel";
import { Retention } from "@/components/retention";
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
            <Brand />
          </a>
          <nav aria-label="Principal" className="nav-links">
            <a href="#pruebas">Vídeos</a>
            <a href="#clases">Qué aprendes</a>
            <a href="#preguntas">Preguntas</a>
          </nav>
          <a href="/entrar" className="login nav-login">
            Ya soy alumno
          </a>
          <BuyLink className="small">Comprar</BuyLink>
        </div>
      </header>

      <main id="inicio">
        <section className="hero">
          <div className="wrap hero-text">
            <h1>
              Te enseño todo lo que me ha funcionado.
              <br />
              <em>
                <span className="big-price">{PRICE_LABEL}</span> para siempre
              </em>
            </h1>
            <p className="lead">
              Soy Mario, estudio 4º de Ingeniería del Software. Vídeos con IA, webs, edición y lo que he aplicado de la
              carrera, paso a paso.
            </p>
            <BuyLink>{BUY}</BuyLink>
            <a href="/entrar" className="login hero-login">
              Ya soy alumno
            </a>
          </div>
          <Loop
            name="portada-movil"
            wide="portada-ancha"
            className="hero-media"
            alt="Mario entra corriendo, se abraza con Yiltec, un robot con capucha, y los dos saludan delante de un móvil gigante"
            priority
            toggle
          />
        </section>

        <section className="band cream">
          <div className="wrap intro">
            <h2>Te lo explicamos Yiltec y yo</h2>
            {site.introVideo ? <IntroVideo {...site.introVideo} /> : <VideoPending />}
            <div className="intro-text">
              <p className="lead">
                He pagado cursos que no me sirvieron de nada. Por eso aquí solo enseño lo que he probado con mi dinero,
                también lo que me ha fallado.
              </p>
              <p className="lead">
                Yiltec es el robot. YILTEC fue también mi primera comunidad, hace cuatro años: necesitaba cambiar mi vida
                y quería que otros cambiaran la suya.
              </p>
            </div>
            <Instagram />
          </div>
        </section>

        <section className="scene" id="pruebas">
          <Loop
            name="monedas"
            className="render monedas"
            alt="Mario mira asustado 40 monedas. Yiltec se lleva 36 al montón de lo que me ahorro, quedan 4 en el de lo que me cuesta y Mario respira aliviado"
          >
            <span className="coin-label">Lo que me cuesta</span>
            <span className="coin-label saved">Lo que me ahorro</span>
          </Loop>
          <div className="wrap scene-text">
            <h2>
              Mi primer vídeo me costó 40&nbsp;$. Ahora, unos <em>4&nbsp;$</em>
            </h2>
            <p className="lead">Te enseño el proceso entero, con los fallos que ya he pagado yo.</p>
            <div className="examples">
              {examples.map((example) => (
                <figure key={example.name}>
                  {example.video ? (
                    <Reel name={example.name} {...example.video} />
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
            <Retention />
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
                  <Loop name={topic.image} alt="" />
                  <div className="topic-text">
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
          <Loop
            name="precio"
            className="render precio"
            alt="Mario saluda contento encima del símbolo del euro de un 20 € gigante, con Yiltec sentado en el 2 moviendo las piernas"
            toggle
          />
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
                {site.refundPolicy ?? <Pending>política de reembolso</Pending>} Entrar en
                tu cuenta sin abrir ninguna clase no te lo quita. Para pedirlo, escríbeme a{" "}
                {site.contactEmail ?? <Pending>correo de contacto</Pending>} desde el correo de la compra. Al devolverte los{" "}
                {PRICE_LABEL} se cierra tu acceso.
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
