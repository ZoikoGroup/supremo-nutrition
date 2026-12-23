import TurndownService from "turndown";
import { gfm } from "turndown-plugin-gfm";

let service: TurndownService | null = null;

function turndown() {
  if (service) return service;
  const td = new TurndownService({
    headingStyle: "atx",
    bulletListMarker: "-",
    codeBlockStyle: "fenced",
    emDelimiter: "_",
    strongDelimiter: "**",
    hr: "---",
  });
  td.use(gfm);
  td.remove(["style", "script", "meta", "title", "head"]);
  // Google Docs wraps the whole paste in <b style="font-weight:normal"> — that is not bold
  td.addRule("gdocs-wrapper", {
    filter: (node) => node.nodeName === "B" && /font-weight:\s*(normal|400)/.test(node.getAttribute("style") ?? ""),
    replacement: (content) => content,
  });
  // Google Docs / Word mark bold and italic with inline styles on spans
  td.addRule("styled-span", {
    filter: (node) => node.nodeName === "SPAN" && /font-weight:\s*(bold|[6-9]00)|font-style:\s*italic/.test(node.getAttribute("style") ?? ""),
    replacement: (content, node) => {
      const style = (node as HTMLElement).getAttribute("style") ?? "";
      if (!content.trim()) return content;
      const lead = content.match(/^\s*/)?.[0] ?? "";
      const trail = content.match(/\s*$/)?.[0] ?? "";
      let core = content.trim();
      if (/font-style:\s*italic/.test(style)) core = `_${core}_`;
      if (/font-weight:\s*(bold|[6-9]00)/.test(style)) core = `**${core}**`;
      return lead + core + trail;
    },
  });
  // images pasted from Word point at the user's disk and can't be shown on the site
  td.addRule("local-images", {
    filter: (node) => node.nodeName === "IMG" && /^(file:|blob:|data:)/.test(node.getAttribute("src") ?? ""),
    replacement: () => "",
  });
  service = td;
  return td;
}

/** Converts HTML from the clipboard (Word, Google Docs, web pages) into tidy Markdown. */
export function htmlToMarkdown(html: string) {
  const cleaned = html
    .replace(/<!--\[if[\s\S]*?<!\[endif\]-->/gi, "") // Word conditional comments (list bullets, VML)
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/<o:p>[\s\S]*?<\/o:p>/gi, "")
    .replace(/<\/?(font|o:\w+|v:\w+|w:\w+)[^>]*>/gi, "");
  return tidyMarkdown(turndown().turndown(cleaned));
}

/** Pasted HTML is only worth converting when it carries structure, not just a styled line of text. */
export function hasRichStructure(html: string) {
  return /<(h[1-6]|ul|ol|li|table|strong|b|em|i|a|blockquote|img)\b|font-weight|font-style:\s*italic/i.test(html);
}

const BULLETS = /^\s*[•●▪■◦○‣∙·►▸➢✓✔§o]\s+/;

/** Normalises spacing, bullets and headings so pasted or imported text reads like a hand-written article. */
export function tidyMarkdown(md: string) {
  const lines = md
    .replace(/\r\n?/g, "\n")
    .replace(/\u00a0/g, " ")
    .replace(/[\u200b\u00ad]/g, "")
    .split("\n")
    .map((raw) => {
      let line = raw.replace(/\s+$/, "");
      if (BULLETS.test(line)) line = line.replace(BULLETS, "- ");
      line = line.replace(/^(\s*)[*+]\s+/, "$1- ");
      line = line.replace(/^(\s*\d+)\)\s+/, "$1. ");
      // a short line that is bold from end to end is really a section heading
      const bold = line.match(/^\s*\*\*([^*]{2,110})\*\*\s*:?$/);
      if (bold && !/[.!?,]$/.test(bold[1].trim())) line = `## ${bold[1].trim()}`;
      const heading = line.match(/^(#{1,6})\s+(.*)$/);
      if (heading) {
        const text = heading[2].replace(/^\*\*(.*)\*\*$/, "$1").replace(/\s#+$/, "").trim();
        line = text ? `${heading[1] === "#" ? "##" : heading[1]} ${text}` : "";
      }
      return line.replace(/\*\*\s*\*\*/g, "").replace(/ {2,}/g, (m, i) => (i === 0 ? m : " "));
    });
  return lines
    .join("\n")
    .replace(/\n(#{2,6} [^\n]+)\n(?!\n)/g, "\n$1\n\n")
    .replace(/([^\n])\n(#{2,6} )/g, "$1\n\n$2")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}
