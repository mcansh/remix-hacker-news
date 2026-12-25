import { getContext } from "remix/middleware/async-context"

import { getHiddenPostIdsFromSession } from "../lib/session.ts"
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
  let hiddenPosts = getHiddenPostIdsFromSession().length
  let current =
    "aria-[current='page']:font-bold aria-[current='page']:underline aria-[current='page']:underline-offset-2"
  let linkClass = hiddenPosts
    ? `px-0.5 py-1 min-[360px]:px-1 min-[448px]:px-2.5 ${current}`
    : `px-1 py-1 min-[375px]:px-2.5 ${current}`

  function isActivePage(href: string) {
    return context.url.pathname === href
  }

  return () => (
    <header className="flex flex-col items-center bg-primary p-1 text-black sm:flex-row">
      <a
        href={routes.home.index.href()}
        className="mb-2.5 mr-2.5 flex shrink-0 items-center sm:mb-0"
      >
        <img height={20} width={20} src="/favicon.svg" alt="remix logo" />
        <span className="ml-1 font-bold">Hacker News</span>
      </a>
      <nav className="flex w-full min-w-0 justify-between">
        <ul className="flex min-w-0 flex-wrap items-center gap-y-1 divide-x whitespace-nowrap">
          {links.map((link) => (
            <li key={link.to}>
              <a
                aria-current={isActivePage(link.to) ? "page" : undefined}
                class={linkClass}
                href={link.to}
              >
                {link.text}
              </a>
            </li>
          ))}

          {hiddenPosts > 0 ? (
            <li>
              <a
                aria-current={isActivePage(routes.hidden.index.href()) ? "page" : undefined}
                class={linkClass}
                href={routes.hidden.index.href()}
              >
                hidden <span class="text-[10px]">({hiddenPosts})</span>
              </a>
            </li>
          ) : null}
        </ul>
        <div>
          <a
            class={linkClass}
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
