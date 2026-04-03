# MongoDB Data Modeling Notes

## Relational model

```sql
-- Users(id, name)
-- Posts(id, user_id, content)
-- Comments(id, post_id, user_id)
```

## Document model

- `users` stores user profile and computed counts.
- `posts` stores `userId`, extended reference fields like `userName`, content, post type, and version history.
- `comments` stores comments in bounded buckets to avoid unbounded array growth.

## Join replacement and denormalization

- SQL joins between users and posts are replaced by storing `userId` plus hot fields like `userName` in posts.
- SQL joins between posts and comments are replaced by direct `postId` references and bounded buckets in `comments`.
- Denormalization is used for read-heavy paths so common screens can load in fewer queries.
- This adds write complexity because duplicated fields can need multi-document updates.

## Anti-patterns

```text
Bad: users -> posts[] embedded forever
Bad: posts -> comments[] unbounded forever
Bad: profile split across too many collections
```

## Anti-pattern fixes

- Massive arrays
  Bad schema: `users.posts[]` grows with every new post.
  Optimized schema: separate `posts` collection with `userId` reference and computed `postCount`.

- Unbounded document growth
  Bad schema: `posts.comments[]` grows forever.
  Optimized schema: `comments` collection uses bucket documents with bounded array size.

- Over-normalization
  Bad schema: frequent `$lookup` for user display fields on each post read.
  Optimized schema: extended reference stores `userName` directly in `posts`.

## Optimized model

- Keep `users`, `posts`, and `comments` separate.
- Reference by `userId` and `postId`.
- Denormalize `userName` into posts for hot-path reads.
- Store counters such as `postCount` and `likeCount` directly for cheap reads.
- Use comment buckets to keep document size bounded.
- Store very large comments separately as outliers.

## Pattern coverage

- Subset pattern: API projections return only the fields needed by each route.
- Extended reference pattern: posts duplicate `userName`.
- Computed pattern: `postCount` and `likeCount` are stored, not recalculated on every read.
- Bucket pattern: comments are grouped into bounded buckets.
- Attribute pattern: `metadata` and `tags` are flexible fields.
- Polymorphic pattern: posts can be `text`, `image`, or `video`.
- Versioning pattern: post edits are preserved in `versionHistory`.
- Outlier pattern: unusually large comments are stored in `commentOutliers`.
- Schema validation: MongoDB `$jsonSchema` validators are applied at startup for `users`, `posts`, `comments`, and `commentOutliers`.

## Performance notes

- Working set should fit in RAM for hot reads.
- Indexes improve reads but add write overhead and memory cost.
- Compound indexes should match the query shape.
- Pagination and projection reduce payload size and memory pressure.

## Query optimization demo

- Seed script runs one query explain before secondary indexes are synchronized.
- Seed script then applies indexes and reruns explain for comparison.
- The workflow demonstrates projection, pagination-ready query shapes, and index impact.
