---
'@getvitops/astro': minor
'@getvitops/emdash': minor
---

A list of recent posts.

**`@getvitops/astro`:** new `<PostList posts={[{ title, href, excerpt, date, eyebrow, image }]} />` (`@getvitops/astro/components/PostList.astro`). It renders cards on the subgrid card pattern, so titles, excerpts and dates line up across a row. Each title is a heading at `level` (default 3) wrapping the link. A date becomes a `<time datetime>` labelled in the page's language. Pass an `image` component (EmDash's `Image`, `astro:assets`) to render each image through it; otherwise a plain `<img>` is used. `postDate()` and `postRows()` are exported from `@getvitops/astro/components/posts.ts`.

**`@getvitops/emdash`:** new `vitops_posts` block. It lists the newest published entries of a collection (default `posts`), optionally from one category, in the page's language. It links each card through the collection's URL pattern, and tags the page's cache with the collection, so publishing a post refreshes the pages that list it.

No CSS change: the cards use the existing `.subgrid-card` pattern.
