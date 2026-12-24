import { asyncContext } from "remix/middleware/async-context"
import { formData } from "remix/middleware/form-data"
import { render } from "remix/middleware/render"
import { session } from "remix/middleware/session"
import { staticFiles } from "remix/middleware/static"
import type { MiddlewareContext } from "remix/router"
import { createRouter } from "remix/router"

import {
  askController,
  controller,
  frontController,
  homeController,
  jobsController,
  newestController,
  showController,
} from "./actions/home.tsx"
import { assets } from "./assets.ts"
import { sessionCookie, sessionStorage } from "./lib/session.ts"
import { routes } from "./routes.ts"

type AppContext = MiddlewareContext<
  [ReturnType<typeof formData>, ReturnType<typeof render>, ReturnType<typeof session>]
>

declare module "remix/router" {
  interface RouterTypes {
    context: AppContext
  }
}

export const router = createRouter<AppContext>({
  middleware: [
    staticFiles("./public"),
    staticFiles("./dist/client"),
    formData(),
    asyncContext(),
    render({ assets }),
    session(sessionCookie, sessionStorage),
  ],
})

router.map(routes, controller)
router.map(routes.home, homeController)
router.map(routes.ask, askController)
router.map(routes.jobs, jobsController)
router.map(routes.newest, newestController)
router.map(routes.show, showController)
router.map(routes.front, frontController)
