import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import BookmarksClient from '@/components/BookmarksClient';

export const dynamic = 'force-dynamic';

export default async function BookmarksPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect('/sign-in');
  }

  const { data: bookmarks } = await supabase
    .from('bookmarks')
    .select(
      'question_id, created_at, questions(id, section_name, question_en, question_hi, options_en, options_hi, correct_option, explanation_en, explanation_hi, image_url, mock_tests(title))'
    )
    .eq('user_id', user.id)
    .order('created_at', { ascending: false });

  return (
    <BookmarksClient
      initialBookmarks={bookmarks ?? []}
      userId={user.id}
    />
  );
}
