import { serve, nodeSqlite } from "bknd/adapter/node";
import { schema } from "./schema";
import { code } from "bknd/modes";

const connection = nodeSqlite({
   url: "file:data_wal.db",
   onCreateConnection: (db) => {
      db.exec("PRAGMA journal_mode = WAL;");
      db.exec("PRAGMA wal_autocheckpoint = 1000;");
   },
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

// checkpoint and exit cleanly on shutdown
const shutdown = () => {
   console.log("Shutting down, checkpointing WAL...");
   connection.db?.exec("PRAGMA wal_checkpoint(FULL);");
   process.exit(0);
};

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
