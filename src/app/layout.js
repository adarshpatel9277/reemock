import { Inter, Noto_Sans_Devanagari, Geist_Mono } from 'next/font/google';
import TopProgressBar from '@/components/TopProgressBar';
import PwaInstallPrompt from '@/components/PwaInstallPrompt';
import './globals.css';

const inter = Inter({
  variable: '--font-inter',
  subsets: ['latin'],
  display: 'swap',
});

const devanagari = Noto_Sans_Devanagari({
  variable: '--font-devanagari',
  subsets: ['devanagari'],
  weight: ['400', '500', '600', '700', '800'],
  display: 'swap',
});

const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  subsets: ['latin'],
});

export const metadata = {
  title: 'ReeMock — Zero Noise. Pure Practice.',
  description:
    'Bilingual (English + Hindi) Indian competitive exam mock tests, real CBT exam interface, PYQ library, and detailed accuracy analysis.',
  manifest: '/manifest.json',
  icons: {
    icon: '/icons/icon.svg',
    apple: '/icons/icon.svg',
  },
};

export const viewport = {
  themeColor: '#F36B21',
};

export default function RootLayout({ children }) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${devanagari.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full bg-white font-sans text-[#101827] antialiased">
        <TopProgressBar />
        {children}
        <PwaInstallPrompt />
      </body>
    </html>
  );
}
