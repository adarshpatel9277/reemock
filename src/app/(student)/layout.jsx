import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import ReferralAutoClaim from '@/components/ReferralAutoClaim';
import SingleDeviceGuard from '@/components/SingleDeviceGuard';

export default function StudentLayout({ children }) {
  return (
    <div className="flex min-h-screen flex-col overflow-x-clip bg-[#F8FAFC] text-[#0E1324]">
      <Navbar />
      <SingleDeviceGuard />
      <ReferralAutoClaim />
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:py-8">
        {children}
      </main>
      <Footer />
    </div>
  );
}
