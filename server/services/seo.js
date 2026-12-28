// Injects per-page meta tags and crawlable text into the built SPA, so crawlers and
// link previews get real content without running JavaScript.
import { Blog, Portfolio, Service, SiteSettings } from '../models/index.js';
import { env } from '../config/env.js';

const esc = (s = '') => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const STATIC = { about: 'About', services: 'Services', portfolio: 'Work', blog: 'Journal', faq: 'FAQ', contact: 'Contact' };
const DETAIL = {
  portfolio: [Portfolio, { status: 'published' }, 'shortDescription', 'thumbnail', 'CreativeWork'],
  services: [Service, { status: 'published' }, 'summary', 'banner', 'Service'],
  blog: [Blog, { status: 'published' }, 'excerpt', 'cover', 'Article'],
};

export async function renderPage(template, pathname) {
  const settings = (await SiteSettings.findOne({ key: 'main' }).lean())?.data || {};
  const site = settings.brand?.name || 'UGC Studio';
  const [, section = '', slug] = pathname.split('/');
  let title = settings.seo?.title || site;
  let description = settings.seo?.description || '';
  let image = settings.seo?.image; let heading = settings.hero?.headline || site; let type = 'WebPage'; let status = 200;

  if (slug && DETAIL[section]) {
    const [Model, filter, descField, imageField, schema] = DETAIL[section];
    const where = { slug: String(slug), ...filter };
    if (section === 'blog') where.publishedAt = { $lte: new Date() };
    const doc = await Model.findOne(where).lean();
    if (doc) {
      title = `${doc.seo?.title || doc.title} | ${site}`; description = doc.seo?.description || doc[descField];
      image = doc.seo?.image || doc[imageField]; heading = doc.title; type = schema;
    } else status = 404;
  } else if (STATIC[section] && !slug) {
    title = `${STATIC[section]} | ${site}`; heading = STATIC[section];
  } else if (section && section !== 'admin') status = 404;

  const url = env.siteUrl + (pathname === '/' ? '' : pathname);
  if (image?.startsWith('/')) image = env.siteUrl + image;
  const ld = { '@context': 'https://schema.org', '@type': type, name: heading, headline: heading, description, url, ...(image && { image }) };
  const meta = [
    `<title>${esc(title)}</title>`,
    `<meta data-rh="true" name="description" content="${esc(description)}">`,
    `<link data-rh="true" rel="canonical" href="${esc(url)}">`,
    `<meta data-rh="true" property="og:title" content="${esc(title)}">`,
    `<meta data-rh="true" property="og:description" content="${esc(description)}">`,
    `<meta data-rh="true" property="og:url" content="${esc(url)}">`,
    image ? `<meta data-rh="true" property="og:image" content="${esc(image)}">` : '',
    `<meta data-rh="true" name="twitter:card" content="summary_large_image">`,
    section === 'admin' || status === 404 ? '<meta name="robots" content="noindex">' : '',
    `<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>`,
  ].join('');
  const html = template.replace(/<title>.*?<\/title>/s, '').replace('</head>', () => `${meta}</head>`)
    .replace('<div id="root"></div>', () => `<div id="root"><main><h1>${esc(heading)}</h1><p>${esc(description)}</p></main></div>`);
  return { html, status };
}
