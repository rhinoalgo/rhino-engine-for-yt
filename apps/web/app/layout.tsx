import { Orbitron, Rajdhani, JetBrains_Mono } from 'next/font/google';

const orbitron = Orbitron({
  subsets: ['latin'],
  weight: ['600', '700', '800', '900'],
  variable: '--font-head',
});

const rajdhani = Rajdhani({
  subsets: ['latin'],
  weight: ['500', '600', '700'],
  variable: '--font-ui',
});

const mono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '700', '800'],
  variable: '--font-mono',
});

export const metadata = {
  title: 'RHINO ALGO // Full-Session Market Intelligence Engine',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${orbitron.variable} ${rajdhani.variable} ${mono.variable}`}>
      <body
        style={{
          margin: 0,
          padding: 0,
          width: '100vw',
          height: '100vh',
          overflow: 'hidden',
          background: '#04070d',
          color: '#eef6ff',
          fontFamily: 'var(--font-ui), sans-serif',
        }}
      >
        {children}
      </body>
    </html>
  );
}
