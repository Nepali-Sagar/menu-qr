# Supabase Auth setup

## Local environment

1. Copy `.env.example` to `.env.local`.
2. In Supabase, open **Project Settings → API** and copy the **Project URL** and **anon/public key** into `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
3. Set `NEXT_PUBLIC_SITE_URL=http://localhost:3000`.
4. Restart `npm run dev` after changing environment variables.

The anon/public key is intended for browser use and is protected by the database's RLS policies. Never add a service-role key to this app.

## Auth URL configuration

In the Supabase dashboard, open **Authentication → URL Configuration**:

- Set **Site URL** to `http://localhost:3000` for local testing.
- Add `http://localhost:3000/**` to **Redirect URLs**.
- Before production, change **Site URL** to the exact deployed address, for example `https://your-project.vercel.app`, and add `https://your-project.vercel.app/**` to **Redirect URLs**.
- Keep the localhost redirect while developing. For production, prefer exact deployed URLs over broad wildcards.

The app sends signup confirmation and password recovery links through `/auth/callback`; that route exchanges the one-time code and returns the owner to the correct page.

## Email confirmation and sending limits

- For private local testing where you create the pilot accounts yourself, you can turn **Confirm email** off in **Authentication → Providers → Email** to log in immediately without consuming confirmation emails.
- For public self-service signup, turn confirmation on and configure a reliable email provider before launch.
- Supabase's built-in email provider is for testing and is currently limited to **2 emails per hour per project**. Signup confirmation and password recovery both use this quota. Supabase also applies per-address cooldowns and other Auth rate limits; check **Authentication → Rate Limits** for the current project settings.
- Configure custom SMTP before depending on signup or password recovery emails for real users.

References:

- [Supabase Auth rate limits](https://supabase.com/docs/guides/auth/rate-limits)
- [Supabase Auth redirect URLs](https://supabase.com/docs/guides/auth/redirect-urls)
- [Supabase Auth email templates](https://supabase.com/docs/guides/auth/auth-email-templates)
