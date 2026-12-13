import type { report } from "./report.ts";
export type View = ReturnType<typeof report> & {
  planning: import("./planning.ts").Planning;
};
export type Impact = { name: string; before: number; after: number };
export class Failure extends Error {
  constructor(
    message: string,
    readonly code: string,
    readonly details?: { impact: Impact[]; token: string },
  ) {
    super(message);
  }
}
export async function api<T = unknown>(
  path: string,
  body?: unknown,
): Promise<T> {
  const res = await fetch(
    "/api/" + path,
    body
      ? {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        }
      : {},
  );
  if (res.status === 401 && path !== "login") {
    document.body.replaceChildren();
    location.reload();
    throw new Error("Sesi berakhir");
  }
  const data = await res.json();
  if (!res.ok)
    throw new Failure(
      data.error || "Periksa kembali data.",
      data.code,
      data.details,
    );
  return data;
}
