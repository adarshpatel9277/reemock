import Link from 'next/link';
import {
  BookOpen,
  Brain,
  Calculator,
  CheckCircle2,
  GraduationCap,
  Keyboard,
  ShieldCheck,
  Sparkles,
  Swords,
  Target,
} from 'lucide-react';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import { LAST_UPDATED, SITE_NAME, SITE_URL } from '@/lib/site-config';

export const generateMetadata = () => ({
  title: `About ${SITE_NAME} — Zero Noise. Pure Practice.`,
  description: `Learn about ${SITE_NAME}, an independent bilingual (English + Hindi) CBT mock test, PYQ, and NEP-2020 university exam preparation platform for Indian students.`,
});

const OFFERINGS = [
  {
    icon: CheckCircle2,
    title: '10,000+ Verified Bilingual Questions',
    desc: 'Every question is structured in clean English and Hindi with server-verified answer keys and detailed solutions available after submission.',
  },
  {
    icon: Target,
    title: '8 Competitive Exam Categories',
    desc: 'SSC, Police, Railways, Banking, UPSC & State PSC, Teaching, Defence, and Engineering & Medical — organized cleanly by exam and subject.',
  },
  {
    icon: GraduationCap,
    title: 'University (NEP-2020) Practice',
    desc: 'Dedicated practice across B.A., B.Sc., B.C.A., B.Com., and B.B.A. for Semesters 1–6, covering even-semester MCQ mocks and odd-semester theory formats.',
  },
  {
    icon: Calculator,
    title: 'Free Speed Maths Gym & Typing Test',
    desc: 'Zero-distraction, browser-based calculation drills and an SSC / UP Police / High Court typing speed simulator — free forever with no login paywall.',
  },
  {
    icon: Brain,
    title: 'Smart Revision & Analytics',
    desc: 'Memory Rescue (spaced repetition), Mistake Notebook, weak-section analytics, Question-Only PYQ Library, and real-time 1v1 Battle Rooms.',
  },
  {
    icon: Swords,
    title: 'Exam-Hall Fullscreen CBT Engine',
    desc: 'Live EN/HI toggle, question palette, mark-for-review workflow, server-calculated marking schemes, and fair server-clock deadlines.',
  },
];

const CATEGORIES = [
  'SSC',
  'Police',
  'Railways',
  'Banking',
  'UPSC & State PSC',
  'Teaching',
  'Defence',
  'Engineering & Medical',
];

