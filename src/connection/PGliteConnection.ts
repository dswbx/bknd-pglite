import { PostgresConnection, PostgresIntrospector, type BaseIntrospector } from "bknd";
import { Kysely, ParseJSONResultsPlugin } from "kysely";
import { KyselyPGlite } from "./KyselyPGlite.js";
import { PGlite, type PGliteOptions } from "@electric-sql/pglite";

const plugins = [new ParseJSONResultsPlugin()];

export class PGLiteConnection extends PostgresConnection<PGlite> {
   override name = "pglite";
   override readonly supported = { batching: false, softscans: true };

   private constructor(kysely: Kysely<any>, client: PGlite) {
      super(kysely);
      this.client = client;
   }

   static async create(dataDir?: string, options?: PGliteOptions): Promise<PGLiteConnection> {
      const client = new PGlite(dataDir, options);
      const { dialect } = await KyselyPGlite.create(client);
      const kysely = new Kysely({ dialect, plugins });
      return new PGLiteConnection(kysely, client);
   }

   override getIntrospector(): BaseIntrospector {
      return new PostgresIntrospector(this.kysely);
   }

   override async close(): Promise<void> {
      console.log("calling close");
      await this.client.close();
   }
}

export async function pglite(dataDir?: string, options?: PGliteOptions): Promise<PGLiteConnection> {
   return PGLiteConnection.create(dataDir, options);
}
