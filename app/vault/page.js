/* eslint-disable react-hooks/exhaustive-deps */
'use client';
import '../globals.css';
import { useEffect, useState } from 'react';
import { getSupabaseClient } from '@/lib/supabaseClient';
import ArtworkCard from '@/components/ArtworkCard';

export default function VaultPage() {
  const supabase = getSupabaseClient();
  const [session, setSession] = useState(null);
  const [saved, setSaved] = useState([]);
  const [likes, setLikes] = useState([]);

  const loadInteractions = async (userId) => {
    if (!supabase) return;
    const { data: saves } = await supabase
      .from('interactions')
      .select('artwork_id')
      .eq('user_id', userId)
      .eq('type', 'save');
    const { data: likesData } = await supabase
      .from('interactions')
      .select('artwork_id')
      .eq('user_id', userId)
      .eq('type', 'like');
    const savedIds = (saves ?? []).map(s => s.artwork_id);
    const likedIds = (likesData ?? []).map(s => s.artwork_id);
    const { data: savedArts } = await supabase
      .from('artworks')
      .select('*')
      .in('id', savedIds.length ? savedIds : [-1]);
    const { data: likedArts } = await supabase
      .from('artworks')
      .select('*')
      .in('id', likedIds.length ? likedIds : [-1]);
    setSaved(savedArts ?? []);
    setLikes(likedArts ?? []);
  };

  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      if (data.session?.user) loadInteractions(data.session.user.id);
    });
    const { data: listener } = supabase.auth.onAuthStateChange((_e, s) => {
      setSession(s);
      if (s?.user) loadInteractions(s.user.id);
    });
    return () => listener?.subscription?.unsubscribe();
  }, []);

  return (
    <div>
      <h2 style={{ marginTop: 0 }}>Your Vault</h2>
      {!session && <div className="glass" style={{ padding: 12, marginBottom: 12 }}>Please login to view your Vault</div>}
      <h3>Saved</h3>
      <div className="masonry">
        {saved.map((a) => (
          <div key={a.id} className="masonry-item">
            <ArtworkCard artwork={a} session={session} onUpdate={() => loadInteractions(session.user.id)} />
          </div>
        ))}
      </div>
      <h3>Liked</h3>
      <div className="masonry">
        {likes.map((a) => (
          <div key={a.id} className="masonry-item">
            <ArtworkCard artwork={a} session={session} onUpdate={() => loadInteractions(session.user.id)} />
          </div>
        ))}
      </div>
    </div>
  );
}
