import Image from "next/image";
import Link from "next/link";

const links = [
  { href: "/about", label: "About" },
  { href: "/projects", label: "Projects" },
  { href: "/work-with-me", label: "Work with me" },
];

const Header = () => {
  return (
    <header className="mx-auto flex w-full max-w-2xl flex-wrap items-center justify-between gap-x-6 gap-y-3 px-5 pt-8">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:rounded focus:bg-background focus:px-3 focus:py-2"
      >
        Skip to content
      </a>
      <Link href="/" className="inline-block" aria-label="Poesitor home">
        <Image
          src={"/poesitor-logo-light.svg"}
          width={140}
          height={50}
          alt=""
          className="logo-dark h-auto"
          loading="eager"
        />
        <Image
          src={"/poesitor-logo-dark.svg"}
          width={140}
          height={50}
          alt=""
          className="logo-light h-auto"
          loading="eager"
        />
      </Link>
      <nav aria-label="Main">
        <ul className="flex flex-wrap gap-x-5 gap-y-2 text-sm font-medium">
          {links.map((link) => (
            <li key={link.href}>
              <Link href={link.href} className="inline-flex min-h-11 items-center hover:underline underline-offset-4">
                {link.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </header>
  );
};

export default Header;
