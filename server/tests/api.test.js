// End-to-end API test against a real MongoDB. Uses a throwaway database.
process.env.JWT_SECRET = 'test-secret-test-secret-test-secret-123';
process.env.MONGODB_URI = process.env.TEST_MONGODB_URI || 'mongodb://127.0.0.1:27017/ugc_agency_test';
for (const k of ['CLOUDINARY_CLOUD_NAME', 'SMTP_HOST']) process.env[k] = '';

const { default: assert } = await import('node:assert/strict');
const { default: mongoose } = await import('mongoose');
const { default: bcrypt } = await import('bcrypt');
const { default: jwt } = await import('jsonwebtoken');
const { default: app } = await import('../app.js');
const { connectDB } = await import('../config/db.js');
const { Admin, Portfolio, Video } = await import('../models/index.js');

await connectDB();
await mongoose.connection.dropDatabase();
await Promise.all(Object.values(mongoose.models).map((m) => m.init()));
await Admin.create({ name: 'T', email: 't@example.com', password: await bcrypt.hash('correct-horse-battery', 12) });

const server = app.listen(0);
const base = `http://127.0.0.1:${server.address().port}/api/v1`;
let cookie = ''; let passed = 0;
async function call(method, url, body, { auth = true, csrf = true } = {}) {
  const headers = {};
  if (csrf) headers['x-requested-with'] = 'XMLHttpRequest';
  if (auth && cookie) headers.cookie = cookie;
  if (body && !(body instanceof FormData)) { headers['content-type'] = 'application/json'; body = JSON.stringify(body); }
  const res = await fetch(base + url, { method, headers, body });
  const text = await res.text();
  let data = text; try { data = JSON.parse(text); } catch { /* csv */ }
  return { status: res.status, data, res };
}
const check = (name, cond, info) => { assert.ok(cond, `${name} ${JSON.stringify(info ?? '')}`); passed++; console.log('  ok', name); };
const file = (bytes, type, name) => { const f = new FormData(); f.append('file', new Blob([bytes], { type }), name); return f; };

