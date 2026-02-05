'use client';
import { useEffect, useState } from 'react';
import { Share2, MessageCircle, Send, Link2, Mail } from 'lucide-react';

export default function Footer() {
  const [url, setUrl] = useState('');
  useEffect(() => {
    setUrl(window.location.href);
  }, []);
  const text = encodeURIComponent('Check out this page on ART_NEXUS');
  const wa = `https://wa.me/?text=${text}%20${encodeURIComponent(url)}`;
  const tw = `https://twitter.com/intent/tweet?text=${text}&url=${encodeURIComponent(url)}`;
  const li = `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`;
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      // lightweight mobile-friendly feedback
      const node = document.createElement('div');
      node.className = 'toast';
      node.innerHTML = '<span style="font-weight:700">Link</span><span style="color:var(--muted)">Copied to clipboard</span>';
      document.body.appendChild(node);
      setTimeout(() => node.remove(), 1200);
    } catch {}
  };
  return (
    <footer className="footer">
      <div style={{ fontWeight: 700 }}>© ART_NEXUS</div>
      <div className="footer-actions" aria-label="Share and contact actions">
        <a className="btn icon-btn" href={wa} target="_blank" rel="noreferrer"><MessageCircle size={14} /> <span>WhatsApp</span></a>
        <a className="btn icon-btn" href={tw} target="_blank" rel="noreferrer"><Send size={14} /> <span>X/Twitter</span></a>
        <a className="btn icon-btn" href={li} target="_blank" rel="noreferrer"><Share2 size={14} /> <span>LinkedIn</span></a>
        <button className="btn icon-btn" onClick={copy}><Link2 size={14} /> <span>Copy Link</span></button>
        <a className="btn icon-btn" href="/contact"><Mail size={14} /> <span>Contact</span></a>
      </div>
    </footer>
  );
}
