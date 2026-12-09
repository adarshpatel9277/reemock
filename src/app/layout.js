import { Geist, Geist_Mono } from 'next/font/google';
import TopProgressBar from '@/components/TopProgressBar';
import './globals.css';

const geistSans = Geist({
  variable: '--font-geist-sans',
  subsets: ['latin'],
});

const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  subsets: ['latin'],
});

export const metadata = {
  title: 'Null Mock — Zero Noise. Pure Practice.',
  description:
    'Bilingual (English + Hindi) Indian competitive exam mock tests, TCS iON-style CBT practice, and PYQ library.',
};

export default function RootLayout({ children }) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full bg-slate-950 font-sans text-slate-100 antialiased">
        <TopProgressBar />
        {children}
      </body>
    </html>
  );
}