export default function AboutPage() {
  return (
    <div className="flex min-h-screen flex-col bg-white text-[#0E1324]">
      <Navbar />
      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-10 sm:px-6 sm:py-14">
        <div className="border-b border-[#E2E8F0] pb-8">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="inline-block rounded-full bg-[#FFF7ED] px-3 py-1 text-xs font-bold text-[#FF6B00]">
              About {SITE_NAME}
            </span>
            <span className="inline-block rounded-full border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-1 text-xs font-medium text-slate-600">
              Last Updated: {LAST_UPDATED}
            </span>
          </div>

          <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-[#0E1324] sm:text-4xl">
            Zero Noise. Pure Practice.
          </h1>
          <p className="mt-4 text-base leading-relaxed text-slate-600">
            {SITE_NAME} ({SITE_URL.replace(/^https?:\/\//, '')}) is an
            independent, distraction-free exam preparation platform built for
            Indian students preparing for competitive government exams and
            NEP-2020 university semester examinations. No cluttered pop-ups, no
            noisy video feeds — just focused bilingual CBT practice and honest
            analytics.
          </p>

          <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              { value: '10,000+', label: 'Bilingual Questions' },
              { value: '8', label: 'Exam Categories' },
              { value: '5 × 6', label: 'University Semesters' },
              { value: '₹9', label: 'Category / Course Pass' },
            ].map((stat) => (
              <div
                key={stat.label}
                className="rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 text-center"
              >
                <p className="text-xl font-extrabold text-[#0E1324]">
                  {stat.value}
                </p>
                <p className="mt-0.5 text-xs font-medium text-slate-600">
                  {stat.label}
                </p>
              </div>
            ))}
          </div>
        </div>

        <section className="mt-10 space-y-5">
          <h2 className="text-2xl font-extrabold text-[#0E1324]">
            What {SITE_NAME} Offers
          </h2>
          <div className="grid gap-4 sm:grid-cols-2">
            {OFFERINGS.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-5"
                >
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white text-[#FF6B00] border border-[#E2E8F0]">
                    <Icon className="h-4.5 w-4.5" />
                  </div>
                  <h3 className="mt-3 text-sm font-extrabold text-[#0E1324]">
                    {item.title}
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                    {item.desc}
                  </p>
                </div>
              );
            })}
          </div>

          <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
              8 Competitive Exam Categories Covered
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              {CATEGORIES.map((cat) => (
                <span
                  key={cat}
                  className="rounded-full border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-1 text-xs font-semibold text-[#0E1324]"
                >
                  {cat}
                </span>
              ))}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Link
              href="/speed-maths"
              className="flex items-start gap-3 rounded-2xl border border-[#E2E8F0] bg-white p-5 transition hover:border-[#FF6B00]"
            >
              <Calculator className="mt-0.5 h-5 w-5 shrink-0 text-[#FF6B00]" />
              <div>
                <p className="text-sm font-bold text-[#0E1324]">Speed Maths Gym</p>
                <p className="mt-0.5 text-xs text-slate-600">
                  Free mental calculation drills for SSC, Banking &amp; Railways.
                </p>
              </div>
            </Link>
            <Link
              href="/typing-test"
              className="flex items-start gap-3 rounded-2xl border border-[#E2E8F0] bg-white p-5 transition hover:border-[#FF6B00]"
            >
              <Keyboard className="mt-0.5 h-5 w-5 shrink-0 text-[#FF6B00]" />
              <div>
                <p className="text-sm font-bold text-[#0E1324]">
                  Typing Test Simulator
                </p>
                <p className="mt-0.5 text-xs text-slate-600">
                  Free English &amp; Hindi skill test practice with mistake rules.
                </p>
              </div>
            </Link>
          </div>
        </section>

        <section className="mt-10 rounded-2xl border border-[#FF6B00]/30 bg-[#FFF7ED] p-6">
          <div className="flex items-center gap-2 text-[#FF6B00]">
            <Sparkles className="h-4.5 w-4.5" />
            <h2 className="text-lg font-extrabold text-[#0E1324]">
              Transparent, Student-First Pricing
            </h2>
          </div>
          <p className="mt-2 text-sm leading-relaxed text-slate-700">
            Every new account starts with a <strong>24-hour free trial</strong>{' '}
            so you can experience the real CBT interface before paying a rupee.
            After that, unlock only what you need: <strong>₹9</strong> for any
            30-day Competitive Exam Category or University Course pass, or{' '}
            <strong>₹29</strong> for the Complete University Pass covering all 5
            courses across Semesters 1–6. Speed Maths and Typing Test stay free
            forever, with zero auto-renewals or hidden subscriptions.
          </p>
        </section>

        <section className="mt-10 rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-5">
          <div className="flex items-start gap-3">
            <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#0E1324]" />
            <div>
              <h2 className="text-sm font-extrabold text-[#0E1324]">
                Independent Platform &amp; Non-Affiliation Notice
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">
                {SITE_NAME} is an independent educational practice platform and
                is <strong>not affiliated with, endorsed by, or connected to</strong>{' '}
                SSC, UPSC, NTA, RRB, IBPS, UP Police, any State PSC, or any
                government body or university. All exam names and abbreviations
                are used strictly for identification and preparation purposes.
              </p>
            </div>
          </div>
        </section>

        <div className="mt-10 flex flex-wrap gap-3">
          <Link
            href="/exams"
            className="inline-flex items-center gap-2 rounded-xl bg-[#FF6B00] px-6 py-3 text-sm font-bold text-white transition hover:bg-[#E65C00]"
          >
            <BookOpen className="h-4 w-4" />
            <span>Explore Mock Tests</span>
          </Link>
          <Link
            href="/contact"
            className="inline-flex items-center gap-2 rounded-xl border border-[#E2E8F0] bg-white px-6 py-3 text-sm font-bold text-[#0E1324] transition hover:border-[#FF6B00] hover:text-[#FF6B00]"
          >
            <span>Contact Us</span>
          </Link>
        </div>
      </main>
      <Footer />
    </div>
  );
}
