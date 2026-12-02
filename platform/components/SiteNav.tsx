"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  { href: "/", label: "Run a review" },
  { href: "/results", label: "Benchmark results" },
  { href: "/about", label: "About" },
] as const;

export default function SiteNav() {
  const pathname = usePathname();

  return (
    <header className="site-header">
      <div className="container header-inner">
        <Link href="/" className="brand" aria-label="acrdl home">
          <span className="brand-mark" aria-hidden="true">a</span>
          <span className="brand-text">
            <strong>acrdl</strong>
            <small>review platform</small>
          </span>
        </Link>

        <nav aria-label="Main navigation">
          <ul className="nav-list">
            {LINKS.map((link) => {
              const active = link.href === "/" ? pathname === "/" : pathname.startsWith(link.href);
              return (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className={active ? "nav-link nav-link-active" : "nav-link"}
                    aria-current={active ? "page" : undefined}
                  >
                    {link.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      </div>
    </header>
  );
}
