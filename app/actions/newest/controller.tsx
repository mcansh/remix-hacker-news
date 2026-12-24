import { createFeedController } from "../feed-controller.tsx"

export const newestController = createFeedController(
  "newest",
  "/newstories.json",
  "New Links | Remix Hacker News",
)
