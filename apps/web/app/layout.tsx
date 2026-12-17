import { Inter, JetBrains_Mono } from 'next/font/google';

const inter = Inter({ subsets: ['latin'], variable: '--font-inter' });
const mono = JetBrains_Mono({ subsets: ['latin'], variable: '--font-mono' });

export const metadata = {
  title: 'RHINO ALGO // Full-Session Market Intelligence Engine',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${inter.variable} ${mono.variable}`}>
      <body
        style={{
          margin: 0,
          minHeight: '100vh',
          background: '#05080f',
          color: '#e2e8f0',
          fontFamily: 'var(--font-inter), system-ui, sans-serif',
          overflowX: 'hidden',
        }}
      >
        {children}
      </body>
    </html>
  );
}
