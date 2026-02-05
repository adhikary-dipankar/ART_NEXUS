/* eslint-disable react-hooks/exhaustive-deps */
'use client';
import './globals.css';
import { useEffect, useState } from 'react';
import { getSupabaseClient } from '@/lib/supabaseClient';
import ArtworkCard from '@/components/ArtworkCard';
import QRCode from 'qrcode';
import { UploadCloud, Shield, IndianRupee, Flame, Compass, Tags } from 'lucide-react';

export default function ExplorePage() {
  const [artworks, setArtworks] = useState([]);
  const [session, setSession] = useState(null);
  const [qr, setQr] = useState(null);
  const [search, setSearch] = useState('');
  const [activeTags, setActiveTags] = useState([]);
  const supabase = getSupabaseClient();

  const loadArtworks = async () => {
    if (!supabase) return;
    const { data, error } = await supabase
      .from('artworks')
      .select('id, created_at, title, image_url, price, artist_id, artist_name, description')
      .order('created_at', { ascending: false });
    if (!error) setArtworks(data ?? []);
  };

  useEffect(() => {
    loadArtworks();
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data: listener } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => listener?.subscription?.unsubscribe();
  }, []);
  useEffect(() => {
    if (!supabase) return;
    const channel = supabase
      .channel('realtime-artworks')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'artworks' }, () => {
        loadArtworks();
      })
      .subscribe();
    return () => {
      try { supabase.removeChannel(channel); } catch {}
    };
  }, [supabase]);

  const handleUpdate = async (kind, upiUrl, artworkId) => {
    if (kind === 'qr' && upiUrl) {
      const dataUrl = await QRCode.toDataURL(upiUrl, { margin: 1, width: 220 });
      setQr({ dataUrl, upiUrl, artworkId });
      return;
    }
    await loadArtworks();
  };

  const login = async () => {
    const redirectTo = typeof window !== 'undefined' ? window.location.origin : undefined;
    if (!supabase) { alert('Supabase not configured'); return; }
    await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo }
    });
  };
  const logout = async () => {
    if (!supabase) return;
    await supabase.auth.signOut();
  };

  const tags = ['Portrait','Landscape','Abstract','3D','Illustration','Photography'];
  const filtered = artworks.filter(a => {
    const s = search.trim().toLowerCase();
    const matchesSearch = !s || a.title.toLowerCase().includes(s) || (a.description || '').toLowerCase().includes(s);
    const matchesTags = !activeTags.length || activeTags.some(t => (a.description || '').toLowerCase().includes(t.toLowerCase()) || a.title.toLowerCase().includes(t.toLowerCase()));
    return matchesSearch && matchesTags;
  });
  const featured = filtered.slice(0, 3);
  const spotlight = filtered.slice(3, 6);

  return (
    <div>
      <section className="hero">
        <div>
          <div className="hero-title">Cyber‑Vault for Creators</div>
          <div className="hero-sub">Host, protect, and monetize your art with direct UPI.</div>
          <div style={{ display: 'flex', gap: 10, marginTop: 16 }}>
            <a className="btn btn-primary" href="/upload">Start Uploading</a>
            <a className="btn" href="/vault">Your Vault</a>
            {session ? (
              <button className="btn" onClick={logout}>Logout</button>
            ) : (
              <button className="btn" onClick={login}>Login with Google</button>
            )}
          </div>
        </div>
        <div className="glass hero-card">
          <div style={{ fontWeight: 700, marginBottom: 10 }}>Search & Discover</div>
          <input
            placeholder="Search artworks, styles, creators..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="glass"
            style={{ width: '100%', padding: 10, borderRadius: 10, border: '1px solid var(--border)', background: 'rgba(255,255,255,0.02)', color: 'var(--text)' }}
          />
          <div className="chips" style={{ marginTop: 12 }}>
            {tags.map(t => {
              const active = activeTags.includes(t);
              return (
                <button
                  key={t}
                  className="chip"
                  style={{ borderColor: active ? 'var(--accent)' : undefined }}
                  onClick={() => setActiveTags(prev => prev.includes(t) ? prev.filter(x => x !== t) : [...prev, t])}
                >{t}</button>
              );
            })}
          </div>
        </div>
      </section>

      {qr && (
        <div className="glass qr-wrap" style={{ padding: 16, marginBottom: 18 }}>
          <div style={{ fontWeight: 700 }}>Scan to Pay (UPI)</div>
          <img className="qr" src={qr.dataUrl} width={220} height={220} alt="UPI QR" />
          <div style={{ color: 'var(--muted)', fontSize: 12 }}>{qr.upiUrl}</div>
          {session && (
            <div style={{ marginTop: 10 }}>
              <div style={{ color: 'var(--muted)' }}>Use the in-card Support button to unlock downloads.</div>
            </div>
          )}
        </div>
      )}

      <section style={{ margin: '16px 0' }}>
        <h3 style={{ margin: '8px 0' }}>Featured</h3>
        <div className="masonry">
          {featured.map((a) => (
            <div key={a.id} className="masonry-item">
              <ArtworkCard artwork={a} session={session} onUpdate={handleUpdate} compact />
            </div>
          ))}
        </div>
      </section>

      <section style={{ margin: '16px 0' }}>
        <h3 style={{ margin: '8px 0' }}>Creator Spotlight</h3>
        <div className="masonry">
          {spotlight.map((a) => (
            <div key={a.id} className="masonry-item">
              <ArtworkCard artwork={a} session={session} onUpdate={handleUpdate} compact />
            </div>
          ))}
        </div>
      </section>

      <section className="glass" style={{ padding: 16, margin: '16px 0' }}>
        <h3 style={{ margin: '8px 0' }}>How It Works</h3>
        <div className="how-grid">
          <div className="glass how-card">
            <div className="how-card-title"><UploadCloud size={16} /> <span>Upload</span></div>
            <div className="how-card-sub">Add your art to Storage with metadata & UPI ID.</div>
          </div>
          <div className="glass how-card">
            <div className="how-card-title"><Shield size={16} /> <span>Protect</span></div>
            <div className="how-card-sub">Canvas rendering and overlay to deter casual theft.</div>
          </div>
          <div className="glass how-card">
            <div className="how-card-title"><IndianRupee size={16} /> <span>Monetize</span></div>
            <div className="how-card-sub">Direct UPI payments with QR on desktop.</div>
          </div>
        </div>
      </section>

      <section className="glass" style={{ padding: 16, margin: '16px 0' }}>
        <h3 style={{ margin: '8px 0', display: 'flex', alignItems: 'center', gap: 8 }}><Flame size={16} /> Trending Now</h3>
        <div className="chips">
          {[ 'Top Portraits', 'Neon Abstracts', 'Futuristic 3D', 'Street Photography' ].map(t => (
            <span key={t} className="chip">{t}</span>
          ))}
        </div>
      </section>

      <section className="glass" style={{ padding: 16, margin: '16px 0' }}>
        <h3 style={{ margin: '8px 0', display: 'flex', alignItems: 'center', gap: 8 }}><Tags size={16} /> Popular Collections</h3>
        <div className="chips">
          {[ 'Cyber‑Vault', 'Glassmorph', 'India‑Glow', 'Minimal Noir', 'Retro‑Wave' ].map(t => (
            <span key={t} className="chip">{t}</span>
          ))}
        </div>
      </section>

      {qr && (
        <div className="glass qr-wrap" style={{ padding: 16, marginBottom: 18 }}>
          <div style={{ fontWeight: 700 }}>Scan to Pay (UPI)</div>
          <img className="qr" src={qr.dataUrl} width={220} height={220} alt="UPI QR" />
          <div style={{ color: 'var(--muted)', fontSize: 12 }}>{qr.upiUrl}</div>
        </div>
      )}

      <section style={{ margin: '16px 0' }}>
        <h3 style={{ margin: '8px 0' }}>Explore All</h3>
        <div className="masonry">
          {filtered.map((a) => (
            <div key={a.id} className="masonry-item">
              <ArtworkCard artwork={a} session={session} onUpdate={handleUpdate} compact />
            </div>
          ))}
        </div>
      </section>

      
    </div>
  );
}
