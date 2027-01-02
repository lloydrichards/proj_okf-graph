/** Trace reading routes through authored indexes and concept links. */
import type { Bundle } from "@repo/domain/Okf";
import { Order } from "effect";

type Access = "direct" | "indexed" | "linked";

/** Each concept occurs once. Routes use bundle-relative filenames, including indexes. */
export type IndexNavigation =
  | { readonly status: "no-root"; readonly total: number }
  | {
      readonly status: "available";
      readonly total: number;
      readonly counts: Readonly<Record<Access | "unreachable", number>>;
      readonly concepts: ReadonlyArray<
        | {
            readonly id: string;
            readonly access: Access;
            readonly route: ReadonlyArray<string>;
          }
        | {
            readonly id: string;
            readonly access: "unreachable";
            readonly route: null;
          }
      >;
    };

/**
 * Follow explicit index links before exploring body links from all listed concepts.
 * Prefer fewer index hops for listings and fewer body hops for other routes.
 * Break ties in authored order. Citations, logs and directory membership add no routes.
 */
export function analyzeIndexNavigation(bundle: Bundle): IndexNavigation {
  const total = bundle.concepts.length;
  const indexes = new Map(bundle.indexFiles.map((file) => [file.path, file]));
  const root = indexes.get("index.md");
  if (!root) return { status: "no-root", total };

  const concepts = new Map(
    bundle.concepts.map((concept) => [concept.id, concept]),
  );
  const parent = new Map<string, string | null>([[root.path, null]]);
  const access = new Map<string, Access>();
  const pages = [root];
  for (const page of pages) {
    for (const { kind, target } of page.entries) {
      if (kind === "index") {
        const next = indexes.get(target);
        if (!next || parent.has(next.path)) continue;
        parent.set(next.path, page.path);
        pages.push(next);
      } else if (kind === "concept") {
        const concept = concepts.get(target);
        if (!concept || access.has(target)) continue;
        parent.set(concept.path, page.path);
        access.set(target, page === root ? "direct" : "indexed");
      }
    }
  }

  // Map iterators visit appended keys in insertion order, so all listings
  // seed the breadth-first traversal before any body-only destination.
  for (const id of access.keys()) {
    const source = concepts.get(id)!;
    for (const link of source.links) {
      if (link._tag !== "internal" || access.has(link.target)) continue;
      const target = concepts.get(link.target);
      if (!target) continue;
      parent.set(target.path, source.path);
      access.set(target.id, "linked");
    }
  }

  const counts = { direct: 0, indexed: 0, linked: 0, unreachable: 0 };
  const rows = [...concepts.values()]
    .sort((a, b) => Order.String(a.id, b.id))
    .map(({ id, path }) => {
      const kind = access.get(id);
      if (!kind) {
        counts.unreachable++;
        return { id, access: "unreachable", route: null } as const;
      }
      counts[kind]++;
      const route: string[] = [];
      for (
        let file: string | null = path;
        file !== null;
        file = parent.get(file)!
      ) {
        route.push(file);
      }
      return { id, access: kind, route: route.reverse() };
    });
  return { status: "available", total, counts, concepts: rows };
}
