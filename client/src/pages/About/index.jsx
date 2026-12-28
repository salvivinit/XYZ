import { Cta, PageHead, Reveal, Seo } from '../../components/common';
import { useSite } from '../../context/SiteContext';

export default function About() {
  const { site } = useSite();
  return (
    <>
      <Seo title="About" />
      <PageHead eyebrow="About" title={site.intro?.title || 'About us'} text={site.intro?.text} />
      <div className="wrap">
        {site.about?.map((s) => (
          <Reveal key={s.title} className="grid gap-4 border-t border-line py-12 md:grid-cols-[1fr_2fr]">
            <h2 className="text-3xl">{s.title}</h2><p className="max-w-2xl whitespace-pre-line text-lg leading-8 text-muted">{s.text}</p>
          </Reveal>
        ))}
      </div>
      <Cta />
    </>
  );
}
