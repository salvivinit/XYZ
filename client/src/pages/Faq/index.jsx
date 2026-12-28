import { Accordion, Cta, PageHead, Seo, State } from '../../components/common';
import { useFetch } from '../../hooks/useFetch';

export default function Faq() {
  const list = useFetch('/faqs', { limit: 100 });
  const groups = Object.groupBy ? Object.groupBy(list.data?.items || [], (f) => f.category)
    : (list.data?.items || []).reduce((a, f) => ({ ...a, [f.category]: [...(a[f.category] || []), f] }), {});
  return (
    <>
      <Seo title="FAQ" jsonLd={list.data && { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: list.data.items?.map((f) => ({ '@type': 'Question', name: f.question, acceptedAnswer: { '@type': 'Answer', text: f.answer } })) }} />
      <PageHead eyebrow="FAQ" title="Questions, answered" />
      <div className="wrap">
        <State {...list} onRetry={list.reload} empty={list.data?.items.length === 0 && 'No questions published yet.'}>
          {Object.entries(groups).map(([name, items]) => <section key={name} className="grid gap-6 py-10 md:grid-cols-[1fr_2.5fr]"><h2 className="text-2xl">{name}</h2><Accordion items={items} /></section>)}
        </State>
      </div>
      <Cta />
    </>
  );
}
