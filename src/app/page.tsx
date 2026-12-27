import { Brand } from "@/components/brand";
import { BuyForm } from "@/components/buy-form";
import { BuyLink } from "@/components/buy-link";
import { Footer } from "@/components/footer";
import { IntroVideo } from "@/components/intro-video";
import { Loop } from "@/components/loop";
import { NoCopy } from "@/components/no-copy";
import { Reel } from "@/components/reel";
import { Retention } from "@/components/retention";
import { TrackVisit } from "@/components/track-visit";
import { examples, reasons, topics } from "@/content/landing";
import { dataController, PRICE_LABEL, site } from "@/content/site";
import { salesOpen } from "@/lib/checkout";

const BUY = `Entrar por ${PRICE_LABEL} · para siempre`;

/** Estática: se sirve gratis y sin límite de visitas. Su CSP la genera scripts/cloudflare-assets.mts. */
export default function LandingPage() {
  // Con la venta cerrada nadie puede pagar: los botones llevan a dejar el correo en vez de prometer una compra
  const waiting = !salesOpen() && dataController() !== null;
  return (
    <div className="no-copy">
      <NoCopy />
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
          {waiting ? (
            <a href="#aviso" className="button small">
              Avísame
            </a>
          ) : (
            <BuyLink className="small">Comprar</BuyLink>
          )}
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
              Soy Mario, estudio 4º de Ingeniería del Software y llevo 2 años importando de China y vendiendo por redes
              sociales. Te enseño vídeos con IA, webs, edición y todo lo que voy descubriendo con la IA.
            </p>
            {waiting ? (
              <a href="#aviso" className="button">
                Avísame cuando abra
              </a>
            ) : (
              <BuyLink>{BUY}</BuyLink>
            )}
            <a href="/entrar" className="login hero-login">
              Ya soy alumno
            </a>
          </div>
          <Loop
            name="portada-movil"
            wide="portada-ancha"
            className="hero-media"
            alt="Mario entra corriendo, se abraza con Yiltec, un robot con capucha, y los dos saludan delante de un móvil gigante donde van pasando reels"
            priority
          />
        </section>

        <section className="band cream">
          <div className="wrap intro">
            <h2>Te lo explicamos Yiltec y yo</h2>
            {site.introVideo && <IntroVideo {...site.introVideo} />}
            <div className="intro-text">
              <p className="lead">
                He invertido unos 4.000&nbsp;€ y mucho tiempo en aprender. Compré cursos que no enseñaban bien lo que
                vendían y me llevé un buen chasco, así que sé lo difícil que es saber de quién fiarte.
                Por eso aquí solo enseño lo que he probado con mi dinero, y te cuento también lo que me ha fallado.
              </p>
              <p className="lead">
                Yiltec es el robot. YILTEC fue también mi primera comunidad, hace cuatro años: necesitaba cambiar mi
                vida y quería que otros cambiaran la suya.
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
                  <Reel name={example.name} {...example.video} />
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
              <p className="lead">
                No te enseño solo a usar la IA. Te enseño qué método funciona en cada caso, para que le saques partido
                de verdad.
              </p>
            </div>
            <ul className="topics">
              {topics.map((topic) => (
                <li key={topic.image}>
                  <Loop name={topic.image} alt="" />
                  <div className="topic-text">
                    <div className="tags">
                      <span className="tag">{topic.status}</span>
                      {topic.key && <span className="tag key">Imprescindible</span>}
                    </div>
                    <h3>{topic.title}</h3>
                    <p>{topic.text}</p>
                  </div>
                </li>
              ))}
              <li className="more">
                <h3>Y esto es solo el principio</h3>
                <p>Voy a añadir muchísimas más cosas. Cuando salgan, ya las tienes pagadas.</p>
              </li>
            </ul>
            <p className="promise">
              La IA cambia cada poco. Si una clase se queda vieja, <em>la grabo otra vez</em> y no pagas nada más.
            </p>
          </div>
        </section>

        <section className="band cream" id="por-que">
          <div className="wrap reasons">
            <h2>Podría cobrarlo mucho más caro. Prefiero que aprendas</h2>
            <p className="lead">
              Yo he invertido unos 4.000&nbsp;€ en aprenderlo, y eso no se lo puede permitir todo el mundo. En cambio,{" "}
              {PRICE_LABEL} es un simple billete.
            </p>
            <ul>
              {reasons.map((reason) => (
                <li key={reason.title}>
                  <h3>{reason.title}</h3>
                  <p>{reason.text}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="scene buy" id="precio">
          <Loop
            name="precio"
            className="render precio"
            alt="Mario saluda contento encima del símbolo del euro de un 20 € gigante, con Yiltec sentado en el 2 moviendo las piernas"
          />
          <div className="wrap">
            <div className="price-card">
              <p className="spent">
                Lo que he invertido yo en aprenderlo <strong>unos 4.000&nbsp;€</strong>
              </p>
              <h2 className="price">
                <span className="price-figure">{PRICE_LABEL}</span>{" "}
                <span className="price-terms">
                  pago único, <br />
                  tuyo para siempre
                </span>
              </h2>
              <p className="price-note">Sin mensualidades. Lo que ves es lo que pagas, una vez.</p>
              <ul className="included">
                <li>La primera materia y todas las que añada después</li>
                <li>Las clases que vuelva a grabar cuando algo cambie</li>
                <li>Pago seguro con Stripe, con IVA incluido y factura</li>
              </ul>
              <BuyForm open={salesOpen()}>{BUY}</BuyForm>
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
              <Question title="¿Para quién no es?">
                Para quien busca dinero rápido sin practicar. Te enseño lo que me ha funcionado a mí, pero no puedo
                garantizarte ingresos.
              </Question>
              <Question title="¿Qué necesito para hacer los vídeos?">
                Un ordenador, Claude de pago con navegador (app de escritorio o extensión de Chrome) y saldo en la IA
                que genera los clips, que te enseño en la primera clase. Con 10&nbsp;$ tienes para dos vídeos y algún
                fallo.
              </Question>
              <Question title="¿Necesito saber programar o editar?">
                Para los vídeos animados, no. Claude escribe el guion, genera los clips y puede montarlos.
              </Question>
              <Question title="¿En cuántos dispositivos puedo verlo?">
                {site.deviceLimit && `En ${site.deviceLimit}. `}La cuenta es personal y no se puede compartir.
              </Question>
              <Question title="¿Puedo pedir un reembolso?">
                {site.refundPolicy} Entrar en tu cuenta sin abrir ninguna clase no te lo quita.{" "}
                {site.contactEmail && `Para pedirlo, escríbeme a ${site.contactEmail} desde el correo de la compra. `}
                Al devolverte los {PRICE_LABEL} se cierra tu acceso.
              </Question>
              {site.contactEmail && (
                <Question title="¿Y si me equivoco de correo al pagar?">
                  Escríbeme a {site.contactEmail} con el recibo de Stripe y lo cambio por el correcto.
                </Question>
              )}
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </div>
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

function Instagram() {
  if (!site.instagramUser) return null;
  return (
    <a href={`https://www.instagram.com/${site.instagramUser}/`} rel="noopener">
      @{site.instagramUser} en Instagram
    </a>
  );
}
