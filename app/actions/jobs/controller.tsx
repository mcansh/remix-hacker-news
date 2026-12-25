import { createFeedController } from "../feed-controller.tsx"

export const jobsController = createFeedController(
  "jobs",
  "/jobstories.json",
  "Jobs | Remix Hacker News",
)
