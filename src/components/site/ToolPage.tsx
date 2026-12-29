import type { ReactNode } from "react";
import { JsonLd } from "@/components/seo/JsonLd";
import { Toaster } from "@/components/ui/sonner";
import { faqJsonLd } from "@/lib/seo/jsonLd";
import { ContentPage } from "./ContentPage";

interface ToolPageProps {
  path: string;
  heading: string;
  intro: string;
  tool: ReactNode;
  /** Plain text, so the same words feed the page and its structured data. */
  faq: { question: string; answer: string }[];
  related: string[];
  children: ReactNode;
}

/** A public page with a working tool on top and a short guide below it. */
export function ToolPage({ path, heading, intro, tool, faq, related, children }: ToolPageProps) {
  return (
    <>
      <JsonLd data={faqJsonLd(faq)} />
      <ContentPage
        path={path}
        heading={heading}
        intro={<p>{intro}</p>}
        related={related}
        tool={
          // data-standalone hides the buttons that need an open editor.
          <div
            data-standalone
            className="@container rounded-2xl border border-border/70 bg-card p-4 text-foreground shadow-raised sm:p-6"
          >
            {tool}
          </div>
        }
      >
        {children}
        <h2>Common questions</h2>
        {faq.map(({ question, answer }) => (
          <div key={question}>
            <h3>{question}</h3>
            <p>{answer}</p>
          </div>
        ))}
      </ContentPage>
      <Toaster position="bottom-right" richColors closeButton />
    </>
  );
}
