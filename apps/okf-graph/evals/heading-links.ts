// Fixture-only probe for #45. Never open paths supplied by the Markdown.
import { bundleTarget, parseReference } from "@repo/domain/Okf";
import { Result } from "effect";
import type { Nodes } from "mdast";
import remarkFrontmatter from "remark-frontmatter";
import remarkParse from "remark-parse";
import { unified } from "unified";

const parser = unified().use(remarkParse).use(remarkFrontmatter);
const pages = new Map<string, { ids: Set<string>; html: boolean }>();
const links: Array<{
  source: string;
  line: number;
  authored: string;
  href: string;
}> = [];

for (const source of ["shift", "runbook", "legacy"]) {
  const markdown = await Bun.file(
    new URL("./heading-fixture/bundle/" + source + ".md", import.meta.url),
  ).text();
  const tree = parser.parse(markdown);
  const ids = new Set<string>();
  let html = false;
  function visit(node: Nodes) {
    if (node.type === "html") html = true;
    if (node.type === "link" && node.url.includes("#") && node.position) {
      const { start, end } = node.position;
      if (start.offset === undefined || end.offset === undefined)
        throw new Error("Missing link offsets");
      links.push({
        source,
        line: start.line,
        authored: markdown.slice(start.offset, end.offset),
        href: node.url,
      });
    }
    if ("children" in node) node.children.forEach(visit);
  }
  visit(tree);
  const first = tree.children[0];
  const body =
    first?.type === "yaml"
      ? markdown.slice(first.position?.end.offset)
      : markdown;
  Bun.markdown.render(
    body,
    {
      heading: (_, { id }) => {
        if (id) ids.add(id);
        return null;
      },
    },
    { headings: { ids: true } },
  );
  pages.set(source, { ids, html });
}

const results = links.map(({ source, line, authored, href }) => {
  const ref = parseReference(href);
  const target =
    ref.kind === "local" ? bundleTarget(source, ref.path) : undefined;
  const page = target === undefined ? undefined : pages.get(target);
  const fragment = Result.try(() =>
    decodeURIComponent(href.slice(href.indexOf("#") + 1)),
  );
  let status = "unknown";
  if (page && !page.html && Result.isSuccess(fragment) && fragment.success) {
    status = page.ids.has(fragment.success) ? "found" : "review";
  }
  return { source: source + ".md", line, authored, href, status };
});
console.log(
  JSON.stringify({ renderer: "Bun " + Bun.version, results }, null, 2),
);
