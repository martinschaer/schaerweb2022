import { AUTHOR } from "../consts";

export const person = (site: URL) => ({
    "@type": "Person",
    "@id": new URL("/about/#person", site).href,
    name: AUTHOR.name,
    jobTitle: AUTHOR.jobTitle,
    url: new URL("/about/", site).href,
    sameAs: AUTHOR.profiles.map(({ url }) => url),
});
