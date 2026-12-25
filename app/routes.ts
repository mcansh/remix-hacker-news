import { form, route } from "remix/routes"

export const routes = route({
  home: form("/"),
  ask: form("/ask"),
  item: "/item/:id",
  comments: "/item/:id/comments",
  jobs: form("/jobs"),
  newest: form("/newest"),
  show: form("/show"),
  user: "/user/:username",
  news: "/news",
  front: form("/front"),
  submit: "/submit",
  login: "/login",
  hidden: form("/hidden"),
})
