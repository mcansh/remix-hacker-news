import { createRouter } from "remix/router"

import { askController } from "./actions/ask/controller.tsx"
import { controller } from "./actions/controller.tsx"
import { frontController } from "./actions/front/controller.tsx"
import { hiddenController } from "./actions/hidden/controller.tsx"
import { homeController } from "./actions/home/controller.tsx"
import { jobsController } from "./actions/jobs/controller.tsx"
import { newestController } from "./actions/newest/controller.tsx"
import { showController } from "./actions/show/controller.tsx"
import type { RouterOptions } from "./middleware.ts"
import { createAppMiddleware } from "./middleware.ts"
import { routes } from "./routes.ts"

export function createAppRouter(options: RouterOptions) {
  let router = createRouter({ middleware: createAppMiddleware(options) })

  router.map(routes, controller)
  router.map(routes.home, homeController)
  router.map(routes.ask, askController)
  router.map(routes.jobs, jobsController)
  router.map(routes.newest, newestController)
  router.map(routes.show, showController)
  router.map(routes.front, frontController)
  router.map(routes.hidden, hiddenController)

  return router
}
