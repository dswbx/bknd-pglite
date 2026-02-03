import { serve } from "bknd/adapter/node";
import { pglite } from "./connection/PGliteConnection";
import { schema } from "./schema";
import { code } from "bknd/modes";

// PGLite supports:
// - In-memory: undefined or ":memory:"
// - Persisted: "./path/to/data"
// - IndexedDB (browser): "idb://dbname"

const connection = await pglite("./data", {
   //debug: 5,
});

serve({
   connection,
   ...code({
      config: {
         data: schema.toJSON(),
      },
      isProduction: false,
      syncSchema: {
         force: true,
         drop: true,
      },
   }),
});

// very important to close the connection when the process is terminated
// otherwise we'll run into issues getting it up again
process.on("SIGINT", async () => {
   console.log("SIGINT received, closing connection");
   await connection.close();
   console.log("connection closed, exiting");
   process.exit(0);
});
