'use client';

import { useState } from 'react';
import { BookOpen } from 'lucide-react';
import SyllabusDrawer from '@/components/SyllabusDrawer';

export default function SyllabusDrawerTrigger({
  category,
  subExam,
  label = 'Full Syllabus & Pattern',
  className = '',
}) {
  const [isOpen, setIsOpen] = useState(false);

  if (!category || !subExam) return null;

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className={
          className ||
          'inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-md border border-[#E2E8F0] bg-white px-4 text-xs font-bold text-[#0E1324] transition hover:border-[#FF6B00] hover:bg-[#FFF7ED] hover:text-[#FF6B00] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF6B00]'
        }
      >
        <BookOpen className="h-3.5 w-3.5" />
        <span>{label}</span>
      </button>

      <SyllabusDrawer
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
        category={category}
        subExam={subExam}
      />
    </>
  );
}
