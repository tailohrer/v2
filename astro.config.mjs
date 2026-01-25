import { defineConfig } from "astro/config";
import tailwind from "@astrojs/tailwind";
import react from "@astrojs/react";
import { defineConfig } from "astro/config";

export default defineConfig({
  site: "https://www.tailohrer.com",
});


import lenis from "astro-lenis";

// https://astro.build/config
export default defineConfig({
  integrations: [tailwind(), react(), lenis()],
});
