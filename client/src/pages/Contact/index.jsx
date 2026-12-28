import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { ExternalLink, PageHead, Seo } from '../../components/common';
import { useSite } from '../../context/SiteContext';
import { useUI } from '../../context/UIContext';
import { useFetch } from '../../hooks/useFetch';
import { api, errorText } from '../../services/api';

const Field = ({ label, error, children, wide }) => (
  <label className={`block text-sm ${wide ? 'sm:col-span-2' : ''}`}><span className="mb-1.5 block font-medium">{label}</span>{children}{error && <span role="alert" className="mt-1 block text-red-600">{error.message}</span>}</label>
);

export default function Contact() {
  const { site } = useSite();
  const { toast } = useUI();
  const [params] = useSearchParams();
  const services = useFetch('/services', { limit: 50 });
  const [result, setResult] = useState(null);
  const preset = params.get('service');
  const { register, handleSubmit, reset, setError, formState: { errors, isSubmitting } } = useForm({ defaultValues: { services: preset ? [preset] : [], contactMethod: 'email' } });
  const c = site.contact || {};
  const whatsapp = (c.whatsapp || '').replace(/\D/g, '');

  const submit = async (values) => {
    setResult(null);
    try {
      const { data } = await api.post('/inquiries', { ...values, services: [values.services].flat().filter(Boolean) });
      setResult({ ok: true, text: data.message }); toast(data.message); reset();
    } catch (e) {
      Object.entries(e.response?.data?.details || {}).forEach(([k, message]) => setError(k, { message }));
      setResult({ ok: false, text: errorText(e) }); toast(errorText(e), 'error');
    }
  };

  return (
    <>
      <Seo title="Contact" description="Tell us about your product and campaign." />
      <PageHead eyebrow="Contact" title="Tell us about your product" />
      <section className="wrap grid gap-12 pb-24 lg:grid-cols-[2fr_1fr]">
        <form onSubmit={handleSubmit(submit)} noValidate className="grid gap-5 sm:grid-cols-2">
          <Field label="Full name *" error={errors.fullName}><input className="input" autoComplete="name" {...register('fullName', { required: 'Full name is required' })} /></Field>
          <Field label="Company name"><input className="input" autoComplete="organization" {...register('company')} /></Field>
          <Field label="Email *" error={errors.email}><input className="input" type="email" autoComplete="email" {...register('email', { required: 'Email is required', pattern: { value: /^\S+@\S+\.\S+$/, message: 'Enter a valid email' } })} /></Field>
          <Field label="Phone number" error={errors.phone}><input className="input" type="tel" autoComplete="tel" {...register('phone', { pattern: { value: /^[+\d][\d\s()-]{6,20}$/, message: 'Enter a valid phone number' } })} /></Field>
          <Field label="Website" error={errors.website}><input className="input" type="url" placeholder="https://" {...register('website', { pattern: { value: /^https?:\/\/\S+\.\S+/, message: 'Start with http:// or https://' } })} /></Field>
          <Field label="Estimated budget"><select className="input" {...register('budget')}><option value="">Select</option>{['Under $1,000', '$1,000–$5,000', '$5,000–$15,000', 'Over $15,000', 'Not sure yet'].map((b) => <option key={b}>{b}</option>)}</select></Field>
          <fieldset className="sm:col-span-2"><legend className="mb-2 text-sm font-medium">Required services</legend>
            <div className="flex flex-wrap gap-2">{services.data?.items?.map((s) => <label key={s._id} className="cursor-pointer rounded-full border border-line px-4 py-2 text-sm has-[:checked]:border-ink has-[:checked]:bg-ink has-[:checked]:text-paper"><input type="checkbox" value={s.title} className="sr-only" {...register('services')} />{s.title}</label>)}</div>
          </fieldset>
          <Field wide label="Project details *" error={errors.details}><textarea className="input" rows="6" {...register('details', { required: 'Tell us about the project', minLength: { value: 10, message: 'At least 10 characters' } })} /></Field>
          <Field wide label="Preferred contact method"><select className="input" {...register('contactMethod')}><option value="email">Email</option><option value="phone">Phone</option><option value="whatsapp">WhatsApp</option></select></Field>
          <input type="text" tabIndex={-1} autoComplete="off" aria-hidden="true" className="absolute -left-[9999px]" {...register('fax')} />
          <div className="sm:col-span-2">
            <button className="btn" disabled={isSubmitting}>{isSubmitting ? 'Sending…' : 'Send inquiry'}</button>
            {result && <p role="status" className={`mt-4 ${result.ok ? 'text-green-600' : 'text-red-600'}`}>{result.text}</p>}
          </div>
        </form>
        <aside className="space-y-4">
          {c.email && <p><a href={`mailto:${c.email}`} className="underline">{c.email}</a></p>}
          {c.phone && <p>{c.phone}</p>}
          {c.address && <p className="text-muted">{c.address}</p>}
          {whatsapp && <ExternalLink url={`https://wa.me/${whatsapp}`} className="btn-ghost">Message on WhatsApp</ExternalLink>}
          {c.mapEmbedUrl?.startsWith('https://www.google.com/maps') && <iframe title="Our location" src={c.mapEmbedUrl} loading="lazy" referrerPolicy="no-referrer-when-downgrade" className="h-72 w-full rounded-2xl border border-line" />}
        </aside>
      </section>
    </>
  );
}
