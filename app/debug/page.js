'use client';
import '../globals.css';
import { useEffect, useState } from 'react';
import { getSupabaseClient } from '@/lib/supabaseClient';

export default function DebugPage() {
  const supabase = getSupabaseClient();
  const [session, setSession] = useState(null);
  const [counts, setCounts] = useState({ artworks: 0, interactions: 0, profiles: 0, follows: 0 });

  const load = async () => {
    if (!supabase) return;
    const { count: aCount } = await supabase.from('artworks').select('*', { count: 'exact', head: true });
    const { count: iCount } = await supabase.from('interactions').select('*', { count: 'exact', head: true });
    const { count: pCount } = await supabase.from('profiles').select('*', { count: 'exact', head: true });
    const { count: fCount } = await supabase.from('follows').select('*', { count: 'exact', head: true });
    setCounts({ artworks: aCount || 0, interactions: iCount || 0, profiles: pCount || 0, follows: fCount || 0 });
  };

  useEffect(() => {
    load();
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
  }, []);

  return (
    <div className="glass" style={{ padding: 16 }}>
      <h2 style={{ marginTop: 0 }}>Debug</h2>
      <div>Session: {session ? 'Yes' : 'No'}</div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 12, marginTop: 12 }}>
        <div className="glass" style={{ padding: 12 }}>Artworks: {counts.artworks}</div>
        <div className="glass" style={{ padding: 12 }}>Interactions: {counts.interactions}</div>
        <div className="glass" style={{ padding: 12 }}>Profiles: {counts.profiles}</div>
        <div className="glass" style={{ padding: 12 }}>Follows: {counts.follows}</div>
      </div>
    </div>
  );
}
