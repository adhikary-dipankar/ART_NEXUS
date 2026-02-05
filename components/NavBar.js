'use client';
import { useEffect, useState } from 'react';
import { Compass, Vault, UploadCloud, Flame, Tags, Info, Mail, Menu, X, User, Settings } from 'lucide-react';
import { getSupabaseClient } from '@/lib/supabaseClient';
import Link from 'next/link';

export default function NavBar() {
  const [open, setOpen] = useState(false);
  const [session, setSession] = useState(null);
  const supabase = getSupabaseClient();
  const toggleAccent = () => {
    const r = document.documentElement;
    const current = getComputedStyle(r).getPropertyValue('--accent').trim();
    r.style.setProperty('--accent', current === 'var(--neon-green)' ? 'var(--neon-pink)' : 'var(--neon-green)');
  };
  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      const s = data.session;
      if (typeof window !== 'undefined' && s && !localStorage.getItem('setupDone') && !localStorage.getItem('setupPrompted')) {
        localStorage.setItem('setupPrompted', 'true');
        window.location.href = '/settings';
      }
    });
    const { data: listener } = supabase.auth.onAuthStateChange((_e, s) => {
      setSession(s);
      if (typeof window !== 'undefined' && s && !localStorage.getItem('setupDone') && !localStorage.getItem('setupPrompted')) {
        localStorage.setItem('setupPrompted', 'true');
        window.location.href = '/settings';
      }
    });
    return () => listener?.subscription?.unsubscribe();
  }, []);
  const login = async () => {
    if (!supabase) return;
    const redirectTo = typeof window !== 'undefined' ? window.location.origin : undefined;
    await supabase.auth.signInWithOAuth({ provider: 'google', options: { redirectTo } });
  };
  const logout = async () => {
    if (!supabase) return;
    await supabase.auth.signOut();
  };
  return (
    <div className="hud glass neon-rail">
      <div className="hud-inner container">
        <div className="brand" style={{ flex: 1 }}>
          <Link href="/" className="brand-link"><span className="brand-glow">ART_NEXUS</span></Link>
        </div>
        <div className="nav-actions desktop-nav">
          <Link className="btn" href="/"><Compass size={14} /> Explore</Link>
          <Link className="btn" href="/vault"><Vault size={14} /> Vault</Link>
          <Link className="btn" href="/upload" style={{ fontWeight: 700 }}><UploadCloud size={14} /> Upload</Link>
          <Link className="btn" href="/trending"><Flame size={14} /> Trending</Link>
          <Link className="btn" href="/collections"><Tags size={14} /> Collections</Link>
          <Link className="btn" href="/profile/me"><User size={14} /> Profile</Link>
          <Link className="btn" href="/settings"><Settings size={14} /> Settings</Link>
          <Link className="btn" href="/about"><Info size={14} /> About</Link>
          <Link className="btn" href="/contact"><Mail size={14} /> Contact</Link>
          {session ? (
            <button className="btn" onClick={logout}>Logout</button>
          ) : (
            <button className="btn" onClick={login}>Sign In</button>
          )}
          <button className="btn accent-toggle" onClick={toggleAccent}>Accent</button>
        </div>
        <div className="nav-actions mobile-nav">
          <button className="btn" onClick={() => setOpen(true)} aria-label="Open Menu"><Menu size={14} /></button>
        </div>
      </div>
      {open && (
        <div className="mobile-overlay" onClick={() => setOpen(false)} style={{ position: 'fixed', top: 56, left: 0, right: 0, bottom: 0 }}>
          <div className="mobile-drawer glass" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div className="brand-glow">ART_NEXUS</div>
              <button className="btn" onClick={() => setOpen(false)} aria-label="Close Menu"><X size={14} /></button>
            </div>
            <div style={{ display: 'grid', gap: 8, marginTop: 12 }}>
              <Link className="btn" href="/" onClick={() => setOpen(false)}><Compass size={14} /> Explore</Link>
              <Link className="btn" href="/vault" onClick={() => setOpen(false)}><Vault size={14} /> Vault</Link>
              <Link className="btn" href="/upload" onClick={() => setOpen(false)}><UploadCloud size={14} /> Upload</Link>
              <Link className="btn" href="/trending" onClick={() => setOpen(false)}><Flame size={14} /> Trending</Link>
              <Link className="btn" href="/collections" onClick={() => setOpen(false)}><Tags size={14} /> Collections</Link>
              <Link className="btn" href="/profile/me" onClick={() => setOpen(false)}><User size={14} /> Profile</Link>
              <Link className="btn" href="/settings" onClick={() => setOpen(false)}><Settings size={14} /> Settings</Link>
              <Link className="btn" href="/about" onClick={() => setOpen(false)}><Info size={14} /> About</Link>
              <Link className="btn" href="/contact" onClick={() => setOpen(false)}><Mail size={14} /> Contact</Link>
              {session ? (
                <button className="btn" onClick={logout}>Logout</button>
              ) : (
                <button className="btn" onClick={login}>Sign In</button>
              )}
              <button className="btn accent-toggle" onClick={toggleAccent}>Accent</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
