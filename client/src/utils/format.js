// Cloudinary delivers resized, modern-format images when asked through the URL.
export const img = (url, width = 800) =>
  url?.includes('res.cloudinary.com') && url.includes('/upload/') ? url.replace('/upload/', `/upload/f_auto,q_auto,c_limit,w_${width}/`) : url;
export const srcSet = (url) => (url?.includes('res.cloudinary.com') ? [400, 800, 1200].map((w) => `${img(url, w)} ${w}w`).join(', ') : undefined);
export const date = (d) => (d ? new Date(d).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }) : '');
export const safeHref = (url) => (/^(https?:|mailto:|tel:|\/)/i.test(url || '') ? url : '#');
export const poster = (v) => v?.thumbnail || undefined;
