import { PGlite, type PGliteInterfaceExtensions, type PGliteOptions } from "@electric-sql/pglite";
import {
   Kysely,
   PostgresAdapter,
   PostgresIntrospector,
   PostgresQueryCompiler,
   type Dialect,
   type DatabaseConnection,
   type TransactionSettings,
   CompiledQuery,
   type QueryResult,
} from "kysely";
import { mkdir } from "node:fs";

export function ensureDataDirExist(dataDir?: string | PGliteOptions) {
   let path;
   if (typeof dataDir === "string") {
      path = dataDir;
   }
   if (typeof dataDir === "object" && dataDir.dataDir) {
      path = dataDir.dataDir;
   }
   if (path) {
      mkdir(path, { recursive: true }, (err) => {
         if (err) {
            throw err;
         }
      });
   }
}

export async function createKyselyPGlite(dataDir?: string) {
   const { dialect } = new KyselyPGlite({ dataDir });

   const db = new Kysely<any>({ dialect });

   return { db, dialect };
}

export class PGliteDriver {
   #client: PGlite;

   constructor(client: PGlite) {
      this.#client = client;
   }

   async acquireConnection(): Promise<DatabaseConnection> {
      return new PGliteConnection(this.#client);
   }

   async beginTransaction(
      connection: DatabaseConnection,
      _settings: TransactionSettings,
   ): Promise<void> {
      await connection.executeQuery(CompiledQuery.raw("BEGIN"));
   }

   async commitTransaction(connection: DatabaseConnection): Promise<void> {
      await connection.executeQuery(CompiledQuery.raw("COMMIT"));
   }

   async rollbackTransaction(connection: DatabaseConnection): Promise<void> {
      await connection.executeQuery(CompiledQuery.raw("ROLLBACK"));
   }

   async destroy(): Promise<void> {
      await this.#client.close();
   }

   async init(): Promise<void> {}
   async releaseConnection(_connection: DatabaseConnection): Promise<void> {}
}

class PGliteConnection implements DatabaseConnection {
   #client: PGlite;

   constructor(client: PGlite) {
      this.#client = client;
   }

   async executeQuery<R>(compiledQuery: CompiledQuery<any>): Promise<QueryResult<R>> {
      return await this.#client.query<R>(compiledQuery.sql, [...compiledQuery.parameters]);
   }

   // biome-ignore lint/correctness/useYield: <explanation>
   async *streamQuery(): AsyncGenerator<never, void, unknown> {
      throw new Error("PGlite does not support streaming.");
   }
}

export class KyselyPGlite<O extends PGliteOptions = PGliteOptions> {
   client!: PGlite & PGliteInterfaceExtensions<O["extensions"]>;

   /**
    * Create a new KyselyPGlite instance.
    * @param dataDir The directory to store the database files.
    *                - A string with `idb://` prefix to use IndexedDB filesystem in the browser
    *                - `memory://` to use in-memory filesystem
    *                - A path to a local filesystem directory
    * @param options `PGliteOptions` options
    */

   constructor(dataDir?: string, opts?: O);
   constructor(options?: O);
   constructor(client?: PGlite);
   constructor(dataDirOrOptionsOrPGlite?: string | PGlite | O, opts?: O) {
      ensureDataDirExist(dataDirOrOptionsOrPGlite);

      let options: PGliteOptions = { ...opts };

      if (
         typeof dataDirOrOptionsOrPGlite === "object" &&
         dataDirOrOptionsOrPGlite instanceof PGlite
      ) {
         // @ts-expect-error
         this.client = dataDirOrOptionsOrPGlite;
         return;
      }

      if (typeof dataDirOrOptionsOrPGlite === "string") {
         options = {
            dataDir: dataDirOrOptionsOrPGlite,
            ...options,
         };
      } else {
         options = dataDirOrOptionsOrPGlite ?? {};
      }

      // @ts-expect-error
      this.client = new PGlite(options);
   }

   static async create<O extends PGliteOptions>(options?: O): Promise<KyselyPGlite<O>>;

   static async create<O extends PGliteOptions>(
      dataDir?: string,
      options?: O,
   ): Promise<KyselyPGlite<O>>;

   static async create<O extends PGliteOptions>(
      dataDirOrPGliteOptions?: string | O,
      options?: O,
   ): Promise<KyselyPGlite<O>> {
      const resolvedOpts: PGliteOptions =
         typeof dataDirOrPGliteOptions === "string"
            ? {
                 dataDir: dataDirOrPGliteOptions,
                 ...(options ?? {}),
              }
            : (dataDirOrPGliteOptions ?? {});

      const pg = await PGlite.create(resolvedOpts);
      return new KyselyPGlite<O>(pg) as any;
   }

   dialect: Dialect = {
      createAdapter: () => new PostgresAdapter(),
      createDriver: () => new PGliteDriver(this.client),
      createIntrospector: (db: Kysely<any>) => new PostgresIntrospector(db),
      createQueryCompiler: () => new PostgresQueryCompiler(),
   };
}
