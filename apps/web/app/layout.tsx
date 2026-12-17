import { Inter, JetBrains_Mono } from 'next/font/google';

const inter = Inter({ subsets: ['latin'], variable: '--font-inter' });
const mono = JetBrains_Mono({ subsets: ['latin'], variable: '--font-mono' });

export const metadata = {
  title: 'RHINO ALGO · Full-Session Market Intelligence Engine',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${inter.variable} ${mono.variable}`}>
      <body
        style={{
          margin: 0,
          minHeight: '100vh',
          background:
            'radial-gradient(circle at 15% 10%, rgba(0, 229, 255, 0.12), transparent 35%), radial-gradient(circle at 85% 20%, rgba(124, 58, 237, 0.14), transparent 40%), #05070c',
          color: '#e6edf3',
          fontFamily: 'var(--font-inter), system-ui, sans-serif',
          overflowX: 'hidden',
        }}
      >
        {children}
      </body>
    </html>
  );
}
