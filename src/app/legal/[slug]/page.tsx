import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import { Footer, Pending } from "@/components/footer";
import { legalPages } from "@/content/legal";

type Props = { params: Promise<{ slug: string }> };

const find = async (params: Props["params"]) => {
  const { slug } = await params;
  return legalPages.find((page) => page.slug === slug);
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return { title: (await find(params))?.title, robots: { index: false } };
}

export default async function LegalPage({ params }: Props) {
  await connection();
  const page = await find(params);
  if (!page) notFound();
  return (
    <>
      <main className="wrap simple">
        <Link href="/">Volver al inicio</Link>
        <h1>{page.title}</h1>
        <p>
          <Pending>texto legal revisado por la gestoría o un abogado</Pending>
        </p>
        <ul>
          {page.needs.map((need) => (
            <li key={need}>{need}</li>
          ))}
        </ul>
      </main>
      <Footer />
    </>
  );
}
