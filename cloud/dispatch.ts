// Vercel may forward the original path or the internal rewrite destination.
export function dispatch(req: Request) {
  const url = new URL(req.url);
  const route = url.searchParams.get("endpoint");
  // Vercel forwards both the :path* capture and the destination's endpoint.
  // Neither belongs to the application's strict query filters.
  url.searchParams.delete("path");
  url.searchParams.delete("endpoint");
  if (url.pathname === "/api/handler" && route) url.pathname = "/api/" + route;
  return new Request(url, req);
}
