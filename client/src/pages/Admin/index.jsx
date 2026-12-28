import { useState } from 'react';
import { Link, NavLink, Route, Routes, useParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { Menu } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useUI } from '../../context/UIContext';
import { useFetch } from '../../hooks/useFetch';
import { errorText } from '../../services/api';
import { Seo, State } from '../../components/common';
import { CaseStudy } from '../Portfolio/ProjectDetail';
import Dashboard from './Dashboard';
import ResourceManager from './ResourceManager';
import Videos from './Videos';
import Inquiries from './Inquiries';
import Settings from './Settings';
import { resources } from './config';

function Login() {
  const { login } = useAuth();
  const [error, setError] = useState('');
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm();
  const submit = async (v) => { setError(''); try { await login(v); } catch (e) { setError(errorText(e)); } };
  return (
    <main className="grid min-h-screen place-items-center p-5">
      <form onSubmit={handleSubmit(submit)} noValidate className="card w-full max-w-sm space-y-4 p-8">
        <h1 className="text-3xl">Admin sign in</h1>
        <label className="block text-sm">Email<input className="input mt-1" type="email" autoComplete="username" {...register('email', { required: 'Enter your email' })} /></label>
        {errors.email && <p className="text-sm text-red-600">{errors.email.message}</p>}
        <label className="block text-sm">Password<input className="input mt-1" type="password" autoComplete="current-password" {...register('password', { required: 'Enter your password' })} /></label>
        {errors.password && <p className="text-sm text-red-600">{errors.password.message}</p>}
        {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
        <button className="btn w-full" disabled={isSubmitting}>{isSubmitting ? 'Signing in…' : 'Sign in'}</button>
        <Link to="/" className="block text-center text-sm underline">Back to website</Link>
      </form>
    </main>
  );
}

function Preview() {
  const { id } = useParams();
  const res = useFetch(`/admin/portfolio/${id}`);
  return (
    <div>
      <p className="fixed inset-x-0 top-0 z-40 bg-accent p-2 text-center text-sm text-white">Preview ({res.data?.status}). Visitors cannot see drafts.</p>
      <State {...res}>{res.data && <CaseStudy p={res.data} />}</State>
    </div>
  );
}

export default function Admin() {
  const { admin, ready, logout } = useAuth();
  const { toggleTheme } = useUI();
  const [open, setOpen] = useState(false);
  if (!ready) return <p className="p-10" role="status">Loading…</p>;
  if (!admin) return <><Seo title="Admin" noindex /><Login /></>;
  const links = [['', 'Overview'], ['videos', 'Videos'], ['inquiries', 'Inquiries'], ...Object.entries(resources).map(([k, v]) => [k, v.label]), ...(admin.role === 'admin' ? [['settings', 'Site settings']] : [])];
  return (
    <div className="min-h-screen md:grid md:grid-cols-[230px_1fr]">
      <Seo title="Admin" noindex />
      <aside className="border-b border-line p-4 md:border-b-0 md:border-r">
        <div className="flex items-center justify-between"><b className="font-display text-xl">Dashboard</b><button className="p-2 md:hidden" aria-label="Menu" aria-expanded={open} onClick={() => setOpen(!open)}><Menu /></button></div>
        <div className={`${open ? 'block' : 'hidden'} md:block`}>
          <nav className="mt-4 flex flex-col" aria-label="Admin">
            {links.map(([to, label]) => <NavLink key={to} to={`/admin/${to}`} end onClick={() => setOpen(false)} className={({ isActive }) => `rounded-lg px-3 py-2 text-sm ${isActive ? 'bg-ink text-paper' : 'hover:bg-line'}`}>{label}</NavLink>)}
          </nav>
          <div className="mt-6 space-y-2 border-t border-line pt-4 text-sm">
            <p className="truncate text-muted">{admin.email} ({admin.role})</p>
            <a href="/" target="_blank" rel="noreferrer" className="block underline">View website</a>
            <button className="block underline" onClick={toggleTheme}>Toggle theme</button>
            <button className="block underline" onClick={logout}>Sign out</button>
          </div>
        </div>
      </aside>
      <main className="min-w-0 p-5 md:p-8">
        <Routes>
          <Route index element={<Dashboard />} />
          <Route path="videos" element={<Videos />} />
          <Route path="inquiries" element={<Inquiries />} />
          {Object.entries(resources).map(([name, config]) => <Route key={name} path={name} element={<ResourceManager key={name} name={name} config={config} />} />)}
          {admin.role === 'admin' && <Route path="settings" element={<Settings />} />}
          <Route path="preview/:id" element={<Preview />} />
          <Route path="*" element={<p>Page not found. <Link to="/admin" className="underline">Back to overview</Link></p>} />
        </Routes>
      </main>
    </div>
  );
}
