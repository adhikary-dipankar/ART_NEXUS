/* eslint-disable @next/next/no-img-element */
import { useEffect, useRef, useState } from 'react';
import { Heart, Bookmark, Share2, Download, IndianRupee, QrCode, Trash2, Pencil, MessageSquare, User } from 'lucide-react';
import { getSupabaseClient } from '@/lib/supabaseClient';
import { usePathname } from 'next/navigation';
import QRCode from 'qrcode';
import { createPortal } from 'react-dom';
import Link from 'next/link';

export default function ArtworkCard({ artwork, session, onUpdate, compact }) {
  const supabase = getSupabaseClient();
  const canvasRef = useRef(null);
  const [overlayColor] = useState(Math.random() > 0.5 ? 'green' : 'pink');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [liked, setLiked] = useState(false);
  const [saved, setSaved] = useState(false);
  const [purchased, setPurchased] = useState(false);
  const [artistUpi, setArtistUpi] = useState('');
  const [likeCount, setLikeCount] = useState(0);
  const [saveCount, setSaveCount] = useState(0);
  const [commentCount, setCommentCount] = useState(0);
  const [burst, setBurst] = useState(false);
  const [modal, setModal] = useState({ open: false, type: null, title: '', message: '', qrDataUrl: null, upiUrl: null });
  const [toast, setToast] = useState({ open: false, text: '' });
  const [edit, setEdit] = useState({ title: artwork.title || '', price: artwork.price || 0, isFree: (artwork.price || 0) === 0, description: artwork.description || '', upiId: '' });
  const [comments, setComments] = useState([]);
  const [commentText, setCommentText] = useState('');
  const isFree = (artwork.is_free ?? (artwork.price === 0));
  const pathname = usePathname();
  const onProfilePage = pathname?.startsWith('/profile');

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

  const openEditModal = async () => {
    setEdit(prev => ({ ...prev, upiId: artistUpi || '' }));
    setModal({ open: true, type: 'edit', title: 'Edit Artwork', message: '' });
  };
  const saveEdit = async () => {
    if (!supabase || !session?.user?.id) return;
    if (session.user.id !== artwork.artist_id) return;
    const payload = {
      title: edit.title,
      price: Number(edit.isFree ? 0 : (edit.price || 0)),
      description: edit.description
    };
    const { error } = await supabase.from('artworks').update(payload).eq('id', artwork.id).eq('artist_id', session.user.id);
    if (!error && edit.upiId) {
      await supabase.from('profiles').upsert({ id: session.user.id, upi_id: edit.upiId }, { onConflict: 'id' });
    }
    if (error) {
      setModal({ open: true, type: 'message', title: 'Update Failed', message: error.message });
      return;
    }
    setModal({ open: false, type: null });
    setToast({ open: true, text: 'Artwork updated' });
    playSuccessTone();
    setTimeout(() => setToast({ open: false, text: '' }), 1200);
    onUpdate?.();
  };

  const openCommentsModal = async () => {
    setModal({ open: true, type: 'comments', title: 'Comments', message: '' });
    if (!supabase) return;
    const { data } = await supabase
      .from('comments')
      .select('id, content, author_id, created_at, profiles:profiles(username, avatar_url)')
      .eq('artwork_id', artwork.id)
      .order('created_at', { ascending: false });
    setComments(data || []);
  };
  const postComment = async () => {
    if (!supabase || !session?.user?.id) return;
    const text = commentText.trim();
    if (!text) return;
    const { error } = await supabase
      .from('comments')
      .insert({ artwork_id: artwork.id, author_id: session.user.id, content: text, created_at: new Date().toISOString() });
    if (error) {
      setModal({ open: true, type: 'message', title: 'Comment Failed', message: error.message });
      return;
    }
    setCommentText('');
    setToast({ open: true, text: 'Comment posted' });
    playSuccessTone();
    setTimeout(() => setToast({ open: false, text: '' }), 1200);
    try {
      const { count: cc2 } = await supabase
        .from('comments').select('*', { count: 'exact', head: true })
        .eq('artwork_id', artwork.id);
      setCommentCount(cc2 || 0);
    } catch {}
    await openCommentsModal();
  };

  useEffect(() => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.src = artwork.image_url;
    img.onload = () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const maxW = compact ? 550 : 800;
      const scale = img.width > maxW ? maxW / img.width : 1;
      const w = Math.round(img.width * scale);
      const h = Math.round(img.height * scale);
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d', { alpha: true });
      ctx.imageSmoothingEnabled = true;
      ctx.drawImage(img, 0, 0, w, h);
      setLoading(false);
    };
  }, [artwork.image_url]);

  const handleInteract = async (type) => {
    if (!session) {
      setModal({ open: true, type: 'message', title: 'Login Required', message: 'Please sign in to like or save.' });
      return;
    }
    if (!supabase) { alert('Supabase not configured'); return; }
    setBusy(true);
    const optimistic = type === 'like' ? !liked : !saved;
    if (type === 'like') setLiked(optimistic);
    if (type === 'save') setSaved(optimistic);
    const { data: existing } = await supabase
      .from('interactions')
      .select('user_id, artwork_id, type')
      .eq('user_id', session.user.id)
      .eq('artwork_id', artwork.id)
      .eq('type', type)
      .maybeSingle();

    try {
      if (existing) {
        const { error } = await supabase
        .from('interactions')
        .delete()
        .eq('user_id', session.user.id)
        .eq('artwork_id', artwork.id)
        .eq('type', type);
        if (error) throw error;
      } else {
        const { error } = await supabase
        .from('interactions')
        .insert({ user_id: session.user.id, artwork_id: artwork.id, type });
        if (error) throw error;
        if (type === 'like') setBurst(true);
      }
      try {
        const { count: lc } = await supabase
          .from('interactions')
          .select('*', { count: 'exact', head: true })
          .eq('artwork_id', artwork.id)
          .eq('type', 'like');
        const { count: sc } = await supabase
          .from('interactions')
          .select('*', { count: 'exact', head: true })
          .eq('artwork_id', artwork.id)
          .eq('type', 'save');
        setLikeCount(lc || 0);
        setSaveCount(sc || 0);
      } catch {}
      onUpdate?.();
      setToast({ open: true, text: existing ? (type === 'like' ? 'Unliked' : 'Unsaved') : (type === 'like' ? 'Liked' : 'Saved') });
      playSuccessTone();
      setTimeout(() => setToast({ open: false, text: '' }), 1200);
    } catch (e) {
      setModal({ open: true, type: 'message', title: 'Action Failed', message: (e.message || String(e)) });
      if (type === 'like') setLiked(!optimistic);
      if (type === 'save') setSaved(!optimistic);
    }
    setBusy(false);
  };
  const handleDoubleTap = () => {
    if (!liked) handleInteract('like');
    setBurst(true);
  };

  const upiUrl = () => {
    const pa = encodeURIComponent(artwork.artist_upi || artwork.upi_id || artistUpi || '');
    const pn = encodeURIComponent(artwork.artist_name || artwork.title);
    const am = encodeURIComponent(String(artwork.price || 0));
    const cu = 'INR';
    return `upi://pay?pa=${pa}&pn=${pn}&am=${am}&cu=${cu}`;
  };

  const shareLink = () => {
    const url = typeof window !== 'undefined' ? window.location.origin + `/art/${artwork.id}` : '';
    const text = encodeURIComponent(`Check this artwork "${artwork.title}" on ART_NEXUS`);
    return `https://wa.me/?text=${text}%20${encodeURIComponent(url)}`;
  };

  const openSupportModal = async () => {
    const url = upiUrl();
    const qr = await QRCode.toDataURL(url, { margin: 1, width: 160 });
    setModal({ open: true, type: 'support', title: 'Support & Download', message: '', qrDataUrl: qr, upiUrl: url });
  };
  const downloadOriginal = async () => {
    if (!supabase) { window.open(artwork.image_url, '_blank'); return; }
    if (!purchased && !isFree) {
      setModal({ open: true, type: 'download', title: 'Support the Artist', message: 'This artwork is paid. Please support via UPI to unlock download.' });
      return;
    }
    try {
      const key = (() => {
        const idx = artwork.image_url.indexOf('/artworks/');
        if (idx === -1) return null;
        return artwork.image_url.substring(idx + '/artworks/'.length);
      })();
      if (!key) throw new Error('Invalid artwork storage path');
      const { data, error } = await supabase.storage.from('artworks').createSignedUrl(key, 60);
      if (error) throw error;
      window.open(data.signedUrl, '_blank');
    } catch {
      window.open(artwork.image_url, '_blank');
    }
    setToast({ open: true, text: 'Download started' });
    playSuccessTone();
    setTimeout(() => setToast({ open: false, text: '' }), 1200);
  };
  const confirmPaidAndDownload = async () => {
    if (!session || !supabase) return;
    const { error } = await supabase
      .from('purchases')
      .insert({ user_id: session.user.id, artwork_id: artwork.id });
    if (!error) {
      setPurchased(true);
      setModal({ open: false, type: null });
      await downloadOriginal();
    } else {
      setModal({ open: true, type: 'message', title: 'Unlock Failed', message: error.message });
    }
  };
  const closeModal = () => setModal({ open: false, type: null, title: '', message: '', qrDataUrl: null, upiUrl: null });
  useEffect(() => {
    const init = async () => {
      if (!supabase || !session?.user?.id) return;
      const uid = session.user.id;
      const { data: likeRow } = await supabase
        .from('interactions').select('type')
        .eq('user_id', uid).eq('artwork_id', artwork.id).eq('type', 'like').maybeSingle();
      const { data: saveRow } = await supabase
        .from('interactions').select('type')
        .eq('user_id', uid).eq('artwork_id', artwork.id).eq('type', 'save').maybeSingle();
      setLiked(!!likeRow);
      setSaved(!!saveRow);
      const { count: lc } = await supabase
        .from('interactions').select('*', { count: 'exact', head: true })
        .eq('artwork_id', artwork.id).eq('type', 'like');
      const { count: sc } = await supabase
        .from('interactions').select('*', { count: 'exact', head: true })
        .eq('artwork_id', artwork.id).eq('type', 'save');
      setLikeCount(lc || 0);
      setSaveCount(sc || 0);
      const { count: cc } = await supabase
        .from('comments').select('*', { count: 'exact', head: true })
        .eq('artwork_id', artwork.id);
      setCommentCount(cc || 0);
      const { data: purchaseRow } = await supabase
        .from('purchases').select('user_id')
        .eq('user_id', uid).eq('artwork_id', artwork.id).maybeSingle();
      setPurchased(!!purchaseRow || isFree);
      if (!artistUpi) {
        const { data: artist } = await supabase
          .from('profiles').select('upi_id')
          .eq('id', artwork.artist_id).maybeSingle();
        if (artist?.upi_id) setArtistUpi(artist.upi_id);
      }
    };
    init();
  }, [session?.user?.id, artwork.id]);

  return (
    <div className="glass card">
      <div className="canvas-wrap" onDoubleClick={handleDoubleTap}>
        <canvas ref={canvasRef} style={{ width: '100%', display: loading ? 'none' : 'block' }} />
        {loading && <img src={artwork.image_url} alt={artwork.title} style={{ width: '100%', display: 'block' }} />}
        <div className="shield-overlay" draggable="false" onContextMenu={(e) => e.preventDefault()} />
        {burst && (
          <div
            style={{
              position: 'absolute',
              inset: 0,
              display: 'grid',
              placeItems: 'center',
              pointerEvents: 'none',
              animation: 'burst 600ms ease-out'
            }}
            onAnimationEnd={() => setBurst(false)}
          >
            <Heart size={64} color="var(--neon-pink)" fill="var(--neon-pink)" />
          </div>
        )}
        <div className={`card-border ${overlayColor}`} />
        <div style={{ position: 'absolute', top: 8, right: 8, display: 'flex', gap: 8, alignItems: 'center' }}>
          <span className="glass" style={{ padding: '4px 8px', borderRadius: 8, fontSize: 12, maxWidth: 200, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{artwork.title}</span>
          <Link href={`/profile/${artwork.artist_id}`} className="brand-link glass" style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 12, padding: '4px 8px', borderRadius: 8 }}>
            <User size={12} color="#9aa0a6" />
            <span>{artwork.artist_name || 'Unknown'}</span>
          </Link>
          <span className="glass" style={{ padding: '4px 8px', borderRadius: 8, fontSize: 12 }}>{isFree ? 'Free' : `₹${artwork.price}`}</span>
        </div>
      </div>
      <div className="meta" style={{ padding: '8px 12px' }}>
        <div className="action-bar" style={{ display: 'grid', gridTemplateColumns: `repeat(${onProfilePage ? 8 : 6}, 1fr)`, gap: 8, alignItems: 'center', justifyItems: 'center', width: '100%' }}>
          <button className="btn action-btn" title="Like" onClick={() => handleInteract('like')} disabled={busy} style={{ position: 'relative' }}>
            <Heart size={12} color="var(--neon-pink)" fill={liked ? 'var(--neon-pink)' : 'none'} />
            {likeCount > 0 && <span style={{ position: 'absolute', top: -4, right: -4, background: 'var(--panel)', border: '1px solid var(--border)', borderRadius: 10, fontSize: 10, minWidth: 16, height: 16, display: 'grid', placeItems: 'center', padding: '0 3px' }}>{likeCount}</span>}
          </button>
          <button className="btn action-btn" title="Save to Vault" onClick={() => handleInteract('save')} disabled={busy} style={{ position: 'relative' }}>
            <Bookmark size={12} color="var(--neon-green)" fill={saved ? 'var(--neon-green)' : 'none'} />
            {saveCount > 0 && <span style={{ position: 'absolute', top: -4, right: -4, background: 'var(--panel)', border: '1px solid var(--border)', borderRadius: 10, fontSize: 10, minWidth: 16, height: 16, display: 'grid', placeItems: 'center', padding: '0 3px' }}>{saveCount}</span>}
          </button>
          <a className="btn action-btn" href={shareLink()} target="_blank" rel="noreferrer" title="Share">
            <Share2 size={12} color="#9aa0a6" />
          </a>
          <button className="btn action-btn" title="Comments" onClick={openCommentsModal} style={{ position: 'relative' }}>
            <MessageSquare size={12} color="#9aa0a6" />
            {commentCount > 0 && <span style={{ position: 'absolute', top: -4, right: -4, background: 'var(--panel)', border: '1px solid var(--border)', borderRadius: 10, fontSize: 10, minWidth: 16, height: 16, display: 'grid', placeItems: 'center', padding: '0 3px' }}>{commentCount}</span>}
          </button>
          {!isFree ? <button className="btn btn-primary action-btn" onClick={openSupportModal} style={{ fontSize: 12 }}><IndianRupee size={12} /> Support</button> : <div className="action-btn" />}
          <button className="btn action-btn" title="Download" onClick={downloadOriginal}><Download size={12} color="#9aa0a6" /></button>
          {onProfilePage ? (session?.user?.id === artwork.artist_id ? (
            <button className="btn action-btn" title="Delete Artwork" onClick={() => setModal({ open: true, type: 'delete', title: 'Delete Artwork', message: 'Are you sure you want to delete this artwork? This cannot be undone.' })}>
              <Trash2 size={12} color="#9aa0a6" />
            </button>
          ) : <div className="action-btn" />) : null}
          {onProfilePage ? (session?.user?.id === artwork.artist_id ? (
            <button className="btn action-btn" title="Edit Artwork" onClick={openEditModal}>
              <Pencil size={12} color="#9aa0a6" />
            </button>
          ) : <div className="action-btn" />) : null}
        </div>
      </div>
      {modal.open && typeof document !== 'undefined' && createPortal(
        (
          <div className="modal-overlay" onClick={closeModal}>
            <div className="glass modal" onClick={(e) => e.stopPropagation()}>
              <div className="modal-header">
                <div>{modal.title || 'Notice'}</div>
                <button className="btn" onClick={closeModal}>Close</button>
              </div>
              {modal.type === 'support' && (
                <div style={{ display: 'grid', gap: 10, justifyItems: 'center' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}><QrCode size={14} /> Scan to Pay (UPI)</div>
                  {modal.qrDataUrl && <img className="qr" src={modal.qrDataUrl} width={160} height={160} alt="UPI QR" />}
                  <div style={{ color: 'var(--muted)', fontSize: 12 }}>{modal.upiUrl}</div>
                  <div className="modal-actions">
                    <button className="btn btn-primary" onClick={confirmPaidAndDownload}><Download size={14} /> I paid, unlock</button>
                  </div>
                </div>
              )}
              {modal.type === 'download' && (
                <div>
                  <div style={{ color: 'var(--muted)' }}>{modal.message}</div>
                  <div className="modal-actions">
                    <button className="btn btn-primary" onClick={openSupportModal}><IndianRupee size={14} /> Support via UPI</button>
                    {isFree && <button className="btn" onClick={downloadOriginal}>Download Free</button>}
                  </div>
                </div>
              )}
              {modal.type === 'delete' && (
                <div>
                  <div style={{ color: 'var(--muted)' }}>{modal.message}</div>
                  <div className="modal-actions">
                    <button className="btn btn-primary" onClick={async () => {
                      if (!supabase || !session?.user?.id) return;
                      if (session.user.id !== artwork.artist_id) {
                        setModal({ open: true, type: 'message', title: 'Not Allowed', message: 'Only the author can delete this artwork.' });
                        return;
                      }
                      try {
                        const key = (() => {
                          const idx = artwork.image_url.indexOf('/artworks/');
                          if (idx === -1) return null;
                          return artwork.image_url.substring(idx + '/artworks/'.length);
                        })();
                        if (key) {
                          await supabase.storage.from('artworks').remove([key]);
                        }
                        await supabase.from('interactions').delete().eq('artwork_id', artwork.id);
                        await supabase.from('purchases').delete().eq('artwork_id', artwork.id);
                        const { error } = await supabase
                          .from('artworks')
                          .delete()
                          .eq('id', artwork.id)
                          .eq('artist_id', session.user.id);
                        if (error) throw error;
                        setModal({ open: false, type: null });
                        onUpdate?.();
                      } catch (e) {
                        setModal({ open: true, type: 'message', title: 'Delete Failed', message: (e.message || String(e)) });
                      }
                    }}><Trash2 size={14} /> Confirm Delete</button>
                    <button className="btn" onClick={closeModal}>Cancel</button>
                  </div>
                </div>
              )}
              {modal.type === 'edit' && (
                <div style={{ display: 'grid', gap: 10 }}>
                  <label><div>Title</div><input className="glass" value={edit.title} onChange={(e) => setEdit(prev => ({ ...prev, title: e.target.value }))} style={{ width: '100%', padding: 10, borderRadius: 10, border: '1px solid var(--border)', background: 'rgba(255,255,255,0.02)', color: 'var(--text)' }} /></label>
                  <label><div>Access</div>
                    <select className="glass" value={edit.isFree ? 'free' : 'paid'} onChange={(e) => setEdit(prev => ({ ...prev, isFree: e.target.value === 'free' }))} style={{ width: '100%', padding: 10, borderRadius: 10, border: '1px solid var(--border)', background: 'rgba(255,255,255,0.02)', color: 'var(--text)' }}>
                      <option value="free">Free</option>
                      <option value="paid">Paid</option>
                    </select>
                  </label>
                  {!edit.isFree && <label><div>Price (₹)</div><input className="glass" type="number" min="0" value={edit.price} onChange={(e) => setEdit(prev => ({ ...prev, price: e.target.value }))} style={{ width: '100%', padding: 10, borderRadius: 10, border: '1px solid var(--border)', background: 'rgba(255,255,255,0.02)', color: 'var(--text)' }} /></label>}
                  <label><div>Description</div><textarea className="glass" rows={3} value={edit.description} onChange={(e) => setEdit(prev => ({ ...prev, description: e.target.value }))} style={{ width: '100%', padding: 10, borderRadius: 10, border: '1px solid var(--border)', background: 'rgba(255,255,255,0.02)', color: 'var(--text)' }} /></label>
                  <label><div>Your UPI ID</div><input className="glass" value={edit.upiId} onChange={(e) => setEdit(prev => ({ ...prev, upiId: e.target.value }))} placeholder="artist@upi" style={{ width: '100%', padding: 10, borderRadius: 10, border: '1px solid var(--border)', background: 'rgba(255,255,255,0.02)', color: 'var(--text)' }} /></label>
                  <div className="modal-actions">
                    <button className="btn btn-primary" onClick={saveEdit}>Save</button>
                    <button className="btn" onClick={closeModal}>Cancel</button>
                  </div>
                </div>
              )}
              {modal.type === 'comments' && (
                <div style={{ display: 'grid', gap: 10 }}>
                  <div style={{ display: 'grid', gap: 8, maxHeight: 260, overflow: 'auto' }}>
                    {comments.length === 0 && <div style={{ color: 'var(--muted)' }}>No comments yet</div>}
                    {comments.map((c) => (
                      <div key={c.id} className="glass" style={{ padding: 10 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <img src={(c.profiles && c.profiles.avatar_url) || 'https://api.dicebear.com/7.x/initials/svg?seed=' + ((c.profiles && c.profiles.username) || 'User')} alt="avatar" width={28} height={28} style={{ borderRadius: 8, border: '1px solid var(--border)' }} />
                          <div style={{ fontWeight: 700 }}>{(c.profiles && c.profiles.username) || 'User'}</div>
                          <div style={{ marginLeft: 'auto', color: 'var(--muted)', fontSize: 12 }}>{new Date(c.created_at).toLocaleString()}</div>
                        </div>
                        <div style={{ marginTop: 6 }}>{c.content}</div>
                      </div>
                    ))}
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr auto', gap: 8 }}>
                    <input className="glass" value={commentText} onChange={(e) => setCommentText(e.target.value)} placeholder="Write a comment..." style={{ width: '100%', padding: 10, borderRadius: 10, border: '1px solid var(--border)', background: 'rgba(255,255,255,0.02)', color: 'var(--text)' }} />
                    <button className="btn btn-primary" onClick={postComment}>Post</button>
                  </div>
                </div>
              )}
              {modal.type === 'message' && (
                <div>
                  <div style={{ color: 'var(--muted)' }}>{modal.message}</div>
                </div>
              )}
            </div>
          </div>
        ),
        document.body
      )}
      {toast.open && typeof document !== 'undefined' && createPortal(
        (
          <div className="toast">
            <span style={{ fontWeight: 700 }}>Success</span>
            <span style={{ color: 'var(--muted)' }}>{toast.text}</span>
          </div>
        ),
        document.body
      )}
    </div>
  );
}
