import { Fragment, type ReactNode, useEffect, useMemo, useState } from "react";

type HeadingLevel = 1 | 2 | 3 | 4 | 5 | 6;

type MarkdownBlock =
  | { type: "heading"; level: HeadingLevel; content: string }
  | { type: "paragraph"; content: string }
  | { type: "unordered-list"; items: string[] }
  | { type: "ordered-list"; items: string[] };

export function MarkdownMessage({ content }: { content: string }) {
  const blocks = parseMarkdownBlocks(content);

  return (
    <div className="space-y-3 break-words">
      {blocks.map((block, index) => {
        if (block.type === "heading") {
          const HeadingTag = `h${block.level}` as const;

          return (
            <HeadingTag
              key={index}
              className={getHeadingClassName(block.level)}
            >
              {renderInlineMarkdown(block.content)}
            </HeadingTag>
          );
        }

        if (block.type === "unordered-list") {
          return (
            <ul key={index} className="list-disc space-y-1 pl-5">
              {block.items.map((item, itemIndex) => (
                <li key={itemIndex}>{renderInlineMarkdown(item)}</li>
              ))}
            </ul>
          );
        }

        if (block.type === "ordered-list") {
          return (
            <ol key={index} className="list-decimal space-y-1 pl-5">
              {block.items.map((item, itemIndex) => (
                <li key={itemIndex}>{renderInlineMarkdown(item)}</li>
              ))}
            </ol>
          );
        }

        return <p key={index}>{renderInlineMarkdown(block.content)}</p>;
      })}
    </div>
  );
}

export function StreamingMarkdownMessage({
  content,
  onComplete,
  onProgress,
}: {
  content: string;
  onComplete: () => void;
  onProgress?: () => void;
}) {
  const chunks = useMemo(() => buildRevealChunks(content), [content]);
  const [visibleChunkCount, setVisibleChunkCount] = useState(0);
  const visibleContent = chunks.slice(0, visibleChunkCount).join("");

  useEffect(() => {
    setVisibleChunkCount(0);
  }, [content]);

  useEffect(() => {
    if (visibleChunkCount >= chunks.length) {
      onComplete();
      return;
    }

    const timeout = window.setTimeout(
      () => {
        setVisibleChunkCount((count) => Math.min(count + 1, chunks.length));
      },
      chunks[visibleChunkCount]?.includes("\n") ? 120 : 28,
    );

    return () => window.clearTimeout(timeout);
  }, [chunks, onComplete, visibleChunkCount]);

  useEffect(() => {
    if (visibleChunkCount > 0) onProgress?.();
  }, [onProgress, visibleChunkCount]);

  return <MarkdownMessage content={visibleContent} />;
}

function parseMarkdownBlocks(content: string) {
  const lines = content.replace(/\r\n/g, "\n").split("\n");
  const blocks: MarkdownBlock[] = [];
  let paragraphLines: string[] = [];
  let listItems: string[] = [];
  let listType: "ordered-list" | "unordered-list" | null = null;

  function flushParagraph() {
    if (!paragraphLines.length) return;
    blocks.push({
      type: "paragraph",
      content: paragraphLines.join(" "),
    });
    paragraphLines = [];
  }

  function flushList() {
    if (!listItems.length || !listType) return;
    blocks.push({
      type: listType,
      items: listItems,
    });
    listItems = [];
    listType = null;
  }

  for (const rawLine of lines) {
    const line = rawLine.trim();

    if (!line) {
      flushParagraph();
      flushList();
      continue;
    }

    const headingMatch = line.match(/^(#{1,6})\s+(.+)$/);
    if (headingMatch) {
      flushParagraph();
      flushList();
      blocks.push({
        type: "heading",
        level: headingMatch[1].length as HeadingLevel,
        content: headingMatch[2],
      });
      continue;
    }

    const orderedMatch = line.match(/^\d+\.\s+(.+)$/);
    if (orderedMatch) {
      flushParagraph();
      if (listType !== "ordered-list") flushList();
      listType = "ordered-list";
      listItems.push(orderedMatch[1]);
      continue;
    }

    const unorderedMatch = line.match(/^[-*]\s+(.+)$/);
    if (unorderedMatch) {
      flushParagraph();
      if (listType !== "unordered-list") flushList();
      listType = "unordered-list";
      listItems.push(unorderedMatch[1]);
      continue;
    }

    flushList();
    paragraphLines.push(line);
  }

  flushParagraph();
  flushList();

  return blocks.length
    ? blocks
    : ([{ type: "paragraph", content }] satisfies MarkdownBlock[]);
}

function getHeadingClassName(level: HeadingLevel) {
  if (level === 1) return "text-xl font-semibold leading-7 text-foreground";
  if (level === 2) return "text-lg font-semibold leading-7 text-foreground";
  if (level === 3) return "text-base font-semibold leading-6 text-foreground";

  return "text-sm font-semibold leading-6 text-foreground";
}

function renderInlineMarkdown(text: string) {
  const parts: ReactNode[] = [];
  const markdownPattern =
    /(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`|\[[^\]]+\]\(https?:\/\/[^)\s]+\))/g;
  let lastIndex = 0;

  for (const match of text.matchAll(markdownPattern)) {
    const [token] = match;
    const index = match.index ?? 0;

    if (index > lastIndex) {
      parts.push(text.slice(lastIndex, index));
    }

    parts.push(renderInlineToken(token, parts.length));
    lastIndex = index + token.length;
  }

  if (lastIndex < text.length) {
    parts.push(text.slice(lastIndex));
  }

  return parts.map((part, index) => <Fragment key={index}>{part}</Fragment>);
}

function renderInlineToken(token: string, key: number) {
  if (token.startsWith("**") && token.endsWith("**")) {
    return <strong key={key}>{token.slice(2, -2)}</strong>;
  }

  if (token.startsWith("*") && token.endsWith("*")) {
    return <em key={key}>{token.slice(1, -1)}</em>;
  }

  if (token.startsWith("`") && token.endsWith("`")) {
    return (
      <code
        key={key}
        className="rounded bg-slate-100 px-1 py-0.5 font-mono text-[0.92em]"
      >
        {token.slice(1, -1)}
      </code>
    );
  }

  const linkMatch = token.match(/^\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)$/);
  if (linkMatch) {
    return (
      <a
        key={key}
        className="font-medium text-primary underline underline-offset-2"
        href={linkMatch[2]}
        rel="noreferrer"
        target="_blank"
      >
        {linkMatch[1]}
      </a>
    );
  }

  return token;
}

function buildRevealChunks(content: string) {
  const normalized = content.replace(/\r\n/g, "\n");
  const hasRealLineBreaks = normalized.includes("\n");

  if (hasRealLineBreaks) {
    return normalized.match(/[^\n]*\n+|[^\n]+$/g) ?? [normalized];
  }

  return normalized.match(/\S+\s*/g) ?? [normalized];
}
