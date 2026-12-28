import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import HeroSection from '@/components/home/HeroSection';
import ExamSelectionBar from '@/components/home/ExamSelectionBar';
import UniversityCoursesBar from '@/components/home/UniversityCoursesBar';
import FeaturesSection from '@/components/home/FeaturesSection';
import PopularTestsSection from '@/components/home/PopularTestsSection';
import PlatformHighlights from '@/components/home/PlatformHighlights';
import {
  getCachedPopularMocks,
  getExamCategories,
  getExams,
  getLiveTests,
  getPassPlans,
  getTestimonials,
  getUniversityCourses,
} from '@/lib/cachedData';

export const revalidate = 3600;

export default async function HomePage() {
  const [
    rawCategories,
    rawExams,
    universityCourses,
    popularTests,
    liveTests,
    passPlans,
    testimonials,
  ] = await Promise.all([
    getExamCategories(),
    getExams(),
    getUniversityCourses(),
    getCachedPopularMocks(),
    getLiveTests(),
    getPassPlans(),
    getTestimonials(),
  ]);

  const examsByCatId = new Map();
  for (const ex of rawExams) {
    if (!examsByCatId.has(ex.category_id)) examsByCatId.set(ex.category_id, []);
    examsByCatId.get(ex.category_id).push(ex);
  }
  const categories = rawCategories.map((cat) => ({
    ...cat,
    exams: examsByCatId.get(cat.id) ?? [],
  }));

  return (
    <div className="flex min-h-screen flex-col bg-white text-[#101827]">
      <Navbar />

      <main className="flex-1">
        <HeroSection />
        <ExamSelectionBar categories={categories} />
        <UniversityCoursesBar courses={universityCourses} />
        <FeaturesSection />
        <PopularTestsSection tests={popularTests} />
        <PlatformHighlights
          liveTests={liveTests.slice(0, 3)}
          passPlans={passPlans}
          testimonials={testimonials}
        />
      </main>

      <Footer />
    </div>
  );
}
