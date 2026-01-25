import { defineConfig } from "astro/config";
import tailwind from "@astrojs/tailwind";
import react from "@astrojs/react";
import lenis from "astro-lenis";
import sitemap from "@astrojs/sitemap";   

export default defineConfig({
  site: "https://www.tailohrer.com",
  integrations: [
    tailwind(),
    react(),
    lenis(),
    sitemap(),                             
  ],
});

