import { getCollection, type CollectionEntry } from "astro:content";

export type Post = CollectionEntry<"blog">;

/** Newest first. Drafts show up in `bun dev` and never in a build. */
export async function getPosts(): Promise<Post[]> {
    const posts = await getCollection(
        "blog",
        ({ data }) => import.meta.env.DEV || !data.draft,
    );
    return posts.sort(
        (a, b) => b.data.pubDate.valueOf() - a.data.pubDate.valueOf(),
    );
}

export const postPath = (post: Post) => `/blog/${post.id}/`;

export const formatDate = (date: Date) =>
    date.toLocaleDateString("en-GB", {
        year: "numeric",
        month: "long",
        day: "numeric",
        timeZone: "UTC",
    });

export const readingMinutes = (post: Post) =>
    Math.max(1, Math.round((post.body ?? "").split(/\s+/).length / 220));
