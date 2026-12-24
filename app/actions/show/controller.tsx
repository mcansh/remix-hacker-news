import { createFeedController } from "../feed-controller.tsx"

export const showController = createFeedController(
  "show",
  "/showstories.json",
  "Show | Remix Hacker News",
)
