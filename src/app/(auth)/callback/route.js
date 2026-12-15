import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient, hasServiceRoleKey } from '@/lib/supabase/admin';

export async function GET(request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get('code');
  const rawNext = searchParams.get('next');
  const nextPath =
    rawNext && rawNext.startsWith('/') && !rawNext.startsWith('//') && rawNext !== '/'
      ? rawNext
      : '/dashboard';

  if (code) {
    const supabase = await createClient();
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);

    if (!error) {
      let user = data?.user ?? null;
      if (!user) {
        const userRes = await supabase.auth.getUser();
        user = userRes.data?.user ?? null;
      }

      let isFirstTimeGoogle = false;

      if (user) {
        const db = hasServiceRoleKey() ? createAdminClient() : supabase;
        const googleName = String(
          user.user_metadata?.full_name || user.user_metadata?.name || ''
        ).trim();
        const googleAvatar = String(
          user.user_metadata?.avatar_url || user.user_metadata?.picture || ''
        ).trim();

        const { data: existingProfile } = await db
          .from('profiles')
          .select('id, full_name, avatar_url')
          .eq('id', user.id)
          .maybeSingle();

        if (!existingProfile) {
          await db.from('profiles').insert({
            id: user.id,
            full_name: googleName || null,
            avatar_url: googleAvatar || null,
          });
        } else {
          const patch = {};
          if (!existingProfile.full_name && googleName) {
            patch.full_name = googleName;
          }
          if (!existingProfile.avatar_url && googleAvatar) {
            patch.avatar_url = googleAvatar;
          }
          if (Object.keys(patch).length > 0) {
            await db.from('profiles').update(patch).eq('id', user.id);
          }
        }

        const isGoogleProvider =
          user.app_metadata?.provider === 'google' ||
          (Array.isArray(user.app_metadata?.providers) &&
            user.app_metadata.providers.includes('google'));

        const createdMs = user.created_at
          ? new Date(user.created_at).getTime()
          : 0;
        const isNewlyCreated =
          createdMs > 0 && Date.now() - createdMs < 2 * 60 * 1000;

        isFirstTimeGoogle = Boolean(
          isGoogleProvider && (!existingProfile || isNewlyCreated)
        );
      }

      const redirectUrl = new URL(`${origin}${nextPath}`);
      if (isFirstTimeGoogle) {
        redirectUrl.searchParams.set('welcome_google', '1');
      }

      return NextResponse.redirect(redirectUrl.toString());
    }
  }

  return NextResponse.redirect(`${origin}/login?error=oauth_failed`);
}
