# MongoDB Data Modeling Demo

Node.js, Express, and Mongoose backend that demonstrates MongoDB University data modeling concepts with a social media domain.

## Run

```bash
npm install
npm run demo
```

By default, the app connects to `mongodb://127.0.0.1:27017/data-modeling-demo`. Set `MONGODB_URI` to use a different local or remote MongoDB server.

## API

- `POST /users`
- `GET /users/:id`
- `POST /posts`
- `GET /posts/:userId`
- `PUT /posts/:id`
- `POST /comments`
- `GET /comments/:postId`
- `GET /analytics/user-stats`
- `GET /analytics/top-posts`
- `GET /analytics/comments-per-post/:postId?`

## Notes

The app covers:

- Relational to document transformation
- Embedding vs referencing tradeoffs
- Subset, extended reference, computed, bucket, attribute, polymorphic, versioning, and outlier patterns
- Anti-patterns such as massive arrays, unbounded growth, and over-normalization
- Indexing and query optimization with projection and pagination
