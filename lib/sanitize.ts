import katex from "katex";
import sanitizeHtml from "sanitize-html";

const ALLOWED_TAGS = [
  ...sanitizeHtml.defaults.allowedTags,
  "img",
  "h1",
  "h2",
  "h3",
  "h4",
  "pre",
  "code",
  "span",
  "u",
  "s",
  "sub",
  "sup",
  "table",
  "thead",
  "tbody",
  "tr",
  "th",
  "td",
  "math",
  "semantics",
  "mrow",
  "mi",
  "mo",
  "mn",
  "msup",
  "msub",
  "mfrac",
  "msqrt",
  "annotation",
];

const ALLOWED_ATTRIBUTES: sanitizeHtml.IOptions["allowedAttributes"] = {
  ...sanitizeHtml.defaults.allowedAttributes,
  "*": ["class", "style"],
  a: ["href", "target", "rel"],
  img: ["src", "alt", "title", "width", "height"],
  code: ["class"],
  span: ["class", "style", "aria-hidden"],
  annotation: ["encoding"],
};

export function sanitizeRichHtml(dirty: string | null | undefined): string {
  if (!dirty) return "";
  return sanitizeHtml(dirty, {
    allowedTags: ALLOWED_TAGS,
    allowedAttributes: ALLOWED_ATTRIBUTES,
    allowedSchemes: ["http", "https", "mailto"],
    transformTags: {
      a: sanitizeHtml.simpleTransform("a", { target: "_blank", rel: "noopener noreferrer" }),
    },
  });
}

/**
 * Render LaTeX formulas wrapped in $$...$$ (display) or $...$ (inline) using KaTeX,
 * then sanitize the resulting HTML safely.
 */
export function renderRichContentWithMath(rawHtml: string | null | undefined): string {
  if (!rawHtml) return "";

  let processed = rawHtml.replace(/\$\$([\s\S]+?)\$\$/g, (_, expr: string) => {
    try {
      return katex.renderToString(expr.trim(), { displayMode: true, throwOnError: false });
    } catch {
      return expr;
    }
  });

  processed = processed.replace(/(?<!\\)\$([^$\n<>]+?)\$/g, (_, expr: string) => {
    try {
      return katex.renderToString(expr.trim(), { displayMode: false, throwOnError: false });
    } catch {
      return expr;
    }
  });

  return sanitizeRichHtml(processed);
}
