# bknd + PGLite

Testing bknd with [PGLite](https://pglite.dev/) (PostgreSQL in WASM) vs SQLite. Goal: verify single-connection limit isn't a problem and compare performance (although secondary).

## Findings

- **Single-connection limit**: Not an issue. bknd handles it well.
- **Performance**: Similar.
- **Data directory**: PGLite creates large `data/` dir with WAL files. SQLite is a single file.
- **Postgres syntax**: PGLite allows 1:1 postgres queries/features.
- **Critical**: PGLite must be gracefully closed. Otherwise, WAL corrupts and DB won't start.

## Setup

```sh
npm install
```

## Usage

### Run server

```sh
# pglite
npm run start

# sqlite
npm run sqlite

# sqlite with WAL
npm run sqlite:wal
```

### Run benchmark

In a separate terminal:

```sh
bun src/runner.ts <duration_seconds> <concurrent_bots>

# example: 10 seconds, 100 concurrent bots
bun src/runner.ts 10 100
```

## Architecture

```
src/
├── pglite.ts       # PGLite server entry
├── sqlite.ts       # SQLite server entry
├── schema.ts       # Shared schema (posts, comments)
├── bot.ts          # Client performing random CRUD ops
├── runner.ts       # Orchestrates concurrent bots, measures perf
└── connection/     # PGLite adapter for bknd/kysely
```

### Bot actions

1. `createPost` - insert new post
2. `updatePost` - fetch + increment views
3. `createComment` - fetch post + add comment
4. `fetchPosts` - read up to 5 posts
5. `fetchPostWithComments` - join query
6. `fetchRandomPost` - single read

## Results

**Test**: 10 seconds, 100 concurrent bots

Note that the bot runner runs random actions within the test duration. The purpose is to stress the database and make sure there are no errors. Performance is secondary.

| Metric            | PGLite  | SQLite  | SQLite WAL |
| ----------------- | ------- | ------- | ---------- |
| Duration          | 10.63s  | 10.67s  | 10.58s     |
| Throughput (runs) | 1127    | 1271    | 1420       |
| DB reads          | 1311    | 1494    | 1708       |
| DB writes         | 554     | 619     | 673        |
| Avg memory        | 167.3MB | 115.4MB | 139.5MB    |
| Max memory        | 203.8MB | 136.0MB | 164.0MB    |
| Error rate        | 0%      | 0%      | 0%         |
