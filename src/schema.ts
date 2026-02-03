import { em, entity, text, number } from "bknd";

export const schema = em(
   {
      posts: entity("posts", {
         title: text(),
         content: text(),
         views: number(),
      }),
      comments: entity("comments", {
         content: text(),
      }),
   },
   ({ relation }, { posts, comments }) => {
      relation(comments).manyToOne(posts);
   },
);
