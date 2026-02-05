/* eslint-disable react-hooks/exhaustive-deps */
'use client';
import '../globals.css';
import { useEffect, useState } from 'react';
import { getSupabaseClient } from '@/lib/supabaseClient';

export default function UploadPage() {
  const supabase = getSupabaseClient();
  const [session, setSession] = useState(null);
  const [title, setTitle] = useState('');
  const [price, setPrice] = useState('');
  const [description, setDescription] = useState('');
  const [upiId, setUpiId] = useState('');
  const [file, setFile] = useState(null);
  const [status, setStatus] = useState('');
  const [isFree, setIsFree] = useState(true);
  const tagOptions = ['Portrait','Landscape','Abstract','3D','Illustration','Photography','Neon','Minimal','Street','Retro'];
  const [selectedTags, setSelectedTags] = useState([]);
  const [toast, setToast] = useState({ open: false, text: '' });
  const playSuccessTone = () => {
    try {
      const Ctx = typeof window !== 'undefined' ? (window.AudioContext || window.webkitAudioContext) : null;
      if (!Ctx) return;
      const ctx = new Ctx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = 880;
      osc.connect(gain);
      gain.connect(ctx.destination);
      gain.gain.setValueAtTime(0.001, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.18, ctx.currentTime + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.25);
      osc.start();
      osc.stop(ctx.currentTime + 0.26);
    } catch {}
  };

  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data: listener } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => listener?.subscription?.unsubscribe();
  }, []);

  const onSubmit = async (e) => {
    e.preventDefault();
    if (!session) {
      alert('Please login to upload');
      return;
    }
    if (!file) {
      alert('Please select an image');
      return;
    }
    if (file.size > 12 * 1024 * 1024) {
      setStatus('Upload error: File too large (max 12MB)');
      return;
    }
    setStatus('Uploading...');
    const nameParts = (file.name || '').split('.');
    const ext = nameParts.length > 1 ? nameParts.pop() : 'png';
    const path = `${session.user.id}/${Date.now()}.${ext}`;
    if (!supabase) { alert('Supabase not configured'); return; }
    try {
      const { error: listError } = await supabase.storage.from('artworks').list('', { limit: 1 });
      if (listError) {
        setStatus('Upload error: Storage bucket "artworks" not found or inaccessible. Please create it in Supabase Storage and allow authenticated writes.');
        return;
      }
      const { error: uploadError } = await supabase.storage.from('artworks').upload(path, file, {
        cacheControl: '3600',
        upsert: false,
        contentType: file.type || 'image/png'
      });
      if (uploadError) {
        const msg = uploadError?.message || 'Unknown error';
        const hint = msg.includes('Failed to fetch')
          ? ' Check your Supabase URL/Anon Key and network connectivity. If on localhost, ensure HTTPS URLs and no ad-blockers are interfering.'
          : '';
        if (msg.includes('Failed to fetch')) {
          try {
            const { error: pingError } = await supabase
              .from('profiles')
              .select('id', { head: true, count: 'exact' })
              .limit(1);
            if (pingError) {
              setStatus(`Upload error: ${msg}. Connectivity check failed for database too. Verify NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY in .env.local.`);
              return;
            }
          } catch {
            setStatus(`Upload error: ${msg}. Could not run connectivity check; ensure your environment variables are correct and not blocked by extensions.`);
            return;
          }
        }
        setStatus(`Upload error: ${msg}.${hint}`);
        return;
      }
    } catch (err) {
      const msg = err?.message || 'Unknown error';
      setStatus(`Upload error: ${msg}`);
      return;
    }
    const { data: publicUrlData } = supabase.storage.from('artworks').getPublicUrl(path);
    const image_url = publicUrlData.publicUrl;

    if (upiId) {
      await supabase.from('profiles').upsert({
        id: session.user.id,
        upi_id: upiId
      }, { onConflict: 'id' });
    }
    const { data: profile } = await supabase
      .from('profiles')
      .select('username, upi_id')
      .eq('id', session.user.id)
      .maybeSingle();

    const tagsText = selectedTags.length ? ` #${selectedTags.join(' #')}` : '';
    const descriptionWithTags = `${description}${tagsText}`;
    const { error: insertError } = await supabase
      .from('artworks')
      .insert({
        title,
        image_url,
        price: Number(isFree ? 0 : (price || 0)),
        artist_id: session.user.id,
        description: descriptionWithTags,
        artist_name: profile?.username || session.user.email,
        created_at: new Date().toISOString()
      });
    if (insertError) {
      setStatus(`Insert error: ${insertError.message}`);
      return;
    }
    setStatus('Uploaded successfully');
    setToast({ open: true, text: 'Upload successful' });
    playSuccessTone();
    setTimeout(() => setToast({ open: false, text: '' }), 1200);
    setTitle(''); setPrice(''); setDescription(''); setSelectedTags([]); setUpiId(''); setFile(null); setIsFree(true);
  };

  return (
    <div>
      <h2 style={{ marginTop: 0 }}>Upload Artwork</h2>
      {!session && <div className="glass" style={{ padding: 12, marginBottom: 12 }}>Please login to continue</div>}
      <form className="glass" onSubmit={onSubmit} style={{ padding: 16, display: 'grid', gap: 12 }}>
        <label>
          <div>Title</div>
          <input value={title} onChange={(e) => setTitle(e.target.value)} required
            className="glass" style={{ width: '100%', padding: 10, borderRadius: 10, border: '1px solid var(--border)', background: 'rgba(255,255,255,0.02)', color: 'var(--text)' }} />
        </label>
        <label>
          <div>Download Access</div>
          <select value={isFree ? 'free' : 'paid'} onChange={(e) => setIsFree(e.target.value === 'free')}
            className="glass" style={{ width: '100%', padding: 10, borderRadius: 10, border: '1px solid var(--border)', background: 'rgba(255,255,255,0.02)', color: 'var(--text)' }}>
            <option value="free">Free</option>
            <option value="paid">Paid</option>
          </select>
        </label>
        <div>
          <div>Tags</div>
          <div className="chips" style={{ marginTop: 8 }}>
            {tagOptions.map(t => {
              const active = selectedTags.includes(t);
              return (
                <button
                  type="button"
                  key={t}
                  className="chip"
                  style={{ borderColor: active ? 'var(--accent)' : undefined }}
                  onClick={() => setSelectedTags(prev => prev.includes(t) ? prev.filter(x => x !== t) : [...prev, t])}
                >
                  {t}
                </button>
              );
            })}
          </div>
        </div>
        <label>
          <div>Price (₹)</div>
          <input type="number" value={price} onChange={(e) => setPrice(e.target.value)} min="0" disabled={isFree} required={!isFree}
            className="glass" style={{ width: '100%', padding: 10, borderRadius: 10, border: '1px solid var(--border)', background: 'rgba(255,255,255,0.02)', color: 'var(--text)' }} />
        </label>
        <label>
          <div>Description</div>
          <textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={3}
            className="glass" style={{ width: '100%', padding: 10, borderRadius: 10, border: '1px solid var(--border)', background: 'rgba(255,255,255,0.02)', color: 'var(--text)' }} />
        </label>
        <label>
          <div>Your UPI ID</div>
          <input value={upiId} onChange={(e) => setUpiId(e.target.value)} placeholder="artistname@upi"
            className="glass" style={{ width: '100%', padding: 10, borderRadius: 10, border: '1px solid var(--border)', background: 'rgba(255,255,255,0.02)', color: 'var(--text)' }} />
        </label>
        <label>
          <div>Image File</div>
          <input type="file" accept="image/*" onChange={(e) => setFile(e.target.files[0] || null)}
            className="glass" style={{ width: '100%', padding: 10, borderRadius: 10, border: '1px solid var(--border)', background: 'rgba(255,255,255,0.02)', color: 'var(--text)' }} />
        </label>
        <button className="btn btn-primary" type="submit">Upload</button>
      </form>
      {status && <div style={{ marginTop: 12, color: 'var(--muted)' }}>{status}</div>}
      {toast.open && <div className="toast"><span style={{ fontWeight: 700 }}>Success</span><span style={{ color: 'var(--muted)' }}>{toast.text}</span></div>}
    </div>
  );
}
