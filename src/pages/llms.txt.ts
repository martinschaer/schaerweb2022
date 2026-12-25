import type { APIContext } from "astro";
import { SITE_DESCRIPTION, SITE_TITLE } from "../consts";
import { getPosts, postPath } from "../lib/posts";

// https://llmstxt.org
export async function GET({ site }: APIContext) {
    const url = (path: string) => new URL(path, site).href;
    const posts = (await getPosts()).map(
        (p) =>
            `- [${p.data.title}](${url(postPath(p))}): ${p.data.description}`,
    );
    const lines = [
        `# ${SITE_TITLE}`,
        "",
        `> ${SITE_DESCRIPTION}`,
        "",
        ...(posts.length ? ["## Blog posts", "", ...posts, ""] : []),
        "## About",
        "",
        `- [About ${SITE_TITLE}](${url("/about/")}): current work, side projects, background and profiles`,
        "",
    ];
    return new Response(lines.join("\n"), {
        headers: { "Content-Type": "text/plain; charset=utf-8" },
    });
}
