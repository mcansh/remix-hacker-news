import { asyncContext } from "remix/middleware/async-context"
import { formData } from "remix/middleware/form-data"
import { render } from "remix/middleware/render"
import { staticFiles } from "remix/middleware/static"
import { createRouter } from 'remix/router';
import type { MiddlewareContext } from 'remix/router';

import { controller } from "./actions/home"
import { assets } from "./assets"
import { routes } from "./routes"

type AppContext = MiddlewareContext<[ReturnType<typeof formData>, ReturnType<typeof render>]>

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
  ],
})

router.map(routes, controller)
