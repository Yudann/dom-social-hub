"use client";

import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import {
  Check,
  ChevronRight,
  CircleHelp,
  ClipboardList,
  LogIn,
  Pencil,
  Phone,
  Settings,
  UserRound,
  X,
} from "lucide-react";
import CustomerBottomNav from "@/components/customer/CustomerBottomNav";

const PROFILE_STORAGE_KEY = "hardi-customer-profile";

type CustomerProfile = {
  name: string;
  phone: string;
};

const DEFAULT_PROFILE: CustomerProfile = { name: "Tamu hardi", phone: "" };

const links = [
  ["Pesanan Saya", "/orders", ClipboardList],
  ["Pengaturan", "/account/settings", Settings],
  ["Bantuan", "/account/help", CircleHelp],
] as const;

export default function AccountPage() {
  const [profile, setProfile] = useState<CustomerProfile>(DEFAULT_PROFILE);
  const [draft, setDraft] = useState<CustomerProfile>(DEFAULT_PROFILE);
  const [isReady, setIsReady] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    const restoreProfile = () => {
      try {
        const saved = window.localStorage.getItem(PROFILE_STORAGE_KEY);
        if (saved) {
          const parsed: unknown = JSON.parse(saved);
          if (parsed && typeof parsed === "object") {
            const value = parsed as Partial<CustomerProfile>;
            const nextProfile = {
              name: typeof value.name === "string" && value.name.trim() ? value.name : DEFAULT_PROFILE.name,
              phone: typeof value.phone === "string" ? value.phone : "",
            };
            setProfile(nextProfile);
            setDraft(nextProfile);
          }
        }
      } catch {
        // If browser storage is unavailable or malformed, the guest profile remains editable in memory.
      } finally {
        setIsReady(true);
      }
    };

    const timer = window.setTimeout(restoreProfile, 0);
    return () => window.clearTimeout(timer);
  }, []);

  function beginEditing() {
    setDraft({
      ...profile,
      name: profile.name === DEFAULT_PROFILE.name ? "" : profile.name,
    });
    setError("");
    setNotice("");
    setIsEditing(true);
  }

  function cancelEditing() {
    setDraft(profile);
    setError("");
    setIsEditing(false);
  }

  function saveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const name = draft.name.trim();
    const phone = draft.phone.trim();

    if (!name) {
      setError("Nama tidak boleh kosong.");
      return;
    }
    if (phone && !/^\+?[\d\s().-]{8,18}$/.test(phone)) {
      setError("Masukkan nomor telepon yang valid, misalnya 081234567890.");
      return;
    }

    const nextProfile = { name, phone };
    setProfile(nextProfile);
    setDraft(nextProfile);
    setError("");
    setIsEditing(false);
    setNotice("Profil berhasil disimpan di perangkat ini.");
    try {
      window.localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(nextProfile));
    } catch {
      setNotice("Profil diperbarui untuk sesi ini, tetapi browser tidak mengizinkan penyimpanan lokal.");
    }
  }

  const initials = profile.name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");

  return (
    <main className="min-h-screen bg-brand-cream px-5 pb-32 pt-8">
      <div className="mx-auto max-w-2xl">
        <div className="flex items-center justify-between">
          <h1 className="text-3xl font-bold tracking-[-0.04em] text-brand-dark">Akun</h1>
          <Settings aria-hidden="true" className="size-5 text-brand-dark" />
        </div>

        <section className="mt-7 rounded-3xl bg-white p-5 shadow-sm ring-1 ring-black/5 sm:p-6" aria-label="Profil pelanggan">
          <div className="flex items-center gap-4">
            <div className="flex size-16 shrink-0 items-center justify-center rounded-full bg-brand-green text-xl font-bold text-white" aria-hidden="true">
              {isReady && initials ? initials : <UserRound className="size-8" />}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-base font-bold text-brand-dark">{isReady ? profile.name : "Memuat profil…"}</p>
              <div className="mt-1 flex items-center gap-1.5 text-sm text-neutral-500">
                <Phone className="size-3.5 shrink-0" aria-hidden="true" />
                <span className="truncate">{profile.phone || "Tambahkan nomor WhatsApp"}</span>
              </div>
            </div>
            {!isEditing && (
              <button
                type="button"
                onClick={beginEditing}
                className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-full bg-brand-mint px-4 text-sm font-bold text-brand-green transition-colors hover:bg-brand-green/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-green focus-visible:ring-offset-2"
                aria-label="Edit profil"
              >
                <Pencil className="size-4" aria-hidden="true" />
                <span className="hidden sm:inline">Edit</span>
              </button>
            )}
          </div>

          {notice && !isEditing && (
            <p className="mt-4 rounded-2xl bg-brand-mint px-4 py-3 text-sm text-brand-green" role="status">{notice}</p>
          )}

          {isEditing && (
            <form className="mt-6 border-t border-black/5 pt-5" onSubmit={saveProfile}>
              <div>
                <label htmlFor="profile-name" className="mb-2 block text-sm font-semibold text-brand-dark">Nama</label>
                <input
                  id="profile-name"
                  name="name"
                  type="text"
                  autoComplete="name"
                  maxLength={80}
                  required
                  value={draft.name}
                  onChange={(event) => setDraft((current) => ({ ...current, name: event.target.value }))}
                  placeholder="Nama kamu"
                  className="min-h-12 w-full rounded-2xl border border-neutral-200 bg-white px-4 text-base text-brand-dark outline-none transition focus:border-brand-green focus:ring-2 focus:ring-brand-green/15"
                />
              </div>
              <div className="mt-4">
                <label htmlFor="profile-phone" className="mb-2 block text-sm font-semibold text-brand-dark">Nomor WhatsApp <span className="font-normal text-neutral-500">(opsional)</span></label>
                <input
                  id="profile-phone"
                  name="tel"
                  type="tel"
                  inputMode="tel"
                  autoComplete="tel"
                  maxLength={18}
                  value={draft.phone}
                  onChange={(event) => setDraft((current) => ({ ...current, phone: event.target.value }))}
                  placeholder="0812 3456 7890"
                  aria-describedby="profile-phone-note"
                  className="min-h-12 w-full rounded-2xl border border-neutral-200 bg-white px-4 text-base text-brand-dark outline-none transition focus:border-brand-green focus:ring-2 focus:ring-brand-green/15"
                />
                <p id="profile-phone-note" className="mt-2 text-xs leading-5 text-neutral-500">
                  Disimpan di browser ini untuk kebutuhan kontak nanti. Belum ada pesan promo yang dikirim.
                </p>
              </div>
              {error && <p className="mt-3 text-sm text-red-700" role="alert">{error}</p>}
              <div className="mt-5 grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={cancelEditing}
                  className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full border border-neutral-200 px-4 text-sm font-bold text-neutral-700 transition hover:bg-neutral-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-green focus-visible:ring-offset-2"
                >
                  <X className="size-4" aria-hidden="true" /> Batal
                </button>
                <button
                  type="submit"
                  className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-brand-green px-4 text-sm font-bold text-white shadow-sm transition hover:bg-brand-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-green focus-visible:ring-offset-2"
                >
                  <Check className="size-4" aria-hidden="true" /> Simpan
                </button>
              </div>
            </form>
          )}
        </section>

        <div className="mt-6 divide-y divide-black/5 rounded-3xl bg-white px-5 shadow-sm ring-1 ring-black/5">
          {links.map(([label, href, Icon]) => (
            <Link key={label} href={href} className="flex min-h-14 items-center gap-4 py-4 text-sm font-semibold text-brand-dark">
              <Icon className="size-5 text-brand-green" aria-hidden="true" />
              <span className="flex-1">{label}</span>
              <ChevronRight className="size-4 text-neutral-400" aria-hidden="true" />
            </Link>
          ))}
        </div>
        <Link href="/login" className="mt-6 flex min-h-12 items-center justify-center gap-2 rounded-full border border-brand-green bg-transparent py-3 text-sm font-bold text-brand-green transition hover:bg-brand-mint">
          <LogIn className="size-4" aria-hidden="true" /> Masuk sebagai Staff
        </Link>
      </div>
      <CustomerBottomNav />
    </main>
  );
}
