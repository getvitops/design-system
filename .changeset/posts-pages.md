---
'@getvitops/astro': minor
'@getvitops/emdash': minor
'@getvitops/create': minor
---

Posts with a page of their own.

**`@getvitops/emdash`:**

- `loadPosts(Astro, { collection, category, limit, eyebrow })` is the query behind `vitops_posts`, exported for an archive route. It returns `<PostList>` summaries in the page's language and tags the page's cache.
- `postDetails(entry.data)` gives a post's dates, credited names and categories, plus the `articleMeta` that `createPublicPageContext()` takes. `<EmDashHead>`'s `BlogPosting` then carries `datePublished`, `dateModified` and `author`.
- `entryTranslations()` takes `urlPattern` for a collection not served at `/<slug>`.

**`@getvitops/astro`:** new `posts`, `noPosts`, `byline` and `updated` strings, in English and French.

**`@getvitops/create`:** the EmDash template has a `posts` collection, a `category` taxonomy and a sample post.

- A post is served at `/posts/<slug>`, with its category, title, excerpt, bylines, date and featured image.
- The archive is at `/posts`.
- On a bilingual site, both are also served at `/fr/posts/…`.
- `Layout.astro` takes `pageType` and `articleMeta`.

To add posts to an existing site, copy `src/pages/[...lang]/posts/` and `src/layouts/Layout.astro` from a fresh scaffold. Then create the collection and taxonomy in the admin.
