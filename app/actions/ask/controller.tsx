import { createFeedController } from "../feed-controller.tsx"

export const askController = createFeedController(
  "ask",
  "/askstories.json",
  "Ask | Remix Hacker News",
)
