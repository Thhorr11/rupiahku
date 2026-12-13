import { dispatch } from "../cloud/dispatch.ts";
import { runtime } from "../cloud/runtime.ts";
let app: ReturnType<typeof runtime> | undefined;
export default {
  async fetch(req: Request) {
    try {
      app ??= runtime(process.env);
      return await app.fetch(dispatch(req));
    } catch {
      return Response.json(
        { code: "CONFIG", error: "Periksa pengaturan server." },
        { status: 503, headers: { "Cache-Control": "no-store" } },
      );
    }
  },
};
