'use client';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useState, useEffect } from 'react';
import { Save, RefreshCw } from 'lucide-react';
import toast from 'react-hot-toast';
import adminApi from '@/lib/adminApi';

import { AdminGuard } from '@/components/admin/AdminGuard';

export default function AdminSettingsPage() {
  return <AdminGuard><SettingsContent /></AdminGuard>;
}

function SettingsContent() {
  const qc = useQueryClient();
  const { data: settings, isLoading } = useQuery({
    queryKey: ['admin-settings'],
    queryFn: () => adminApi.get('/api/admin/settings').then((r) => r.data),
  });

  const [form, setForm] = useState<Record<string, unknown>>({});

  useEffect(() => {
    if (settings) setForm(settings);
  }, [settings]);

  const set = (key: string, value: unknown) => setForm((f) => ({ ...f, [key]: value }));

  const handleSave = async () => {
    await adminApi.patch('/api/admin/settings', form);
    toast.success('Settings saved');
    qc.invalidateQueries({ queryKey: ['admin-settings'] });
  };

  if (isLoading) return <div className="text-[#94A3B8] text-sm">Loading...</div>;

  const f = form as {
    maintenanceMode?: boolean;
    allowNewSignups?: boolean;
    freeRequestLimit?: number;
    defaultAiProvider?: string;
    proPriceMonthly?: number;
    teamPriceMonthly?: number;
    announcementActive?: boolean;
    announcementText?: string;
    announcementType?: string;
  };

  return (
    <div className="max-w-2xl space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold text-white">Site Settings</h1>
        <button onClick={handleSave}
          className="flex items-center gap-2 bg-indigo-500 hover:bg-indigo-600 text-white font-medium py-2 px-4 rounded-lg text-sm transition-colors">
          <Save size={14} /> Save all changes
        </button>
      </div>

      {/* System Controls */}
      <Section title="System Controls">
        <Toggle label="Maintenance mode" desc="Shows maintenance page to all users"
          value={!!f.maintenanceMode} onChange={(v) => set('maintenanceMode', v)} />
        <Toggle label="Allow new signups" desc="Disable to stop new registrations"
          value={!!f.allowNewSignups} onChange={(v) => set('allowNewSignups', v)} />
        <NumberField label="Free plan request limit" desc="Monthly AI requests for free users"
          value={f.freeRequestLimit ?? 50} onChange={(v) => set('freeRequestLimit', v)} />
      </Section>

      {/* Pricing */}
      <Section title="Plan Pricing">
        <p className="text-xs text-[#94A3B8] mb-3">
          These prices are displayed on the pricing page. To change actual Stripe billing, update your Stripe products.
        </p>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-xs text-[#94A3B8] mb-1.5">Pro plan price ($/month)</label>
            <div className="flex items-center gap-2">
              <span className="text-[#94A3B8] text-sm">$</span>
              <input type="number" min={0} step={0.01}
                value={f.proPriceMonthly ?? 19}
                onChange={(e) => set('proPriceMonthly', parseFloat(e.target.value))}
                className="flex-1 bg-[#1A1A2E] border border-[#2D2D4E] text-white rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-indigo-500" />
            </div>
          </div>
          <div>
            <label className="block text-xs text-[#94A3B8] mb-1.5">Team plan price ($/month)</label>
            <div className="flex items-center gap-2">
              <span className="text-[#94A3B8] text-sm">$</span>
              <input type="number" min={0} step={0.01}
                value={f.teamPriceMonthly ?? 49}
                onChange={(e) => set('teamPriceMonthly', parseFloat(e.target.value))}
                className="flex-1 bg-[#1A1A2E] border border-[#2D2D4E] text-white rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-indigo-500" />
            </div>
          </div>
        </div>
      </Section>

      {/* AI Config */}
      <Section title="AI Configuration">
        <div>
          <label className="block text-xs text-[#94A3B8] mb-1.5">Default AI provider</label>
          <select value={f.defaultAiProvider || 'anthropic'} onChange={(e) => set('defaultAiProvider', e.target.value)}
            className="bg-[#1A1A2E] border border-[#2D2D4E] text-white rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-indigo-500 w-full" aria-label="AI provider">
            <option value="anthropic">Anthropic (Claude) — Primary</option>
            <option value="groq">Groq (Llama) — Force fallback</option>
          </select>
        </div>
      </Section>

      {/* Announcement */}
      <Section title="Announcement Banner">
        <Toggle label="Show announcement" desc="Displays a banner to all users"
          value={!!f.announcementActive} onChange={(v) => set('announcementActive', v)} />
        <div>
          <label className="block text-xs text-[#94A3B8] mb-1.5">Message</label>
          <textarea value={f.announcementText || ''} onChange={(e) => set('announcementText', e.target.value)}
            className="w-full bg-[#1A1A2E] border border-[#2D2D4E] text-white rounded-lg px-3 py-2 text-sm h-20 resize-none focus:outline-none focus:border-indigo-500"
            placeholder="Announcement text..." />
        </div>
        <div>
          <label className="block text-xs text-[#94A3B8] mb-1.5">Type</label>
          <select value={f.announcementType || 'info'} onChange={(e) => set('announcementType', e.target.value)}
            className="bg-[#1A1A2E] border border-[#2D2D4E] text-white rounded-lg px-3 py-2 text-sm focus:outline-none w-full" aria-label="Announcement type">
            <option value="info">Info (blue)</option>
            <option value="warning">Warning (yellow)</option>
            <option value="success">Success (green)</option>
          </select>
        </div>
      </Section>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="bg-[#0F0F1A] border border-[#1E1E3A] rounded-xl p-5 space-y-4">
      <h2 className="font-semibold text-white text-sm border-b border-[#1E1E3A] pb-3">{title}</h2>
      {children}
    </div>
  );
}

function Toggle({ label, desc, value, onChange }: { label: string; desc: string; value: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex items-center justify-between cursor-pointer">
      <div>
        <p className="text-sm text-white">{label}</p>
        <p className="text-xs text-[#94A3B8]">{desc}</p>
      </div>
      <div onClick={() => onChange(!value)}
        className={`w-10 h-5 rounded-full transition-colors relative ${value ? 'bg-indigo-500' : 'bg-[#2D2D4E]'}`}>
        <div className={`absolute top-0.5 w-4 h-4 rounded-full bg-white transition-transform ${value ? 'translate-x-5' : 'translate-x-0.5'}`} />
      </div>
    </label>
  );
}

function NumberField({ label, desc, value, onChange }: { label: string; desc: string; value: number; onChange: (v: number) => void }) {
  return (
    <div>
      <label className="block text-sm text-white mb-0.5">{label}</label>
      <p className="text-xs text-[#94A3B8] mb-1.5">{desc}</p>
      <input type="number" value={value} onChange={(e) => onChange(parseInt(e.target.value))}
        className="bg-[#1A1A2E] border border-[#2D2D4E] text-white rounded-lg px-3 py-2 text-sm w-32 focus:outline-none focus:border-indigo-500" />
    </div>
  );
}
