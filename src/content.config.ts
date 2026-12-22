import { defineCollection } from "astro:content";
import { glob } from "astro/loaders";
import { z } from "astro/zod";

const blog = defineCollection({
    loader: glob({ base: "./src/content/blog", pattern: "**/*.md" }),
    schema: ({ image }) =>
        z.object({
            title: z.string(),
            // Used for the meta description, the RSS item and llms.txt.
            description: z.string().max(200),
            pubDate: z.coerce.date(),
            updatedDate: z.coerce.date().optional(),
            tags: z.array(z.string()).default([]),
            draft: z.boolean().default(false),
            image: image().optional(),
            imageAlt: z.string().optional(),
        }),
});

export const collections = { blog };
