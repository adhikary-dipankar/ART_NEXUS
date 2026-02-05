'use client';
import '../globals.css';
import { useEffect, useState } from 'react';
import { getSupabaseClient } from '@/lib/supabaseClient';

export default function SettingsPage() {
  const supabase = getSupabaseClient();
  const [session, setSession] = useState(null);
  const [form, setForm] = useState({
    username: '',
    bio: '',
    upi_id: '',
    website: '',
    instagram: '',
    twitter: '',
    contact_email: '',
    phone: ''
  });
  const [avatar, setAvatar] = useState(null);
  const [status, setStatus] = useState('');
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

  useEffect(() => {
    const loadProfile = async () => {
      if (!supabase || !session?.user) return;
      const { data } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', session.user.id)
        .maybeSingle();
      if (data) {
        setForm({
          username: data.username || '',
          bio: data.bio || '',
          upi_id: data.upi_id || '',
          website: data.website || '',
          instagram: data.instagram || '',
          twitter: data.twitter || '',
          contact_email: data.contact_email || '',
          phone: data.phone || ''
        });
      }
    };
    loadProfile();
  }, [session?.user?.id]);

  const onChange = (e) => {
    const { name, value } = e.target;
    setForm(prev => ({ ...prev, [name]: value }));
  };

  const save = async (e) => {
    e.preventDefault();
    if (!supabase || !session?.user) return;
    setStatus('Saving...');
    let avatar_url = null;
    if (avatar) {
      const ext = avatar.name.split('.').pop();
      const path = `${session.user.id}/${Date.now()}.${ext}`;
      const { error: uploadError } = await supabase.storage.from('avatars').upload(path, avatar, { upsert: true });
      if (uploadError) { setStatus('Avatar upload error: ' + uploadError.message); return; }
      const { data: publicUrlData } = supabase.storage.from('avatars').getPublicUrl(path);
      avatar_url = publicUrlData.publicUrl;
    }
    const payload = { id: session.user.id, ...form };
    if (avatar_url) payload.avatar_url = avatar_url;
    const { error } = await supabase.from('profiles').upsert(payload, { onConflict: 'id' });
    if (error) { setStatus('Save error: ' + error.message); return; }
    try {
      if (typeof window !== 'undefined') {
        localStorage.setItem('setupDone', 'true');
      }
    } catch {}
    setStatus('Saved');
    setToast({ open: true, text: 'Profile saved' });
    playSuccessTone();
    setTimeout(() => setToast({ open: false, text: '' }), 1200);
  };

  if (!session) return <div className="glass" style={{ padding: 16 }}>Please login to edit your profile</div>;

  return (
    <div>
      <h2 style={{ marginTop: 0 }}>Profile Settings</h2>
      <form className="glass" onSubmit={save} style={{ padding: 16, display: 'grid', gap: 12 }}>
        <label><div>Username</div>
          <input name="username" value={form.username} onChange={onChange} className="glass" style={{ width: '100%', padding: 10, borderRadius: 10, border: '1px solid var(--border)', background: 'rgba(255,255,255,0.02)', color: 'var(--text)' }} />
        </label>
        <label><div>Bio</div>
          <textarea name="bio" value={form.bio} onChange={onChange} rows={3} className="glass" style={{ width: '100%', padding: 10, borderRadius: 10, border: '1px solid var(--border)', background: 'rgba(255,255,255,0.02)', color: 'var(--text)' }} />
        </label>
        <label><div>UPI ID</div>
          <input name="upi_id" value={form.upi_id} onChange={onChange} placeholder="artist@upi" className="glass" style={{ width: '100%', padding: 10, borderRadius: 10, border: '1px solid var(--border)', background: 'rgba(255,255,255,0.02)', color: 'var(--text)' }} />
        </label>
        <label><div>Website</div>
          <input name="website" value={form.website} onChange={onChange} placeholder="https://..." className="glass" style={{ width: '100%', padding: 10, borderRadius: 10, border: '1px solid var(--border)', background: 'rgba(255,255,255,0.02)', color: 'var(--text)' }} />
        </label>
        <label><div>Instagram</div>
          <input name="instagram" value={form.instagram} onChange={onChange} placeholder="handle" className="glass" style={{ width: '100%', padding: 10, borderRadius: 10, border: '1px solid var(--border)', background: 'rgba(255,255,255,0.02)', color: 'var(--text)' }} />
        </label>
        <label><div>Twitter/X</div>
          <input name="twitter" value={form.twitter} onChange={onChange} placeholder="handle" className="glass" style={{ width: '100%', padding: 10, borderRadius: 10, border: '1px solid var(--border)', background: 'rgba(255,255,255,0.02)', color: 'var(--text)' }} />
        </label>
        <label><div>Contact Email</div>
          <input name="contact_email" value={form.contact_email} onChange={onChange} placeholder="name@example.com" className="glass" style={{ width: '100%', padding: 10, borderRadius: 10, border: '1px solid var(--border)', background: 'rgba(255,255,255,0.02)', color: 'var(--text)' }} />
        </label>
        <label><div>Phone</div>
          <input name="phone" value={form.phone} onChange={onChange} placeholder="+91 ..." className="glass" style={{ width: '100%', padding: 10, borderRadius: 10, border: '1px solid var(--border)', background: 'rgba(255,255,255,0.02)', color: 'var(--text)' }} />
        </label>
        <label><div>Avatar Image</div>
          <input type="file" accept="image/*" onChange={(e) => setAvatar(e.target.files[0] || null)} className="glass" style={{ width: '100%', padding: 10, borderRadius: 10, border: '1px solid var(--border)', background: 'rgba(255,255,255,0.02)', color: 'var(--text)' }} />
        </label>
        <button className="btn btn-primary" type="submit">Save</button>
      </form>
      {status && <div style={{ marginTop: 12, color: 'var(--muted)' }}>{status}</div>}
      {toast.open && <div className="toast"><span style={{ fontWeight: 700 }}>Success</span><span style={{ color: 'var(--muted)' }}>{toast.text}</span></div>}
    </div>
  );
}
