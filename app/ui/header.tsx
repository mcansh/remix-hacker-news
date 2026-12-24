import { getContext } from "remix/middleware/async-context"

import logoUrl from "../logo.svg"
import { routes } from "../routes.ts"

const links = [
  { to: routes.newest.index.href(), text: "new" },
  { to: routes.front.index.href(), text: "past" },
  { to: routes.ask.index.href(), text: "ask" },
  { to: routes.show.index.href(), text: "show" },
  { to: routes.jobs.index.href(), text: "jobs" },
  { to: routes.submit.href(), text: "submit" },
]

export function Header() {
  let context = getContext()

  function isActivePage(href: string) {
    console.log({
      pathname: context.url.pathname,
      href,
    })
    return context.url.pathname === href
  }

  return () => (
    <header className="flex flex-col items-center bg-primary p-1 text-black sm:flex-row">
      <a
        href={routes.home.index.href()}
        className="mb-2.5 mr-2.5 flex shrink-0 items-center sm:mb-0"
      >
        <img height={20} width={20} src={logoUrl} alt="remix logo" />
        <h1 className="ml-1 font-bold">Hacker Remix</h1>
      </a>
      <nav className="flex w-full justify-between">
        <ul className="flex items-center divide-x">
          {links.map((link) => (
            <li key={link.to}>
              <a
                aria-current={isActivePage(link.to) ? "page" : undefined}
                class="px-2.5 aria-[current='page']:text-white"
                href={link.to}
              >
                {link.text}
              </a>
            </li>
          ))}
        </ul>
        <div>
          <a
            class="px-2.5 aria-[current='page']:text-white"
            aria-current={isActivePage(routes.login.href()) ? "page" : undefined}
            href={routes.login.href()}
          >
            login
          </a>
        </div>
      </nav>
    </header>
  )
}
