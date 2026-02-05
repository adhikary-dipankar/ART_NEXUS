'use client';
import '../globals.css';
import { useEffect, useState } from 'react';
import { getSupabaseClient } from '@/lib/supabaseClient';
import ArtworkCard from '@/components/ArtworkCard';

export default function CollectionsPage() {
  const supabase = getSupabaseClient();
  const [session, setSession] = useState(null);
  const [artworks, setArtworks] = useState([]);
  const [filter, setFilter] = useState('All');
  const tags = ['All','Portrait','Landscape','Abstract','3D','Illustration','Photography'];

  useEffect(() => {
    const load = async () => {
      if (!supabase) return;
      const { data } = await supabase.from('artworks').select('*').order('created_at', { ascending: false });
      setArtworks(data ?? []);
    };
    load();
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
  }, []);
  useEffect(() => {
    if (!supabase) return;
    const channel = supabase
      .channel('realtime-collections')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'artworks' }, () => {
        (async () => {
          const { data } = await supabase.from('artworks').select('*').order('created_at', { ascending: false });
          setArtworks(data ?? []);
        })();
      })
      .subscribe();
    return () => {
      try { supabase.removeChannel(channel); } catch {}
    };
  }, [supabase]);

  const filtered = artworks.filter(a => {
    if (filter === 'All') return true;
    const text = (a.description || '' + a.title).toLowerCase();
    return text.includes(filter.toLowerCase());
  });

  return (
    <div>
      <h2 style={{ marginTop: 0 }}>Collections</h2>
      <div className="chips" style={{ marginBottom: 12 }}>
        {tags.map(t => (
          <button key={t} className="chip" style={{ borderColor: t === filter ? 'var(--accent)' : undefined }} onClick={() => setFilter(t)}>{t}</button>
        ))}
      </div>
      <div className="masonry">
        {filtered.map((a) => (
          <div key={a.id} className="masonry-item">
            <ArtworkCard artwork={a} session={session} onUpdate={() => {}} />
          </div>
        ))}
      </div>
    </div>
  );
}
