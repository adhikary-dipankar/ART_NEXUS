'use client';
import '../../globals.css';
import { useEffect, useState } from 'react';
import { getSupabaseClient } from '@/lib/supabaseClient';
import ArtworkCard from '@/components/ArtworkCard';
import { UserPlus, UserMinus, Link2, AtSign, Globe, Camera, Users } from 'lucide-react';

export default function ProfilePage({ params }) {
  const supabase = getSupabaseClient();
  const [session, setSession] = useState(null);
  const [profile, setProfile] = useState(null);
  const [artworks, setArtworks] = useState([]);
  const [followers, setFollowers] = useState(0);
  const [following, setFollowing] = useState(0);
  const [isFollowing, setIsFollowing] = useState(false);
  const userIdOrMe = params.id;
  const [followersList, setFollowersList] = useState([]);
  const [followingList, setFollowingList] = useState([]);
  const [showFollowers, setShowFollowers] = useState(false);
  const [showFollowing, setShowFollowing] = useState(false);

  const resolveUserId = async () => {
    if (userIdOrMe === 'me') {
      const { data } = await supabase.auth.getSession();
      return data.session?.user?.id || null;
    }
    return userIdOrMe;
  };

  const load = async () => {
    if (!supabase) return;
    const uid = await resolveUserId();
    if (!uid) return;
    const { data: prof } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', uid)
      .maybeSingle();
    setProfile(prof);
    const { data: arts } = await supabase
      .from('artworks')
      .select('*')
      .eq('artist_id', uid)
      .order('created_at', { ascending: false });
    setArtworks(arts ?? []);
    const { data: f1 } = await supabase
      .from('follows')
      .select('follower_id')
      .eq('following_id', uid);
    const { data: f2 } = await supabase
      .from('follows')
      .select('following_id')
      .eq('follower_id', uid);
    setFollowers((f1 ?? []).length);
    setFollowing((f2 ?? []).length);
    const me = session?.user?.id;
    if (me) {
      const { data: rel } = await supabase
        .from('follows')
        .select('*')
        .eq('follower_id', me)
        .eq('following_id', uid)
        .maybeSingle();
      setIsFollowing(!!rel);
    }
  };

  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data: listener } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => listener?.subscription?.unsubscribe();
  }, []);

  useEffect(() => {
    load();
  }, [session?.user?.id, params.id]);

  const toggleFollow = async () => {
    if (!supabase || !session) return;
    const uid = await resolveUserId();
    if (!uid || uid === session.user.id) return;
    if (isFollowing) {
      await supabase
        .from('follows')
        .delete()
        .eq('follower_id', session.user.id)
        .eq('following_id', uid);
      setIsFollowing(false);
      setFollowers(f => Math.max(0, f - 1));
    } else {
      await supabase
        .from('follows')
        .insert({ follower_id: session.user.id, following_id: uid });
      setIsFollowing(true);
      setFollowers(f => f + 1);
    }
  };
  const openFollowers = async () => {
    if (!supabase) return;
    const uid = await resolveUserId();
    const { data: f1 } = await supabase
      .from('follows')
      .select('follower_id')
      .eq('following_id', uid);
    const ids = (f1 || []).map(r => r.follower_id);
    if (ids.length) {
      const { data: profs } = await supabase
        .from('profiles')
        .select('id, username, avatar_url')
        .in('id', ids);
      setFollowersList(profs || []);
    } else {
      setFollowersList([]);
    }
    setShowFollowers(true);
  };
  const openFollowing = async () => {
    if (!supabase) return;
    const uid = await resolveUserId();
    const { data: f2 } = await supabase
      .from('follows')
      .select('following_id')
      .eq('follower_id', uid);
    const ids = (f2 || []).map(r => r.following_id);
    if (ids.length) {
      const { data: profs } = await supabase
        .from('profiles')
        .select('id, username, avatar_url')
        .in('id', ids);
      setFollowingList(profs || []);
    } else {
      setFollowingList([]);
    }
    setShowFollowing(true);
  };

  if (!profile) return <div className="glass" style={{ padding: 16 }}>Profile not found</div>;
  const me = session?.user?.id === profile.id;

  return (
    <div>
      <div className="glass" style={{ padding: 16, marginBottom: 16 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <img src={profile.avatar_url || 'https://api.dicebear.com/7.x/initials/svg?seed=' + (profile.username || 'User')} alt="avatar" width={64} height={64} style={{ borderRadius: 12, border: '1px solid var(--border)' }} />
          <div style={{ flex: 1 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <div style={{ fontSize: 22, fontWeight: 700 }}>{profile.username || 'Unnamed'}</div>
              {me && <a className="btn" href="/settings"><Camera size={16} /> Edit Profile</a>}
            </div>
            <div style={{ color: 'var(--muted)' }}>{profile.bio || 'No bio'}</div>
            <div style={{ display: 'flex', gap: 12, marginTop: 8, color: 'var(--muted)' }}>
              <button className="btn icon-btn" onClick={openFollowers}><Users size={16} /> {followers} Followers</button>
              <button className="btn icon-btn" onClick={openFollowing}><Users size={16} /> {following} Following</button>
            </div>
          </div>
          {!me && session && (
            <button className="btn btn-primary" onClick={toggleFollow}>
              {isFollowing ? <><UserMinus size={16} /> Unfollow</> : <><UserPlus size={16} /> Follow</>}
            </button>
          )}
        </div>
        <div style={{ display: 'flex', gap: 10, marginTop: 12 }}>
          {profile.website && <a className="btn icon-btn" href={profile.website} target="_blank" rel="noreferrer"><Globe size={16} /> Website</a>}
          {profile.instagram && <a className="btn icon-btn" href={`https://instagram.com/${profile.instagram}`} target="_blank" rel="noreferrer"><AtSign size={16} /> Instagram</a>}
          {profile.twitter && <a className="btn icon-btn" href={`https://x.com/${profile.twitter}`} target="_blank" rel="noreferrer"><AtSign size={16} /> X/Twitter</a>}
          {profile.contact_email && <a className="btn icon-btn" href={`mailto:${profile.contact_email}`}><Link2 size={16} /> Email</a>}
        </div>
      </div>

      <h3 style={{ margin: '8px 0' }}>Artworks</h3>
      <div className="masonry">
        {artworks.map((a) => (
          <div key={a.id} className="masonry-item">
            <ArtworkCard artwork={a} session={session} onUpdate={() => load()} />
          </div>
        ))}
      </div>
      {showFollowers && (
        <div className="modal-overlay" onClick={() => setShowFollowers(false)}>
          <div className="glass modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div>Followers</div>
              <button className="btn" onClick={() => setShowFollowers(false)}>Close</button>
            </div>
            <div style={{ display: 'grid', gap: 8, maxHeight: 300, overflow: 'auto' }}>
              {followersList.length === 0 && <div style={{ color: 'var(--muted)' }}>No followers yet</div>}
              {followersList.map((p) => (
                <div key={p.id} className="glass" style={{ padding: 10 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <img src={p.avatar_url || 'https://api.dicebear.com/7.x/initials/svg?seed=' + (p.username || 'User')} alt="avatar" width={28} height={28} style={{ borderRadius: 8, border: '1px solid var(--border)' }} />
                    <div style={{ fontWeight: 700 }}>{p.username || 'User'}</div>
                    <a href={`/profile/${p.id}`} className="btn" style={{ marginLeft: 'auto' }}>View</a>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
      {showFollowing && (
        <div className="modal-overlay" onClick={() => setShowFollowing(false)}>
          <div className="glass modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div>Following</div>
              <button className="btn" onClick={() => setShowFollowing(false)}>Close</button>
            </div>
            <div style={{ display: 'grid', gap: 8, maxHeight: 300, overflow: 'auto' }}>
              {followingList.length === 0 && <div style={{ color: 'var(--muted)' }}>Not following anyone</div>}
              {followingList.map((p) => (
                <div key={p.id} className="glass" style={{ padding: 10 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <img src={p.avatar_url || 'https://api.dicebear.com/7.x/initials/svg?seed=' + (p.username || 'User')} alt="avatar" width={28} height={28} style={{ borderRadius: 8, border: '1px solid var(--border)' }} />
                    <div style={{ fontWeight: 700 }}>{p.username || 'User'}</div>
                    <a href={`/profile/${p.id}`} className="btn" style={{ marginLeft: 'auto' }}>View</a>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
