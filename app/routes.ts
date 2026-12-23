import { route } from "remix/routes"

export const routes = route({
  home: "/",
  ask: "/ask",
  item: "/item/:id",
  comments: "/item/:id/comments",
  jobs: "/jobs",
  newest: "/newest",
  show: "/show",
  user: "/user/:username",
  news: "/news",
  front: "/front",
  submit: "/submit",
  login: "/login",
})
