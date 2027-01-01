import { describe, expect, it } from "@effect/vitest";
import { Effect } from "effect";
import { MarkdownService } from "@repo/okf";

describe("MarkdownService", () => {
  it.effect("should preserve YAML frontmatter when parsing a document", () =>
    Effect.gen(function* () {
      const markdown = yield* MarkdownService;
      const parsed = yield* markdown.parseDocument("---\ntitle: Demo\n---");

      expect(parsed.document.blocks).toEqual([
        { _tag: "Frontmatter", value: "title: Demo" },
      ]);
    }).pipe(Effect.provide(MarkdownService.layer)),
  );

  it.effect("should map headings when parsing a document", () =>
    Effect.gen(function* () {
      const markdown = yield* MarkdownService;
      const parsed = yield* markdown.parseDocument("# Heading");

      expect(parsed.document.blocks).toEqual([
        {
          _tag: "Heading",
          level: 1,
          children: [{ _tag: "Text", value: "Heading" }],
        },
      ]);
    }).pipe(Effect.provide(MarkdownService.layer)),
  );

  it.effect(
    "should preserve inline links and code when parsing a paragraph",
    () =>
      Effect.gen(function* () {
        const markdown = yield* MarkdownService;
        const parsed = yield* markdown.parseDocument(
          "Paragraph with [link](https://example.com) and `code`.",
        );

        expect(parsed.document.blocks).toEqual([
          {
            _tag: "Paragraph",
            children: [
              { _tag: "Text", value: "Paragraph with " },
              {
                _tag: "Link",
                url: "https://example.com",
                title: undefined,
                children: [{ _tag: "Text", value: "link" }],
              },
              { _tag: "Text", value: " and " },
              { _tag: "InlineCode", value: "code" },
              { _tag: "Text", value: "." },
            ],
          },
        ]);
      }).pipe(Effect.provide(MarkdownService.layer)),
  );

  it.effect("should resolve reference-style links in the document", () =>
    Effect.gen(function* () {
      const markdown = yield* MarkdownService;
      const parsed = yield* markdown.parseDocument(
        "Read [the guide][guide].\n\n[guide]: concepts/guide.md",
      );

      expect(parsed.document.blocks[0]).toEqual({
        _tag: "Paragraph",
        children: [
          { _tag: "Text", value: "Read " },
          {
            _tag: "Link",
            url: "concepts/guide.md",
            title: undefined,
            children: [{ _tag: "Text", value: "the guide" }],
          },
          { _tag: "Text", value: "." },
        ],
      });
    }).pipe(Effect.provide(MarkdownService.layer)),
  );

  it.effect.each([
    { kind: "blockquote", definition: '> [G]: ./guide.md "explains"' },
    { kind: "list", definition: '- [G]: ./guide.md "explains"' },
    { kind: "top level", definition: '[G]: ./guide.md "explains"' },
  ])(
    "uses the first definition ($kind) for both links and rendering",
    ({ definition }) =>
      Effect.gen(function* () {
        const markdown = yield* MarkdownService;
        const parsed = yield* markdown.parseDocument(
          [
            "[Guide][g]",
            "",
            "```md",
            "[g]: ./example.md",
            "```",
            "",
            definition,
            "",
            '[g]: ./other.md "overrides"',
          ].join("\n"),
        );

        expect(parsed.links).toEqual([
          { label: "Guide", target: "./guide.md", title: "explains" },
        ]);
        expect(parsed.document.blocks[0]).toMatchObject({
          _tag: "Paragraph",
          children: [{ _tag: "Link", url: "./guide.md", title: "explains" }],
        });
      }).pipe(Effect.provide(MarkdownService.layer)),
  );

  it.effect("should parse a GFM table with column alignment", () =>
    Effect.gen(function* () {
      const markdown = yield* MarkdownService;
      const parsed = yield* markdown.parseDocument(
        "| Profile | Adds | Issues |\n| :--- | :---: | ---: |\n| local | read path | #43 |",
      );

      expect(parsed.document.blocks).toEqual([
        {
          _tag: "Table",
          alignments: ["left", "center", "right"],
          rows: [
            [
              [{ _tag: "Text", value: "Profile" }],
              [{ _tag: "Text", value: "Adds" }],
              [{ _tag: "Text", value: "Issues" }],
            ],
            [
              [{ _tag: "Text", value: "local" }],
              [{ _tag: "Text", value: "read path" }],
              [{ _tag: "Text", value: "#43" }],
            ],
          ],
        },
      ]);
    }).pipe(Effect.provide(MarkdownService.layer)),
  );

  it.effect("should map list items when parsing a document", () =>
    Effect.gen(function* () {
      const markdown = yield* MarkdownService;
      const parsed = yield* markdown.parseDocument(
        "- first item\n- second item",
      );

      expect(parsed.document.blocks).toEqual([
        {
          _tag: "List",
          ordered: false,
          start: undefined,
          items: [
            [
              {
                _tag: "Paragraph",
                children: [{ _tag: "Text", value: "first item" }],
              },
            ],
            [
              {
                _tag: "Paragraph",
                children: [{ _tag: "Text", value: "second item" }],
              },
            ],
          ],
        },
      ]);
    }).pipe(Effect.provide(MarkdownService.layer)),
  );

  it.effect("should map blockquotes when parsing a document", () =>
    Effect.gen(function* () {
      const markdown = yield* MarkdownService;
      const parsed = yield* markdown.parseDocument("> quoted text");

      expect(parsed.document.blocks).toEqual([
        {
          _tag: "Blockquote",
          children: [
            {
              _tag: "Paragraph",
              children: [{ _tag: "Text", value: "quoted text" }],
            },
          ],
        },
      ]);
    }).pipe(Effect.provide(MarkdownService.layer)),
  );

  it.effect(
    "should preserve code language when parsing a fenced code block",
    () =>
      Effect.gen(function* () {
        const markdown = yield* MarkdownService;
        const parsed = yield* markdown.parseDocument("```ts\nconst x = 1\n```");

        expect(parsed.document.blocks).toEqual([
          { _tag: "CodeBlock", value: "const x = 1", language: "ts" },
        ]);
      }).pipe(Effect.provide(MarkdownService.layer)),
  );

  it.effect("should extract a title when a Markdown link has one", () =>
    Effect.gen(function* () {
      const markdown = yield* MarkdownService;
      const parsed = yield* markdown.parse(
        `I am a [link](/otherConcept "child of") that can be parsed`,
      );

      expect(parsed.links).toEqual([
        {
          label: "link",
          target: "/otherConcept",
          title: "child of",
        },
      ]);
    }).pipe(Effect.provide(MarkdownService.layer)),
  );

  it.effect(
    "should resolve metadata when a link uses a reference definition",
    () =>
      Effect.gen(function* () {
        const markdown = yield* MarkdownService;
        const parsed = yield* markdown.parse(
          'Read the [guide][g].\n\n[g]: /guide.md "reference"',
        );

        expect(parsed.links).toEqual([
          { label: "guide", target: "/guide.md", title: "reference" },
        ]);
      }).pipe(Effect.provide(MarkdownService.layer)),
  );

  it.effect("should preserve image alt text when mapping an image", () =>
    Effect.gen(function* () {
      const markdown = yield* MarkdownService;
      const parsed = yield* markdown.parseDocument(
        "![Watering diagram](/water.png)",
      );

      expect(parsed.document.blocks).toEqual([
        {
          _tag: "Paragraph",
          children: [{ _tag: "Text", value: "Watering diagram" }],
        },
      ]);
    }).pipe(Effect.provide(MarkdownService.layer)),
  );
});
