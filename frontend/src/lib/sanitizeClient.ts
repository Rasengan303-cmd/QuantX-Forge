const ALLOWED_ELEMENTS = [
  "p",
  "br",
  "h2",
  "h3",
  "h4",
  "strong",
  "b",
  "em",
  "i",
  "u",
  "s",
  "ul",
  "ol",
  "li",
  "blockquote",
  "a",
  "img",
  "span",
  "code",
  "pre",
];

const ALLOWED_ATTRIBUTES = ["href", "src", "alt", "target", "rel"];

let domPurifyPromise: Promise<typeof import("dompurify")["default"]> | null = null;

function loadDomPurify() {
  domPurifyPromise ??= import("dompurify").then((mod) => mod.default);
  return domPurifyPromise;
}

type SanitizerElement = Element & {
  setHTML?: (input: string, options?: { sanitizer?: unknown }) => void;
};

/**
 * Safely sanitize and inject untrusted HTML into an element.
 * Uses the native Sanitizer API (`Element.prototype.setHTML`) when available,
 * and code-splits DOMPurify as a fallback for browsers without it.
 */
export async function safeSetHTML(el: Element, html: string): Promise<void> {
  if ("setHTML" in Element.prototype) {
    (el as SanitizerElement).setHTML!(html, {
      sanitizer: {
        elements: ALLOWED_ELEMENTS,
        attributes: ALLOWED_ATTRIBUTES,
      },
    });
    return;
  }

  const DOMPurify = await loadDomPurify();
  el.innerHTML = DOMPurify.sanitize(html, {
    ALLOWED_TAGS: [...ALLOWED_ELEMENTS, "#text"],
    ALLOWED_ATTR: ALLOWED_ATTRIBUTES,
    ALLOW_ARIA_ATTR: false,
    ALLOW_DATA_ATTR: false,
    KEEP_CONTENT: false,
  });
}

