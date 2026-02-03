import { spawn } from "bun";

const args = process.argv.slice(2);
if (args.length < 2 || args.length > 3) {
   console.error("Usage: bun runner.ts <duration_seconds> <concurrent_amount>");
   process.exit(1);
}

const duration = Number.parseInt(args[0], 10);
const amount = Number.parseInt(args[1], 10);

if (Number.isNaN(duration) || Number.isNaN(amount) || duration <= 0 || amount <= 0) {
   console.error("Both duration and amount must be positive numbers");
   process.exit(1);
}

console.log(`Running ${amount} concurrent bots for ${duration}s`);

const startTime = Date.now();
const endTime = startTime + duration * 1000;
let totalRuns = 0;

// DB operation tracking
let dbReads = 0;
let dbWrites = 0;

// Action -> [reads, writes]
const actionStats: Record<string, [number, number]> = {
   createPost: [0, 1],
   updatePost: [1, 1],
   createComment: [1, 1],
   fetchPosts: [1, 0],
   fetchPostWithComments: [2, 0],
   fetchRandomPost: [2, 0],
};

// Memory tracking
const memorySamples: number[] = [];
const memoryInterval = setInterval(() => {
   memorySamples.push(process.memoryUsage.rss());
}, 100);

async function runBot() {
   const runNumber = ++totalRuns;
   const proc = spawn({
      cmd: ["bun", "src/bot.ts"],
      stdout: "pipe",
      stderr: "pipe",
   });

   const output = await new Response(proc.stdout).text();
   const exitCode = await proc.exited;

   // Parse action from output to track DB operations
   const actionMatch = output.match(/Executing: (\w+)/);
   if (actionMatch) {
      const action = actionMatch[1];
      const stats = actionStats[action];
      if (stats) {
         dbReads += stats[0];
         dbWrites += stats[1];
      }
   }

   console.log(`[Bot #${runNumber}] ${output.trim()}`);

   if (exitCode !== 0) {
      const error = await new Response(proc.stderr).text();
      console.error(`[Bot #${runNumber}] Error: ${error}`);
   }
}

async function spawnBot(active: Set<Promise<void>>) {
   const promise = runBot().finally(() => {
      active.delete(promise);
      // Spawn new bot if still within duration
      if (Date.now() < endTime) {
         spawnBot(active);
      }
   });
   active.add(promise);
}

async function maintainBots() {
   const active = new Set<Promise<void>>();

   // Initial spawn
   for (let i = 0; i < amount; i++) {
      spawnBot(active);
   }

   // Wait for duration to pass
   await new Promise((resolve) => setTimeout(resolve, duration * 1000));

   // Wait for all remaining bots to finish
   await Promise.all([...active]);
   clearInterval(memoryInterval);

   const elapsed = (Date.now() - startTime) / 1000;
   const avgMemory = memorySamples.length
      ? memorySamples.reduce((a, b) => a + b, 0) / memorySamples.length
      : 0;
   const maxMemory = memorySamples.length ? Math.max(...memorySamples) : 0;

   console.log(`\n--- Results ---`);
   console.log(`Duration: ${elapsed.toFixed(2)}s`);
   console.log(`Total runs: ${totalRuns}`);
   console.log(`DB reads: ${dbReads}`);
   console.log(`DB writes: ${dbWrites}`);
   console.log(`Avg memory: ${(avgMemory / 1024 / 1024).toFixed(1)}MB`);
   console.log(`Max memory: ${(maxMemory / 1024 / 1024).toFixed(1)}MB`);
}

await maintainBots();
