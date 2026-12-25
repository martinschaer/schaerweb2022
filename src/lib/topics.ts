import type { Post } from "./posts";

export interface Topic {
    /** Picks the `--topic-*` colour in global.css. */
    id: string;
    label: string;
    tags: string[];
    /** Inner markup of a 24x24 stroked SVG. */
    icon: string;
}

/** A post gets the first topic here that shares a tag with it. */
const TOPICS: Topic[] = [
    {
        id: "music",
        label: "Music",
        tags: ["music", "green-martini", "green-martini-studio", "suno"],
        icon: '<path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/>',
    },
    {
        id: "making",
        label: "3D printing",
        tags: ["3d-printing", "openscad"],
        icon: '<path d="M12 2.5l8.5 4.75v9.5L12 21.5l-8.5-4.75v-9.5z"/><path d="M3.5 7.25L12 12l8.5-4.75M12 12v9.5"/>',
    },
    {
        id: "agents",
        label: "AI agents",
        tags: ["agents", "claude-code", "dana4"],
        icon: '<rect x="4" y="8" width="16" height="12" rx="3"/><path d="M12 8V4M9 13v2M15 13v2M1.5 13v3M22.5 13v3"/><circle cx="12" cy="3" r="1"/>',
    },
    {
        id: "data",
        label: "Data",
        tags: ["surrealdb", "memory", "data"],
        icon: '<ellipse cx="12" cy="5.5" rx="8" ry="3"/><path d="M4 5.5v13c0 1.7 3.6 3 8 3s8-1.3 8-3v-13M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3"/>',
    },
];

const FALLBACK: Topic = {
    id: "notes",
    label: "Notes",
    tags: [],
    icon: '<path d="M4 20l1-5L16 4l4 4L9 19z M13.5 6.5l4 4"/>',
};

export const getTopic = (post: Post): Topic =>
    TOPICS.find((topic) =>
        topic.tags.some((tag) => post.data.tags.includes(tag)),
    ) ?? FALLBACK;
