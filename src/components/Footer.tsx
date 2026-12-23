import { cacheLife } from "next/cache";
import Link from "next/link";

// The year is cached rather than read per request, so pages stay static.
// 'days' re-checks it about once a day, so it rolls over soon after 1 January
// even if nothing has been published.
async function CurrentYear() {
  "use cache";
  cacheLife("days");
  return <>{new Date().getFullYear()}</>;
}

const Footer = () => {
  return (
    <footer className="mx-auto flex w-full max-w-2xl flex-wrap items-center justify-between gap-4 border-t border-border px-5 py-8 text-sm text-muted">
      <p>
        <strong className="font-semibold text-foreground">Poesitor</strong> © <CurrentYear /> Abdulazeem Bakare
      </p>
      <Link href="/feed.xml" className="hover:underline">
        RSS
      </Link>
    </footer>
  );
};

export default Footer;
