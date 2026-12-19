// A bare shell for stage 2: it proves the checked release reaches a prerendered page.
// Home itself is built in stage 3.
import { release } from "../release";
import type { Route } from "./+types/home";

export const meta: Route.MetaFunction = () => [{ title: "Salapiya" }];

export default function Home() {
  return (
    <main>
      <h1>Salapiya</h1>
      <p>
        Version {release.version} · {release.files.length} files, signature checked
      </p>
    </main>
  );
}
