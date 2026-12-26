import { describe, expect, it } from "vitest";
import { site, type Site } from "@/content/site";
import { checkoutParams, checkoutProblem, salesOpen } from "@/lib/checkout";
import { maskEmail } from "@/lib/mask-email";

const env = { STRIPE_WEBHOOK_SECRET: "whsec_x", DATABASE_URL: "postgres://x" };
const ready: Site = {
  ...site,
  instagramUser: "x",
  contactEmail: "x@example.com",
  refundPolicy: "x",
  deviceLimit: 2,
  introVideo: { src: "/x.mp4", poster: "/x.jpg", captions: "/x.vtt" },
  legalReviewed: true,
  firstLessonReady: true,
  accountFlowReady: true,
};

describe("checkoutProblem", () => {
  it("no cobra si falta configuración", () => {
    expect(checkoutProblem({ ...env, STRIPE_SECRET_KEY: undefined }, ready)).toMatch("STRIPE_SECRET_KEY");
    expect(checkoutProblem({ STRIPE_SECRET_KEY: "sk_test_x", DATABASE_URL: "x" }, ready)).toMatch("WEBHOOK");
  });

  it("deja probar con claves de prueba aunque falten datos", () => {
    expect(checkoutProblem({ ...env, STRIPE_SECRET_KEY: "sk_test_x", ALLOW_TEST_PAYMENTS: "true" }, { ...ready, introVideo: null })).toBeNull();
  });

  it("solo acepta claves de prueba si se permite a propósito", () => {
    const test = { ...env, STRIPE_SECRET_KEY: "sk_test_x" };
    expect(checkoutProblem(test, ready)).toMatch("ALLOW_TEST_PAYMENTS");
    expect(checkoutProblem({ ...test, ALLOW_TEST_PAYMENTS: "true" }, ready)).toBeNull();
  });

  it("activa el botón solo cuando se puede vender o en la web de pruebas", () => {
    expect(salesOpen({}, { ...ready, contactEmail: null })).toBe(false);
    expect(salesOpen({}, ready)).toBe(true);
    expect(salesOpen({ ALLOW_TEST_PAYMENTS: "true" }, { ...ready, contactEmail: null })).toBe(true);
  });

  it("no cobra de verdad hasta que está todo", () => {
    const live = { ...env, STRIPE_SECRET_KEY: "sk_live_x" };
    expect(checkoutProblem(live, { ...ready, firstLessonReady: false })).toMatch("Primera clase");
    expect(checkoutProblem(live, ready)).toBeNull();
  });
});

it("la sesión de pago cobra 20 € con IVA incluido y guarda el origen", () => {
  const params = checkoutParams(
    { visitId: "4f6c3a52-6d0b-4d0e-9a35-0e6f4c1d2b3a", utmSource: "instagram" },
    { siteUrl: "https://example.com", taxEnabled: true },
  );
  expect(params.mode).toBe("payment");
  expect(params.line_items?.[0].price_data).toMatchObject({ currency: "eur", unit_amount: 2000, tax_behavior: "inclusive" });
  expect(params.metadata).toMatchObject({ utmSource: "instagram" });
  expect(params.custom_text?.submit).toMatchObject({ message: expect.stringContaining("14 días") });
  expect(params.success_url).toBe("https://example.com/gracias?session_id={CHECKOUT_SESSION_ID}");
});

it("oculta el correo", () => {
  expect(maskEmail("maria@gmail.com")).toBe("ma•••@gmail.com");
  expect(maskEmail("a@b.es")).toBe("•••@b.es");
});
