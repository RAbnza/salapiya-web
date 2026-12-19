// Used only at build time, to prerender each page to finished HTML (ssr: false).
// React's web-streams renderer, so the site needs no server runtime package.
import { renderToReadableStream } from "react-dom/server";
import { type EntryContext, ServerRouter } from "react-router";

export default async function handleRequest(
  request: Request,
  status: number,
  headers: Headers,
  context: EntryContext,
) {
  let code = status;
  const body = await renderToReadableStream(<ServerRouter context={context} url={request.url} />, {
    onError(error: unknown) {
      code = 500;
      console.error(error);
    },
  });
  // Prerendering wants the whole page, not a stream that finishes later.
  await body.allReady;
  headers.set("Content-Type", "text/html; charset=utf-8");
  return new Response(body, { headers, status: code });
}
