import Header from "@/components/Header";
import {
  calculatorPages, methodologyPath,
} from "@/lib/options/pages";
import Link from "next/link";
import type { ReactNode } from "react";

const textLink = "text-blue-300 underline decoration-blue-400/50 underline-offset-4 hover:text-blue-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400";

export function OptionsShell({ title, description, back, children }: {
  title: string;
  description: string;
  back: { href: string; label: string };
  children: ReactNode;
}) {
  return (
    <div className="min-h-screen">
      <Header />
      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12 lg:px-8">
        <Link href={back.href} className={`${textLink} text-sm`}>{back.label}</Link>
        <div className="mb-8 mt-5 max-w-3xl">
          <h1 className="text-3xl font-bold tracking-tight text-white sm:text-4xl">{title}</h1>
          <p className="mt-3 text-base leading-relaxed text-zinc-300 sm:text-lg">{description}</p>
        </div>
        {children}
      </main>
    </div>
  );
}

export function CalculatorLinks({ cardHeading: CardHeading = "h2" }: { cardHeading?: "h2" | "h3" }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {Object.values(calculatorPages).map(({ path, title, description }) => (
        <Link key={path} href={path} className="group rounded-2xl border border-zinc-800 bg-zinc-900/50 p-5 hover:border-blue-400 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400">
          <CardHeading className="text-lg font-semibold text-white group-hover:text-blue-200">{title}</CardHeading>
          <p className="mt-2 text-sm leading-relaxed text-zinc-300">{description}</p>
        </Link>
      ))}
    </div>
  );
}

export function MethodologyLink() {
  return <Link href={methodologyPath} className={textLink}>Read the options methodology</Link>;
}
