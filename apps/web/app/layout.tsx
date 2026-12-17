export const metadata = {
  title: 'Full-Session Market Intelligence Engine',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body style={{ background: '#0b0e14', color: '#e6edf3', fontFamily: 'system-ui, sans-serif', margin: 0, padding: '24px' }}>
        {children}
      </body>
    </html>
  );
}
