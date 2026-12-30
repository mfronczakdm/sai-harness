/**
 * The "what an AI agent reads" view of a page: shared by /api/agent-view (builds it) and AgentViewWidget (shows it).
 * Illustration for demos: it is built from the live page on request, it is not output of the Scrunch AXP product.
 */

export type AgentSection = { heading: string; sourceHeading: string; summary: string; points: string[] };
export type AgentView = {
  title: string;
  summary: string;
  facts: { label: string; value: string }[];
  sections: AgentSection[];
  faqSourceHeading: string;
  faq: { question: string; answer: string }[];
  actions: { label: string; url: string }[];
};
export type AgentViewReply = { view: AgentView; url: string; humanChars: number };

/** Rough size in tokens (about 4 characters each); always shown as an approximation. */
export const approxTokens = (chars: number) => Math.round(chars / 4);

const esc = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** The same content as clean semantic HTML with schema.org FAQ data. */
export const toMarkup = (v: AgentView, url: string): string => {
  const out = [
    '<!DOCTYPE html>',
    '<html lang="en">',
    '<head>',
    `  <title>${esc(v.title)}</title>`,
    `  <meta name="description" content="${esc(v.summary)}">`,
    `  <link rel="canonical" href="${esc(url)}">`,
  ];
  if (v.faq.length) {
    const ld = {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: v.faq.map((f) => ({
        '@type': 'Question',
        name: f.question,
        acceptedAnswer: { '@type': 'Answer', text: f.answer },
      })),
    };
    const json = JSON.stringify(ld, null, 2).replace(/</g, '\\u003c').replace(/^/gm, '  ');
    out.push('  <script type="application/ld+json">', json, '  </script>');
  }
  out.push('</head>', '<body>', '<article>', `  <h1>${esc(v.title)}</h1>`, `  <p>${esc(v.summary)}</p>`);
  if (v.facts.length) {
    out.push('  <h2>Key facts</h2>', '  <dl>');
    v.facts.forEach((f) => out.push(`    <dt>${esc(f.label)}</dt><dd>${esc(f.value)}</dd>`));
    out.push('  </dl>');
  }
  v.sections.forEach((s) => {
    out.push('  <section>', `    <h2>${esc(s.heading)}</h2>`);
    if (s.summary) out.push(`    <p>${esc(s.summary)}</p>`);
    if (s.points.length) {
      out.push('    <ul>', ...s.points.map((p) => `      <li>${esc(p)}</li>`), '    </ul>');
    }
    out.push('  </section>');
  });
  if (v.faq.length) {
    out.push('  <section>', '    <h2>Questions and answers</h2>');
    v.faq.forEach((f) => out.push(`    <h3>${esc(f.question)}</h3>`, `    <p>${esc(f.answer)}</p>`));
    out.push('  </section>');
  }
  if (v.actions.length) {
    out.push('  <nav>', ...v.actions.map((a) => `    <a href="${esc(a.url)}">${esc(a.label)}</a>`), '  </nav>');
  }
  out.push('</article>', '</body>', '</html>');
  return out.join('\n');
};
