---
title: "Writing guide (sample draft)"
description: "A draft that shows the frontmatter, headings and SurrealQL highlighting. It is never published."
pubDate: 2026-12-22
tags: ["sample"]
draft: true
---

Open with two or three sentences that answer the post's question directly.
Search snippets and AI answers quote this part most.

## What question does each section answer?

Use headings that read like the question a reader would ask. Name the thing in
every section, so that a quoted paragraph still makes sense on its own.

## How does SurrealQL look?

```surql
DEFINE TABLE memory SCHEMAFULL;
DEFINE FIELD content ON memory TYPE string;
DEFINE FIELD embedding ON memory TYPE array<float>;
DEFINE INDEX memory_vec ON memory FIELDS embedding HNSW DIMENSION 1536;

-- Nearest memories to a query vector
SELECT content, vector::distance::knn() AS distance
FROM memory
WHERE embedding <|5,40|> $query
ORDER BY distance;
```

## What should the end of a post do?

Link to primary sources and to related posts.
