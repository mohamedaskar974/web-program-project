import { useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Download,
  Lock,
  Plus,
  Share2,
  Smartphone,
  Sparkles,
  Trash2,
  Upload,
  Users,
} from 'lucide-react';
import type { CurrencyCode, WalletSettings } from '../types/wallet';
import {
  clearAllData,
  createProfile,
  deleteProfile,
  exportAllData,
  getActiveProfile,
  getProfiles,
  importAllData,
  seedSampleMonth,
  switchProfile,
} from '../db/database';

interface SettingsModalProps {
  open: boolean;
  settings: WalletSettings;
  onClose: () => void;
  onUpdateSettings: (patch: Partial<WalletSettings>) => Promise<void>;
}

const CURRENCIES: { code: CurrencyCode; label: string }[] = [
  { code: 'INR', label: '₹ INR' },
  { code: 'USD', label: '$ USD' },
  { code: 'EUR', label: '€ EUR' },
  { code: 'GBP', label: '£ GBP' },
  { code: 'AED', label: 'AED' },
];

export function SettingsModal({
  open,
  settings,
  onClose,
  onUpdateSettings,
}: SettingsModalProps) {
  const [pinDraft, setPinDraft] = useState(settings.pinCode ?? '');
  const [nameDraft, setNameDraft] = useState(settings.userName ?? 'My Wallet');
  const [statusMsg, setStatusMsg] = useState('');
  const [newProfileName, setNewProfileName] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleSaveName = async () => {
    const clean = nameDraft.trim() || 'My Wallet';
    await onUpdateSettings({ userName: clean });
    setStatusMsg('Wallet name updated.');
  };

  const profiles = getProfiles();
  const activeProfile = getActiveProfile();
  const isLocalPrivateUrl =
    typeof window !== 'undefined' &&
    /^(localhost|127\.0\.0\.1|192\.168\.|10\.|172\.(1[6-9]|2\d|3[01])\.)/.test(
      window.location.hostname
    );

  const handleShareLink = async () => {
    const shareUrl = window.location.href;
    try {
      if (navigator.share) {
        await navigator.share({
          title: 'PulseVault — Personal Salary & Wallet Monitor',
          text: 'Track your monthly salary, bills, and savings privately on your own phone.',
          url: shareUrl,
        });
        setStatusMsg('Share sheet opened.');
        return;
      }
      await navigator.clipboard.writeText(shareUrl);
      setStatusMsg('App link copied to clipboard!');
    } catch {
      setStatusMsg(`Copy this link: ${shareUrl}`);
    }
  };

  const handleCreateProfile = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newProfileName.trim()) return;
    createProfile(newProfileName.trim());
    setNewProfileName('');
    window.location.reload();
  };

  const handleExport = async () => {
    const json = await exportAllData();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `pulsevault-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setStatusMsg('Backup downloaded to your device.');
  };

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      await importAllData(text);
      setStatusMsg('Backup restored into local app storage!');
    } catch {
      setStatusMsg('Invalid backup file selected.');
    }
  };

  const handleSavePin = async () => {
    const clean = pinDraft.replace(/\D/g, '').slice(0, 4);
    if (clean.length === 0) {
      await onUpdateSettings({ pinCode: null });
      setStatusMsg('PIN lock disabled.');
    } else if (clean.length === 4) {
      await onUpdateSettings({ pinCode: clean });
      setStatusMsg('4-digit local PIN lock enabled!');
    } else {
      setStatusMsg('Enter 4 digits or leave empty to disable.');
    }
  };

  const handleSplitChange = async (needs: number, wants: number) => {
    const clampedNeeds = Math.max(10, Math.min(80, needs));
    const clampedWants = Math.max(5, Math.min(90 - clampedNeeds, wants));
    const savings = Math.max(5, 100 - clampedNeeds - clampedWants);
    await onUpdateSettings({
      splitNeeds: clampedNeeds,
      splitWants: clampedWants,
      splitSavings: savings,
    });
  };

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/75 backdrop-blur-sm"
          />

          <motion.div
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', damping: 28, stiffness: 320 }}
            className="glass-card relative z-10 max-h-[90vh] w-full max-w-lg overflow-y-auto overscroll-contain rounded-t-3xl border-t border-white/15 p-5 pb-8 sm:rounded-3xl"
          >
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h2 className="font-display text-lg font-bold text-white">App Settings</h2>
                <p className="text-xs text-[#94A3B8]">
                  Everything is saved privately on your phone
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="cursor-pointer rounded-full bg-white/5 px-3 py-1.5 text-xs font-semibold text-[#CBD5E1] hover:text-white"
              >
                Close
              </button>
            </div>

            {statusMsg && (
              <div className="mb-4 rounded-2xl border border-[#2DD4BF]/30 bg-[#2DD4BF]/10 px-3.5 py-2 text-xs text-[#2DD4BF]">
                {statusMsg}
              </div>
            )}

            <div className="space-y-4">
              {/* Editable Wallet Name */}
              <div className="rounded-2xl border border-white/8 bg-white/[0.03] p-4">
                <p className="text-xs font-semibold text-white">Your Wallet Name</p>
                <div className="mt-2 flex gap-2">
                  <input
                    type="text"
                    value={nameDraft}
                    onChange={(e) => setNameDraft(e.target.value)}
                    placeholder="e.g., Askar's Wallet"
                    className="flex-1 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-xs text-white outline-none focus:border-[#2DD4BF]/50"
                  />
                  <button
                    type="button"
                    onClick={() => void handleSaveName()}
                    className="teal-cta cursor-pointer rounded-xl px-4 py-2 text-xs font-bold"
                  >
                    Save
                  </button>
                </div>
              </div>

              {/* Separate Per-User In-App Database Profiles */}
              <div className="rounded-2xl border border-white/8 bg-white/[0.03] p-4">
                <div className="flex items-center gap-2 text-xs font-semibold text-white">
                  <Users className="h-3.5 w-3.5 text-[#2DD4BF]" />
                  <span>Separate Accounts on This Phone</span>
                </div>
                <p className="mt-1 text-[11px] text-[#94A3B8]">
                  Each phone gets its own private storage automatically. You can also add separate
                  accounts here for family or business.
                </p>
                <div className="mt-2.5 space-y-1.5">
                  {profiles.map((p) => {
                    const isCurrent = p.id === activeProfile.id;
                    return (
                      <div
                        key={p.id}
                        className={`flex items-center justify-between rounded-xl border px-3 py-2 text-xs ${
                          isCurrent
                            ? 'border-[#2DD4BF]/50 bg-[#2DD4BF]/10 text-white'
                            : 'border-white/8 bg-white/[0.02] text-[#CBD5E1]'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => {
                            if (!isCurrent) switchProfile(p.id);
                          }}
                          className="flex-1 cursor-pointer text-left font-semibold"
                        >
                          {p.name} {isCurrent ? '• Active' : ''}
                        </button>
                        {p.id !== 'default' && (
                          <button
                            type="button"
                            onClick={() => void deleteProfile(p.id)}
                            aria-label={`Delete ${p.name}`}
                            className="cursor-pointer rounded-lg p-1 text-[#64748B] hover:text-rose-400"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
                <form onSubmit={handleCreateProfile} className="mt-2.5 flex gap-2">
                  <input
                    type="text"
                    value={newProfileName}
                    onChange={(e) => setNewProfileName(e.target.value)}
                    placeholder="New wallet name (e.g., Partner, Business)"
                    className="flex-1 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs text-white outline-none focus:border-[#2DD4BF]/50"
                  />
                  <button
                    type="submit"
                    className="inline-flex cursor-pointer items-center gap-1 rounded-xl bg-white/10 px-3 py-1.5 text-xs font-semibold text-[#2DD4BF] hover:bg-[#2DD4BF]/20"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Add
                  </button>
                </form>
              </div>

              {/* Share App Link */}
              <div className="rounded-2xl border border-[#F59E0B]/25 bg-[#F59E0B]/[0.06] p-4">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs font-semibold text-[#FBBF24]">
                    <Share2 className="h-3.5 w-3.5" />
                    <span>Share With Other Users</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleShareLink()}
                    className="teal-cta cursor-pointer rounded-full px-3 py-1 text-[11px] font-bold"
                  >
                    Share Link
                  </button>
                </div>
                <p className="mt-1.5 text-[11px] leading-relaxed text-[#CBD5E1]">
                  {isLocalPrivateUrl
                    ? 'You are currently previewing on a private local address. Other people outside your Wi-Fi cannot open a local IP — host the static "dist" folder on Netlify Drop, Cloudflare Pages, or GitHub Pages (zero cloud DB) to get a public https:// link anyone can open.'
                    : 'Anyone opening this link gets their own private database inside their phone — zero shared or cloud database.'}
                </p>
              </div>

              {/* Currency */}
              <div className="rounded-2xl border border-white/8 bg-white/[0.03] p-4">
                <p className="text-xs font-semibold text-white">Choose Money Type (₹ / $)</p>
                <div className="mt-2.5 flex flex-wrap gap-2">
                  {CURRENCIES.map((c) => (
                    <button
                      key={c.code}
                      type="button"
                      onClick={() => onUpdateSettings({ currency: c.code })}
                      className={`cursor-pointer rounded-full border px-3 py-1.5 text-xs font-semibold ${
                        settings.currency === c.code
                          ? 'teal-cta border-transparent'
                          : 'border-white/10 bg-white/[0.04] text-[#94A3B8]'
                      }`}
                    >
                      {c.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Salary Split Rule */}
              <div className="rounded-2xl border border-white/8 bg-white/[0.03] p-4">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-semibold text-white">How Salary Is Divided</p>
                  <span className="text-xs font-bold text-[#2DD4BF]">
                    {settings.splitNeeds}% Needs / {settings.splitWants}% Extra / {settings.splitSavings}% Save
                  </span>
                </div>
                <div className="mt-3 space-y-2.5">
                  <div>
                    <div className="flex justify-between text-[11px] text-[#94A3B8]">
                      <span>Daily Needs</span>
                      <span>{settings.splitNeeds}%</span>
                    </div>
                    <input
                      type="range"
                      min={20}
                      max={75}
                      step={5}
                      value={settings.splitNeeds}
                      onChange={(e) => handleSplitChange(Number(e.target.value), settings.splitWants)}
                      className="w-full accent-[#2DD4BF]"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between text-[11px] text-[#94A3B8]">
                      <span>Extra Spending</span>
                      <span>{settings.splitWants}%</span>
                    </div>
                    <input
                      type="range"
                      min={5}
                      max={60}
                      step={5}
                      value={settings.splitWants}
                      onChange={(e) => handleSplitChange(settings.splitNeeds, Number(e.target.value))}
                      className="w-full accent-[#F59E0B]"
                    />
                  </div>
                </div>
              </div>

              {/* Privacy PIN Lock */}
              <div className="rounded-2xl border border-white/8 bg-white/[0.03] p-4">
                <div className="flex items-center gap-2 text-xs font-semibold text-white">
                  <Lock className="h-3.5 w-3.5 text-[#2DD4BF]" />
                  <span>4-Digit App Lock PIN</span>
                </div>
                <div className="mt-2.5 flex gap-2">
                  <input
                    type="password"
                    inputMode="numeric"
                    maxLength={4}
                    value={pinDraft}
                    onChange={(e) => setPinDraft(e.target.value.replace(/\D/g, '').slice(0, 4))}
                    placeholder="4 digits (blank = off)"
                    className="flex-1 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-xs text-white outline-none"
                  />
                  <button
                    type="button"
                    onClick={handleSavePin}
                    className="cursor-pointer rounded-xl bg-white/10 px-4 py-2 text-xs font-semibold text-white hover:bg-[#2DD4BF]/20 hover:text-[#2DD4BF]"
                  >
                    Save PIN
                  </button>
                </div>
              </div>

              {/* Install on iOS & Android */}
              <div className="rounded-2xl border border-[#2DD4BF]/20 bg-[#2DD4BF]/[0.05] p-4">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#2DD4BF]">
                  <Smartphone className="h-4 w-4" />
                  <span>Add App Icon to Phone Home Screen</span>
                </div>
                <ul className="mt-2 space-y-1 text-[11px] leading-relaxed text-[#CBD5E1]">
                  <li>
                    <strong className="text-white">iPhone / iPad (Safari):</strong> Tap{' '}
                    <span className="text-white">Share</span> →{' '}
                    <span className="text-white">Add to Home Screen</span>.
                  </li>
                  <li>
                    <strong className="text-white">Android (Chrome):</strong> Tap{' '}
                    <span className="text-white">⋮ Menu</span> →{' '}
                    <span className="text-white">Install App</span> or{' '}
                    <span className="text-white">Add to Home Screen</span>.
                  </li>
                </ul>
              </div>

              {/* Local Data Backup & Demo Controls */}
              <div className="rounded-2xl border border-white/8 bg-white/[0.03] p-4">
                <p className="text-xs font-semibold text-white">Backup &amp; Reset Data</p>
                <div className="mt-2.5 grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={handleExport}
                    className="flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.04] py-2 text-xs font-medium text-white hover:bg-white/10"
                  >
                    <Download className="h-3.5 w-3.5 text-[#2DD4BF]" />
                    Save Backup File
                  </button>

                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.04] py-2 text-xs font-medium text-white hover:bg-white/10"
                  >
                    <Upload className="h-3.5 w-3.5 text-[#F59E0B]" />
                    Load Backup File
                  </button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="application/json"
                    onChange={handleImport}
                    className="hidden"
                  />

                  <button
                    type="button"
                    onClick={async () => {
                      await seedSampleMonth(settings.currency === 'INR' ? 1 : 0.05);
                      setStatusMsg('Example salary month loaded.');
                    }}
                    className="flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.04] py-2 text-xs font-medium text-[#CBD5E1] hover:bg-white/10"
                  >
                    <Sparkles className="h-3.5 w-3.5 text-[#2DD4BF]" />
                    Load Example Month
                  </button>

                  <button
                    type="button"
                    onClick={async () => {
                      await clearAllData();
                      setStatusMsg('All saved data cleared.');
                    }}
                    className="flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-rose-500/25 bg-rose-500/10 py-2 text-xs font-medium text-rose-300 hover:bg-rose-500/20"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Clear All Data
                  </button>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
