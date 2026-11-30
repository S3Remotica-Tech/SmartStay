// Bill templates v2 — rich text for Notes / Terms / Acknowledgement.
// The editor stores a small HTML subset. Everything that comes out of the
// editor goes through sanitize(), and the preview turns the sanitized HTML
// into React elements itself (no innerHTML on the page), so pasted markup
// can never run.
const KEEP = { P: "p", BR: "br", B: "b", I: "i", U: "u", UL: "ul", OL: "ol", LI: "li" };
const RENAME = { STRONG: "B", EM: "I", DIV: "P" };
const BILL_RULES = { keep: KEEP, rename: RENAME };

function parse(html) {
  return new DOMParser().parseFromString(`<body>${html || ""}</body>`, "text/html").body;
}

function clean(node, out, rules) {
  node.childNodes.forEach((child) => {
    if (child.nodeType === Node.TEXT_NODE) {
      out.appendChild(document.createTextNode(child.textContent));
      return;
    }
    if (child.nodeType !== Node.ELEMENT_NODE) return;
    const name = rules.rename[child.tagName] || child.tagName;
    if (name === "SCRIPT" || name === "STYLE") return;
    if (rules.keep[name]) {
      const element = document.createElement(rules.keep[name]);
      clean(child, element, rules);
      out.appendChild(element);
    } else {
      clean(child, out, rules);
    }
  });
}

/**
 * Keeps only p, br, b, i, u, ul, ol, li (no attributes); everything else is
 * unwrapped. Another editor can pass its own `{ keep, rename }` tag rules.
 */
export function sanitize(html, rules = BILL_RULES) {
  const holder = document.createElement("div");
  clean(parse(html), holder, rules);
  return holder.innerHTML;
}

/** The text a reader sees (for length checks and "is it empty"). */
export const plainText = (html) => parse(html).textContent.replace(/\s+/g, " ").trim();

/** Sanitized HTML → a tree of { tag, children } / strings the preview renders. */
export function toTree(html, rules = BILL_RULES) {
  const build = (node) =>
    Array.from(node.childNodes).map((child) => {
      if (child.nodeType === Node.TEXT_NODE) return child.textContent;
      return { tag: child.tagName.toLowerCase(), children: build(child) };
    });
  return build(parse(sanitize(html, rules)));
}
