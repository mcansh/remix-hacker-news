import type { Config } from "@react-router/dev/config";

export default {
  ssr: true,
  subResourceIntegrity: true,
  future: {
    v8_viteEnvironmentApi: true,
    unstable_optimizeDeps: true,
    v8_splitRouteModules: true,
  },
} satisfies Config;
