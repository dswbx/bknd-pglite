import { serve } from "bknd/adapter/node";
import { schema } from "./schema";
import { code } from "bknd/modes";

serve({
   connection: { url: "file:data.db" },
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
