'use client';
import '../globals.css';
import { useEffect, useState } from 'react';
import { getSupabaseClient } from '@/lib/supabaseClient';
import ArtworkCard from '@/components/ArtworkCard';

export default function TrendingPage() {
  const supabase = getSupabaseClient();
  const [session, setSession] = useState(null);
  const [items, setItems] = useState([]);

  const load = async () => {
    if (!supabase) return;
    const { data: arts } = await supabase
      .from('artworks')
      .select('*')
      .order('created_at', { ascending: false });
    const { data: likes } = await supabase
      .from('interactions')
      .select('artwork_id')
      .eq('type', 'like');
    const count = new Map();
    (likes ?? []).forEach(l => count.set(l.artwork_id, (count.get(l.artwork_id) || 0) + 1));
    const sorted = (arts ?? []).sort((a, b) => (count.get(b.id) || 0) - (count.get(a.id) || 0));
    setItems(sorted);
  };

  useEffect(() => {
    load();
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
  }, []);
  useEffect(() => {
    if (!supabase) return;
    const channel = supabase
      .channel('realtime-trending')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'artworks' }, () => load())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'interactions' }, () => load())
      .subscribe();
    return () => {
      try { supabase.removeChannel(channel); } catch {}
    };
  }, [supabase]);

  return (
    <div>
      <h2 style={{ marginTop: 0 }}>Trending</h2>
      <div className="masonry">
        {items.map((a) => (
          <div key={a.id} className="masonry-item">
            <ArtworkCard artwork={a} session={session} onUpdate={load} />
          </div>
        ))}
      </div>
    </div>
  );
}
