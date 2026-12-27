import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Footer } from "@/components/footer";
import { LaunchPrivacy } from "@/components/launch-privacy";
import { legalPages } from "@/content/legal";

export const dynamicParams = false;
export const generateStaticParams = () => legalPages.map(({ slug }) => ({ slug }));

type Props = { params: Promise<{ slug: string }> };

const find = async (params: Props["params"]) => {
  const { slug } = await params;
  return legalPages.find((page) => page.slug === slug);
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return { title: (await find(params))?.title, robots: { index: false } };
}

export default async function LegalPage({ params }: Props) {
  const page = await find(params);
  if (!page) notFound();
  return (
    <>
      <main className="simple">
        <Link href="/">Volver al inicio</Link>
        <h1>{page.title}</h1>
        <p>Este texto estará aquí antes de que se abra la venta. Hasta entonces no se puede comprar nada en esta web.</p>
        {page.slug === "privacidad" && <LaunchPrivacy />}
      </main>
      <Footer />
    </>
  );
}
