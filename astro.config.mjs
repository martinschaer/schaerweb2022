// @ts-check
import { defineConfig } from "astro/config";
import sitemap from "@astrojs/sitemap";
import { readFileSync, readdirSync } from "node:fs";

// `lastmod` for posts, read from their frontmatter. The content collection
// isn't available to the config, hence the small parser.
const blogDir = new URL("./src/content/blog/", import.meta.url);
const lastmod = new Map(
    readdirSync(blogDir, { recursive: true, encoding: "utf8" })
        .filter((file) => file.endsWith(".md"))
        .flatMap((file) => {
            const text = readFileSync(new URL(file, blogDir), "utf8");
            const date = (/** @type {string} */ key) =>
                text.match(
                    new RegExp(`^${key}:\\s*["']?(\\d{4}-\\d{2}-\\d{2})`, "m"),
                )?.[1];
            const modified = date("updatedDate") ?? date("pubDate");
            const id = file.replace(/(\/index)?\.md$/, "").toLowerCase();
            return modified ? [[`/blog/${id}/`, modified]] : [];
        }),
);

// https://astro.build/config
export default defineConfig({
    // The www host is the one CloudFront serves; the apex only redirects to it,
    // so canonical URLs have to name www.
    site: "https://www.schaerweb.com",
    trailingSlash: "always",
    integrations: [
        sitemap({
            serialize(item) {
                const date = lastmod.get(new URL(item.url).pathname);
                return date ? { ...item, lastmod: date } : item;
            },
        }),
    ],
    markdown: {
        // `surql` / `surrealql` fences are built into Shiki, and are the same
        // names GitHub recognises.
        shikiConfig: {
            themes: { light: "github-light", dark: "github-dark" },
            defaultColor: false,
        },
    },
});
