import rss from "@astrojs/rss";
import type { APIContext } from "astro";
import { BLOG_DESCRIPTION, BLOG_TITLE } from "../consts";
import { getPosts, postPath } from "../lib/posts";

export async function GET(context: APIContext) {
    return rss({
        title: BLOG_TITLE,
        description: BLOG_DESCRIPTION,
        site: context.site!,
        items: (await getPosts()).map((post) => ({
            title: post.data.title,
            description: post.data.description,
            pubDate: post.data.pubDate,
            categories: post.data.tags,
            link: postPath(post),
        })),
    });
}
