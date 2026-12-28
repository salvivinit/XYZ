import { useState } from 'react';
import { api, errorText } from '../../services/api';
import { useSite } from '../../context/SiteContext';
import { useUI } from '../../context/UIContext';
import { Fields } from '../../components/admin/Fields';
import { State } from '../../components/common';
import { settingsTabs } from './config';

function Form({ fields, initial, onSaved }) {
  const { toast } = useUI();
  const [value, setValue] = useState(initial);
  const [busy, setBusy] = useState(false);
  const save = async (e) => {
    e.preventDefault(); setBusy(true);
    try { await api.put('/settings', Object.fromEntries(fields.map((f) => [f.name, value[f.name] ?? (f.type === 'repeater' ? [] : {})]))); toast('Saved'); onSaved(); }
    catch (err) { toast(errorText(err), 'error'); }
    setBusy(false);
  };
  return <form onSubmit={save} className="max-w-3xl space-y-6"><Fields fields={fields} value={value} onChange={setValue} /><button className="btn" disabled={busy}>Save changes</button></form>;
}

export default function Settings() {
  const { site, loading, reload } = useSite();
  const tabs = Object.keys(settingsTabs);
  const [tab, setTab] = useState(tabs[0]);
  const [ready, setReady] = useState(false);
  if (!ready && !loading) setReady(true);
  return (
    <>
      <h1 className="mb-6 text-3xl">Site settings</h1>
      <div className="mb-6 flex flex-wrap gap-2">{tabs.map((t) => <button key={t} onClick={() => setTab(t)} aria-pressed={t === tab} className={`rounded-full border px-4 py-2 text-sm ${t === tab ? 'border-ink bg-ink text-paper' : 'border-line'}`}>{t}</button>)}</div>
      <State loading={!ready}><Form key={tab} fields={settingsTabs[tab]} initial={site} onSaved={reload} /></State>
    </>
  );
}
