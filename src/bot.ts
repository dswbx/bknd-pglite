import { Api } from "bknd/client";

export const api = new Api({
   host: "http://localhost:1337",
});

export const actions = [
   "createPost",
   "updatePost",
   "createComment",
   "fetchPosts",
   "fetchPostWithComments",
   "fetchRandomPost",
] as const;

export type Action = (typeof actions)[number];

export async function createPost() {
   const titles = ["Random thoughts", "Daily update", "Quick note", "Interesting find", "Tech tip"];
   const { data } = await api.data.createOne("posts", {
      title: titles[Math.floor(Math.random() * titles.length)],
      content: `Generated at ${new Date().toISOString()}`,
      views: Math.floor(Math.random() * 100),
   });
   if (!data || !data.id) {
      throw new Error("Failed to create post");
   }
   console.log(`Created post: ${data.id} - ${data.title}`);
}

export async function updatePost() {
   const { data: posts } = await api.data.readMany("posts", { limit: 10 });
   if (posts.length === 0) {
      console.log("No posts to update");
      return;
   }
   const post = posts[Math.floor(Math.random() * posts.length)];
   const { data } = await api.data.updateOne("posts", post.id, {
      views: (post.views || 0) + Math.floor(Math.random() * 10),
   });
   if (!data || !data.id) {
      throw new Error("Failed to update post");
   }
   console.log(`Updated post: ${data.id} - incremented views`);
}

export async function createComment() {
   const { data: posts } = await api.data.readMany("posts");
   if (posts.length === 0) {
      console.log("No posts available for comment");
      return;
   }
   const post = posts[Math.floor(Math.random() * posts.length)];
   const comments = [
      "Great post!",
      "Thanks for sharing",
      "Interesting perspective",
      "I agree",
      "Nice work",
   ];
   const { data } = await api.data.createOne("comments", {
      content: comments[Math.floor(Math.random() * comments.length)],
      posts_id: post.id,
   });
   if (!data || !data.id) {
      throw new Error("Failed to create comment");
   }
   console.log(`Created comment: ${data.id} on post ${post.id}`);
}

export async function fetchPosts() {
   const { data } = await api.data.readMany("posts", { limit: 5 });
   console.log(`Fetched ${data.length} posts`);
}

export async function fetchPostWithComments() {
   const { data: posts } = await api.data.readMany("posts");
   if (posts.length === 0) {
      console.log("No posts available");
      return;
   }
   const post = posts[Math.floor(Math.random() * posts.length)];
   const { data } = await api.data.readOne("posts", post.id, {
      with: { comments: {} },
   });
   console.log(`Fetched post: ${data.id} with ${data.comments?.length || 0} comments`);
}

export async function fetchRandomPost() {
   const { data: posts } = await api.data.readMany("posts");
   if (posts.length === 0) {
      console.log("No posts available");
      return;
   }
   const post = posts[Math.floor(Math.random() * posts.length)];
   const { data } = await api.data.readOne("posts", post.id);
   console.log(`Fetched post: ${data.id} - ${data.title}`);
}

export async function executeRandomAction() {
   const action = actions[Math.floor(Math.random() * actions.length)];
   console.log(`Executing: ${action}`);

   switch (action) {
      case "createPost":
         await createPost();
         break;
      case "updatePost":
         await updatePost();
         break;
      case "createComment":
         await createComment();
         break;
      case "fetchPosts":
         await fetchPosts();
         break;
      case "fetchPostWithComments":
         await fetchPostWithComments();
         break;
      case "fetchRandomPost":
         await fetchRandomPost();
         break;
   }
}

// Run if executed directly
if (import.meta.main) {
   await executeRandomAction();
}
