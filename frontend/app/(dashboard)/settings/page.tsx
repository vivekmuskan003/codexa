'use client';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Loader2, Key, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { useUserStore } from '@/store/userStore';
import api from '@/lib/axios';

export default function SettingsPage() {
  const { user, updateUser } = useUserStore();
  const [activeTab, setActiveTab] = useState<'profile' | 'preferences' | 'api' | 'danger'>('profile');
  const [loading, setLoading] = useState(false);
  const [apiKey, setApiKey] = useState<string | null>(null);

  const { register, handleSubmit } = useForm({ defaultValues: { name: user?.name || '', email: user?.email || '' } });

  const onSaveProfile = async (data: { name: string; email: string }) => {
    setLoading(true);
    try {
      await api.patch('/api/user/profile', data);
      updateUser({ name: data.name, email: data.email });
      toast.success('Profile updated');
    } catch { toast.error('Failed to update profile'); }
    finally { setLoading(false); }
  };

  const handleGenerateApiKey = async () => {
    if (!confirm('Generate a new API key? Your old key will stop working.')) return;
    try {
      const res = await api.post('/api/user/api-key');
      setApiKey(res.data.apiKey);
      toast.success('New API key generated — save it now!');
    } catch { toast.error('Failed to generate API key'); }
  };

  const handleDeleteAccount = async () => {
    const confirm1 = prompt('Type DELETE to confirm account deletion:');
    if (confirm1 !== 'DELETE') return;
    try {
      await api.delete('/api/user/account', { data: { confirmation: 'DELETE' } });
      toast.success('Account deleted');
      window.location.href = '/';
    } catch { toast.error('Failed to delete account'); }
  };

  const tabs = [
    { key: 'profile', label: 'Profile' },
    { key: 'preferences', label: 'Preferences' },
    { key: 'api', label: 'API Access' },
    { key: 'danger', label: 'Danger Zone' },
  ] as const;

  return (
    <div className="max-w-2xl mx-auto">
      <h1 className="text-2xl font-bold mb-6">Settings</h1>

      <div className="flex gap-1 mb-6 bg-card rounded-lg p-1 border border-border">
        {tabs.map((tab) => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            className={`flex-1 py-2 rounded-md text-sm font-medium transition-colors ${activeTab === tab.key ? 'bg-primary text-white' : 'text-text-secondary hover:text-text-primary'}`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === 'profile' && (
        <div className="glass-card p-6 space-y-4">
          <h2 className="font-semibold">Profile</h2>
          <form onSubmit={handleSubmit(onSaveProfile)} className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-1.5">Display name</label>
              <input className="input-field" {...register('name')} />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1.5">Email</label>
              <input type="email" className="input-field" {...register('email')} />
            </div>
            <button type="submit" disabled={loading} className="btn-primary flex items-center gap-2">
              {loading && <Loader2 size={14} className="animate-spin" />}
              Save changes
            </button>
          </form>
        </div>
      )}

      {activeTab === 'preferences' && (
        <div className="glass-card p-6">
          <h2 className="font-semibold mb-4">Preferences</h2>
          <p className="text-text-secondary text-sm">Preferences are saved automatically in your browser.</p>
        </div>
      )}

      {activeTab === 'api' && (
        <div className="glass-card p-6 space-y-4">
          <h2 className="font-semibold">API Access</h2>
          {user?.plan === 'FREE' ? (
            <div className="p-4 bg-primary/10 rounded-lg border border-primary/20">
              <p className="text-sm text-primary font-medium">Pro feature</p>
              <p className="text-xs text-text-secondary mt-1">API key access requires a Pro or Team plan.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {apiKey ? (
                <div className="p-3 bg-background rounded-lg border border-success/30">
                  <p className="text-xs text-success mb-1">Save this key — it won&apos;t be shown again</p>
                  <code className="text-sm font-mono text-text-primary break-all">{apiKey}</code>
                </div>
              ) : (
                <p className="text-text-secondary text-sm">Generate an API key to use Codexa programmatically.</p>
              )}
              <button onClick={handleGenerateApiKey} className="btn-secondary flex items-center gap-2 text-sm">
                <Key size={14} />
                {apiKey ? 'Regenerate API key' : 'Generate API key'}
              </button>
            </div>
          )}
        </div>
      )}

      {activeTab === 'danger' && (
        <div className="glass-card p-6 space-y-4 border-danger/30">
          <h2 className="font-semibold text-danger">Danger Zone</h2>
          <div className="p-4 border border-danger/30 rounded-lg">
            <p className="font-medium text-sm mb-1">Delete account</p>
            <p className="text-text-secondary text-xs mb-3">This is permanent and cannot be undone. All your data will be deleted.</p>
            <button onClick={handleDeleteAccount} className="flex items-center gap-2 text-sm text-danger hover:bg-danger/10 px-3 py-1.5 rounded-lg transition-colors border border-danger/30">
              <Trash2 size={14} />
              Delete my account
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
