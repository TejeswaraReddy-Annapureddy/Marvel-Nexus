import { Link } from 'react-router-dom';
import { TmdbAttribution } from '../components/TmdbAttribution';
import { useDocumentMeta } from '../hooks/useDocumentMeta';

export default function Privacy() {
  useDocumentMeta('Privacy and credits','How Marvel Nexus handles account information, viewing history and watch plans.');
  return <article className="mx-auto max-w-2xl space-y-5 leading-relaxed">
    <h1 className="font-display text-5xl font-extrabold">Privacy and credits</h1>
    <h2 className="text-xl font-semibold">On this browser</h2>
    <p>Guest history and saved plans stay in browser storage. Your region and theme are local preferences. Clearing site data can erase unsynced changes. Export first.</p>
    <h2 className="text-xl font-semibold">When you sign in</h2>
    <p>Google handles sign-in. Supabase manages your identity, including email and profile information, and stores account progress and plans. A browser copy supports offline changes. Only merge guest history if it belongs to you.</p>
    <h2 className="text-xl font-semibold">How long we keep data</h2>
    <p>We keep your account data until you delete your Marvel Nexus account. You can reset your progress or remove a saved plan sooner. An older copy of progress imported during an upgrade may remain until you reset or replace your history or delete your account.</p>
    <p>Browser copies can remain until you clear site data, even after signing out. On a shared device, sync first, sign out and clear site data. Keep exported files private. Copies in provider backups may persist until the provider expires those backups under its retention policy.</p>
    <h2 className="text-xl font-semibold">Your controls</h2>
    <p>In <Link className="underline" to="/my-nexus">My Nexus</Link>, choose Export account data while signed in and online, or Export browser copy for local changes. Guests can use Export progress.</p>
    <p>Under Your data, choose Reset progress and confirm to clear watch statuses and episode selections. Your saved plan stays. If signed in, wait for Synced before switching devices.</p>
    <p>For permanent deletion, sign in again and within ten minutes choose Delete account and type DELETE. This removes the app account, profile, plans and history, including unsynced account changes here. Your Google account remains intact. Clear other devices and downloaded copies separately.</p>
    <h2 className="text-xl font-semibold">Contact the project</h2>
    <p>Marvel Nexus is run by Tejeswara Reddy. For support, privacy requests or concerns about your data, email <a className="break-words underline" href="mailto:tejeswarreddy134@gmail.com">tejeswarreddy134@gmail.com</a>. You can contact me even if you cannot sign in.</p>
    <p>For bug reports and feature requests, see <a className="underline" href="https://github.com/TejeswaraReddy-Annapureddy">GitHub</a>. Keep personal details, screenshots of account information and exported data out of public posts.</p>
    <p>For private enquiries, message me on <a className="underline" href="https://www.linkedin.com/in/tejeswara-reddy/">LinkedIn</a>. Never send passwords or sign-in codes.</p>
    <h2 className="text-xl font-semibold">Services and credits</h2>
    <p>Vercel hosts the app. TMDB provides posters, backdrops, synopses and cast data. Fonts load from Google. These providers receive network details such as your IP address when your browser requests files. Their logs and backups may have separate retention periods.</p>
    <p>Marvel Nexus is an independent fan project. Film and television artwork and trademarks belong to their respective owners. Viewing orders and recommendations are editorial.</p>
    <TmdbAttribution />
  </article>;
}
