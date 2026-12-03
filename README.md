# Tekvio Digitals

Run `npm run dev` with Node.js 22, then open http://localhost:3000.
Visit http://localhost:3000/admin directly to view the private inquiry dashboard.
While the dashboard is open, it checks for new inquiries every 30 seconds.

## Connect Supabase

1. In the Supabase SQL Editor, run `supabase/inquiries.sql` to create the private inquiry table.
2. Copy `.env.example` to `.env` if the local file does not already exist.
3. Set `SUPABASE_URL` to the project URL and `SUPABASE_SECRET_KEY` to a server secret key. A legacy `service_role` key also works.
4. Set `ADMIN_USERNAME` and `ADMIN_PASSWORD` for the browser sign-in prompt, then restart the local server.

For Vercel, set the same variables in the project's environment settings. The included Vercel configuration serves the public site and routes `/admin` to the protected dashboard. Use a unique password for the deployed dashboard and access it over HTTPS.
