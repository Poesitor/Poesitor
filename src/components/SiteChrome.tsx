import type { ReactNode } from "react";
import Footer from "./Footer";
import Header from "./Header";

export default function SiteChrome({ children }: { children: ReactNode }) {
  return (
    <>
      <Header />
      <main id="main" className="mx-auto w-full max-w-2xl flex-1 px-5 py-10">
        {children}
      </main>
      <Footer />
    </>
  );
}