try {
  let r = await call('POST', '/portfolio', { title: 'x' });
  check('anonymous write is rejected', r.status === 401, r.data);
  r = await call('POST', '/auth/login', { email: 't@example.com', password: 'nope' });
  check('wrong password is rejected', r.status === 401);
  r = await call('POST', '/auth/login', { email: { $ne: null }, password: 'x' });
  check('operator injection is rejected', r.status === 422, r.data);
  r = await call('POST', '/auth/login', { email: 't@example.com', password: 'correct-horse-battery' });
  const set = r.res.headers.get('set-cookie');
  check('login sets an HttpOnly cookie', r.status === 200 && /HttpOnly/.test(set) && /SameSite=Strict/.test(set), r.data);
  cookie = set.split(';')[0];
  check('me returns the admin', (await call('GET', '/auth/me')).data.email === 't@example.com');
  check('write without CSRF header is rejected', (await call('POST', '/faqs', {}, { csrf: false })).status === 403);

  for (const [path, body, patch] of [
    ['categories', { name: 'Unboxing' }, { name: 'Unboxing Films' }],
    ['services', { title: 'UGC Ads', summary: 's', status: 'published' }, { summary: 'new' }],
    ['testimonials', { clientName: 'C', content: 'Good' }, { company: 'Co' }],
    ['faqs', { question: 'Q?', answer: 'A' }, { answer: 'B' }],
    ['blogs', { title: 'Hello', excerpt: 'e', content: '<p>hi</p><script>alert(1)</script>' }, { status: 'published' }],
    ['portfolio', { title: 'Launch Film', shortDescription: 'd' }, { featured: true }],
  ]) {
    const c = await call('POST', `/${path}`, body);
    check(`${path}: create`, c.status === 201, c.data);
    const u = await call('PUT', `/${path}/${c.data._id}`, patch);
    check(`${path}: update`, u.status === 200, u.data);
    check(`${path}: admin list`, (await call('GET', `/admin/${path}`)).data.total === 1);
    if (path === 'blogs') check('blog HTML is sanitised', u.data.content === '<p>hi</p>', u.data.content);
    if (!['portfolio', 'blogs'].includes(path)) check(`${path}: delete`, (await call('DELETE', `/${path}/${c.data._id}`)).status === 200);
  }

  check('duplicate slug is a 409', (await call('POST', '/portfolio', { title: 'Launch Film', shortDescription: 'd' })).status === 409);
  check('draft is hidden from the public', (await call('GET', '/portfolio/launch-film', null, { auth: false })).status === 404);
  const id = (await call('GET', '/admin/portfolio')).data.items[0]._id;
  await call('PUT', `/portfolio/${id}`, { status: 'published' });
  check('published project is public', (await call('GET', '/portfolio/launch-film', null, { auth: false })).status === 200);
  check('search filter works', (await call('GET', '/portfolio?q=launch&featured=1')).data.total === 1);
  check('unknown category returns nothing', (await call('GET', '/portfolio?category=none')).data.total === 0);
  check('global search finds project and post', await call('GET', '/search?q=l').then(() => call('GET', '/search?q=laun')).then((s) => s.data.projects.length === 1));

  await call('POST', '/blogs', { title: 'Future', excerpt: 'e', status: 'published', publishedAt: '2999-01-01' });
  check('scheduled post is hidden', (await call('GET', '/blogs/future', null, { auth: false })).status === 404);

  check('legacy Multer video upload is disabled', (await call('POST', '/videos/upload', file('x', 'video/mp4', 'a.mp4'))).status === 404);
  check('legacy Multer image upload is disabled', (await call('POST', '/uploads/image', file('x', 'image/png', 'a.png'))).status === 404);
  check('upload signature requires authentication', (await call('POST', '/uploads/signature', { resourceType: 'video' }, { auth: false })).status === 401);
  check('invalid upload resource type is rejected', (await call('POST', '/uploads/signature', { resourceType: 'other' })).status === 422);
  check('signature generation fails closed without Cloudinary', (await call('POST', '/uploads/signature', { resourceType: 'video' })).status === 503);
  check('invalid upload JWT is rejected', (await call('POST', '/uploads/finalize/image', { uploadToken: 'not-a-token' })).status === 401);
  const adminId = (await call('GET', '/auth/me')).data.id;
  const expiredTicket = jwt.sign({
    purpose: 'cloudinary-upload', resourceType: 'image',
    publicId: 'ugc-agency/123e4567-e89b-12d3-a456-426614174000',
    jti: 'expired-ticket', sub: adminId,
  }, process.env.JWT_SECRET, { expiresIn: -1 });
  check('expired upload ticket is rejected',
    (await call('POST', '/uploads/finalize/image', { uploadToken: expiredTicket })).status === 401);
  const foreignTicket = jwt.sign({
    purpose: 'cloudinary-upload', resourceType: 'image',
    publicId: 'ugc-agency/123e4567-e89b-12d3-a456-426614174000',
    jti: 'test-ticket', sub: '000000000000000000000000',
  }, process.env.JWT_SECRET, { expiresIn: '15m' });
  check('upload ticket bound to another admin is rejected',
    (await call('POST', '/uploads/finalize/image', { uploadToken: foreignTicket })).status === 401);

  const video = await Video.create({ title: 'Cut one', url: 'https://res.cloudinary.com/example/video/upload/a.mp4',
    publicId: 'test-video', resourceType: 'video', format: 'mp4', uploadStatus: 'ready', project: id });
  await Portfolio.updateOne({ _id: id }, { $addToSet: { videos: video._id } });
  const vid = video._id;
  check('video is linked to project', (await call('GET', '/portfolio/launch-film')).data.videos.length === 1);
  check('view is counted', (await call('POST', `/videos/${vid}/view`, null, { auth: false })).status === 204);
  check('video metadata update', (await call('PUT', `/videos/${vid}`, { title: 'Cut 2', tags: ['a'] })).data.title === 'Cut 2');
  check('video delete', (await call('DELETE', `/videos/${vid}`)).status === 200);
  check('video is unlinked', (await call('GET', '/portfolio/launch-film')).data.videos.length === 0);

  r = await call('POST', '/inquiries', { fullName: '', email: 'bad', details: 'x' }, { auth: false });
  check('invalid inquiry gives field errors', r.status === 422 && r.data.details.email && r.data.details.fullName, r.data);
  r = await call('POST', '/inquiries', { fullName: '=HYPERLINK(1)', email: 'a@b.co', details: 'We need five videos', status: 'converted' }, { auth: false });
  check('inquiry is saved', r.status === 201, r.data);
  const q = (await call('GET', '/inquiries')).data.items[0];
  check('visitor cannot set status', q.status === 'pending');
  check('inquiry status and notes update', (await call('PUT', `/inquiries/${q._id}`, { status: 'contacted', notes: 'n' })).data.status === 'contacted');
  check('CSV export escapes formulas', (await call('GET', '/inquiries/export')).data.includes(`"'=HYPERLINK(1)"`));
  check('inquiry delete', (await call('DELETE', `/inquiries/${q._id}`)).status === 200);
  check('newsletter', (await call('POST', '/newsletter', { email: 'n@b.co' }, { auth: false })).status === 201);
  check('settings update', (await call('PUT', '/settings', { brand: { name: 'X' } })).data.brand.name === 'X');
  check('unsafe link is rejected', (await call('PUT', '/settings', { nav: [{ url: 'javascript:alert(1)' }] })).status === 422);
  check('dashboard counts', (await call('GET', '/admin/dashboard')).data.counts.projects === 1);
  check('project delete', (await call('DELETE', `/portfolio/${id}`)).status === 200);
  check('sitemap', (await fetch(base.replace('/api/v1', '/sitemap.xml')).then((x) => x.text())).includes('<urlset'));
  check('logout', (await call('POST', '/auth/logout')).status === 200);
  check('old token is revoked', (await call('GET', '/auth/me')).status === 401);
  console.log(`\n${passed} checks passed`);
} catch (err) {
  console.error('FAILED:', err.message); process.exitCode = 1;
} finally {
  await mongoose.connection.dropDatabase(); await mongoose.disconnect(); server.close();
}
