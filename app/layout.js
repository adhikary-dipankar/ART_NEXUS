import './globals.css';
import NavBar from '@/components/NavBar';
import Footer from '@/components/Footer';
export const metadata = {
  title: 'ART_NEXUS (India Edition)',
  description: 'Cyber-Vault for Indian creators to host, protect, and monetize art'
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link href="https://fonts.googleapis.com/css2?family=Rajdhani:wght@500;700&display=swap" rel="stylesheet" />
        <style>{`*, .brand { font-family: Rajdhani, ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, Helvetica, Arial; } :root { --accent: var(--indigo-600); }`}</style>
        <NavBar />
        <div className="neon-bg" />
        <main className="container">
          {children}
        </main>
        <Footer />
      </body>
    </html>
  );
}
