const f = (name, label, type = 'text', more = {}) => ({ name, label, type, ...more });
const status = f('status', 'Status', 'select', { options: ['draft', 'published'] });
const seo = f('seo', 'SEO', 'group', { fields: [f('title', 'SEO title'), f('description', 'SEO description', 'textarea', { rows: 2 }), f('image', 'Social share image', 'image')] });
const slug = f('slug', 'URL slug', 'text', { hint: 'Leave empty to generate from the title' });
const order = f('order', 'Display order', 'number');
const pairs = (name, label, a, b) => f(name, label, 'repeater', { fields: [f(a[0], a[1], 'text', { required: true }), f(b[0], b[1], b[2] || 'text', { required: true })] });
const category = (type) => f('category', 'Category', 'ref', { source: { url: '/admin/categories', params: { type } } });
const steps = f('process', 'Working process', 'repeater', { fields: [f('title', 'Step', 'text', { required: true }), f('text', 'Description', 'textarea', { rows: 2 })] });

export const resources = {
  portfolio: { label: 'Portfolio', preview: true, columns: ['title', 'clientName', 'status'], fields: [
    f('title', 'Project title', 'text', { required: true }), slug, f('shortDescription', 'Short description', 'textarea', { required: true, rows: 2 }),
    f('description', 'Detailed case study', 'textarea', { rows: 8 }), f('clientName', 'Brand / client'), f('industry', 'Industry'), category('portfolio'),
    f('service', 'Related service', 'ref', { source: { url: '/admin/services' } }), f('thumbnail', 'Thumbnail', 'image'), f('videos', 'Videos', 'videos'),
    f('objectives', 'Objectives', 'lines'), f('creativeStrategy', 'Creative concept and strategy', 'textarea'), f('productionDetails', 'Production details', 'textarea'),
    pairs('results', 'Performance metrics', ['label', 'Metric'], ['value', 'Value']), f('tags', 'Tags', 'lines'), f('completedAt', 'Completion date', 'date'),
    f('featured', 'Featured', 'bool'), status, seo] },
  services: { label: 'Services', columns: ['title', 'status'], fields: [
    f('title', 'Title', 'text', { required: true }), slug, f('summary', 'Summary', 'textarea', { required: true, rows: 2 }), f('description', 'Description', 'textarea', { rows: 8 }),
    f('banner', 'Banner', 'image'), f('benefits', 'Benefits', 'lines'), f('features', 'Features', 'lines'), steps,
    pairs('faqs', 'Service FAQs', ['question', 'Question'], ['answer', 'Answer', 'textarea']), order, status, seo] },
  blogs: { label: 'Blog', columns: ['title', 'status', 'publishedAt'], fields: [
    f('title', 'Title', 'text', { required: true }), slug, f('excerpt', 'Excerpt', 'textarea', { required: true, rows: 2 }), f('content', 'Article', 'richtext'),
    f('cover', 'Cover image', 'image'), f('author', 'Author name'), f('authorBio', 'Author bio', 'textarea', { rows: 2 }), category('blog'), f('tags', 'Tags', 'lines'),
    f('featured', 'Featured', 'bool'), status, f('publishedAt', 'Publish date', 'datetime', { hint: 'A future date schedules the article. Status must be published.' }), seo] },
  categories: { label: 'Categories', columns: ['name', 'type'], fields: [f('name', 'Name', 'text', { required: true }), f('type', 'Used for', 'select', { options: ['portfolio', 'blog', 'video'] })] },
  testimonials: { label: 'Testimonials', columns: ['clientName', 'company', 'status'], fields: [
    f('clientName', 'Client name', 'text', { required: true }), f('company', 'Company'), f('image', 'Profile image', 'image'), f('content', 'Testimonial', 'textarea', { required: true }), order, status] },
  faqs: { label: 'FAQs', columns: ['question', 'category', 'status'], fields: [
    f('question', 'Question', 'text', { required: true }), f('answer', 'Answer', 'textarea', { required: true }), f('category', 'Category'), order, status] },
};

const list = (name, label, fields) => f(name, label, 'repeater', { fields });
const titled = [f('title', 'Title', 'text', { required: true }), f('text', 'Text', 'textarea', { rows: 2 })];
const links = [f('label', 'Label', 'text', { required: true }), f('url', 'URL', 'text', { required: true })];
const group = (name, label, fields) => f(name, label, 'group', { fields });

export const settingsTabs = {
  'Brand and hero': [group('brand', 'Brand', [f('name', 'Agency name')]), group('hero', 'Hero', [f('headline', 'Headline'), f('subheading', 'Description', 'textarea'), f('posterUrl', 'Visual / video poster', 'image'), f('videoUrl', 'Background video URL', 'text', { hint: 'Paste a video URL, for example from the Videos page' })])],
  'Homepage': [list('homeSections', 'Sections (order and visibility)', [f('key', 'Section', 'select', { options: ['intro', 'featured', 'services', 'why', 'stats', 'testimonials', 'process', 'cta'] }), f('enabled', 'Visible', 'bool')]),
    group('intro', 'Introduction', [f('title', 'Title'), f('text', 'Text', 'textarea'), list('points', 'Points', titled)]), list('why', 'Why choose us', titled), list('process', 'Process', titled), group('cta', 'Final call to action', [f('title', 'Title'), f('text', 'Text')])],
  'Statistics': [list('stats', 'Statistics', [f('value', 'Number', 'text', { required: true }), f('label', 'Label', 'text', { required: true })])],
  'About': [list('about', 'About page sections', titled)],
  'Contact and social': [group('contact', 'Contact', [f('email', 'Email', 'email'), f('phone', 'Phone'), f('address', 'Address', 'textarea', { rows: 2 }), f('whatsapp', 'WhatsApp number', 'text', { hint: 'With country code, digits only' }), f('mapEmbedUrl', 'Google Maps embed URL', 'text', { hint: 'Starts with https://www.google.com/maps/embed' })]), list('socials', 'Social links', links)],
  'Navigation and footer': [list('nav', 'Navigation menu', links), group('footer', 'Footer', [f('text', 'Footer text', 'textarea', { rows: 2 })])],
  'SEO': [group('seo', 'Default SEO', [f('title', 'Site title'), f('description', 'Description', 'textarea'), f('image', 'Share image', 'image')])],
};
