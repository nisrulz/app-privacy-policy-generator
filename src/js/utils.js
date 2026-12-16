/*  
    App Privacy Policy Generator: A simple web app to generate a generic 
    privacy policy for your Android, iOS, and Web apps

    Copyright 2017-Present Nishant Srivastava

    This program is free software: you can redistribute it and/or modify
    it under the terms of the GNU General Public License as published by
    the Free Software Foundation, either version 3 of the License, or
    (at your option) any later version.

    This program is distributed in the hope that it will be useful,
    but WITHOUT ANY WARRANTY; without even the implied warranty of
    MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
    GNU General Public License for more details.

    You should have received a copy of the GNU General Public License
    along with this program.  If not, see <http://www.gnu.org/licenses/>.
 */

var HTML_BLOCK_TAGS = {
  BLOCKQUOTE: true,
  DIV: true,
  H1: true,
  H2: true,
  H3: true,
  H4: true,
  H5: true,
  H6: true,
  HR: true,
  LI: true,
  OL: true,
  P: true,
  PRE: true,
  SECTION: true,
  TABLE: true,
  TBODY: true,
  TD: true,
  TH: true,
  THEAD: true,
  TR: true,
  UL: true,
};

var HTML_VOID_TAGS = {
  BR: true,
  HR: true,
  IMG: true,
  INPUT: true,
  LINK: true,
  META: true,
};

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function escapeHtmlText(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function serializeHtmlAttributes(node) {
  return Array.from(node.attributes).map(function (attribute) {
    return " " + attribute.name + '="' + escapeHtml(attribute.value) + '"';
  }).join("");
}

function serializeInlineNode(node) {
  if (node.nodeType === Node.TEXT_NODE) {
    return escapeHtmlText(node.nodeValue || "").replace(/[ \t\r\n]+/g, " ");
  }
  if (node.nodeType !== Node.ELEMENT_NODE) return "";

  var tag = node.tagName.toLowerCase();
  var open = "<" + tag + serializeHtmlAttributes(node) + ">";
  if (HTML_VOID_TAGS[node.tagName]) return open;

  return open + serializeInlineChildren(node) + "</" + tag + ">";
}

function serializeInlineChildren(node) {
  return Array.from(node.childNodes).map(serializeInlineNode).join("");
}

function isHtmlBlockNode(node) {
  if (node.nodeType !== Node.ELEMENT_NODE) return false;
  return node.tagName === "BR" || HTML_BLOCK_TAGS[node.tagName] === true;
}

function hasHtmlBlockChild(node) {
  return Array.from(node.childNodes).some(isHtmlBlockNode);
}

function hasHtmlContent(node) {
  if (node.nodeType === Node.TEXT_NODE) return (node.nodeValue || "").trim() !== "";
  if (node.nodeType !== Node.ELEMENT_NODE) return false;
  if (HTML_VOID_TAGS[node.tagName]) return true;
  return Array.from(node.childNodes).some(hasHtmlContent);
}

function appendFormattedChildren(parent, depth, lines) {
  var inlineParts = [];

  function flushInlineParts() {
    var inline = inlineParts.join("").replace(/[ \t\r\n]+/g, " ").trim();
    if (inline) lines.push("  ".repeat(depth) + inline);
    inlineParts = [];
  }

  Array.from(parent.childNodes).forEach(function (child) {
    if (isHtmlBlockNode(child)) {
      flushInlineParts();
      appendFormattedNode(child, depth, lines);
      return;
    }
    if (child.nodeType === Node.TEXT_NODE) {
      if (!(child.nodeValue || "").trim()) {
        if (inlineParts.length) inlineParts.push(" ");
        return;
      }
      inlineParts.push(serializeInlineNode(child));
      return;
    }
    if (child.nodeType === Node.ELEMENT_NODE) {
      inlineParts.push(serializeInlineNode(child));
    }
  });

  flushInlineParts();
}

function appendFormattedNode(node, depth, lines) {
  if (node.nodeType !== Node.ELEMENT_NODE) return;

  var indent = "  ".repeat(depth);
  var tag = node.tagName.toLowerCase();

  if (node.tagName === "BR" || node.tagName === "HR") {
    lines.push(indent + "<" + tag + ">");
    return;
  }

  if (!hasHtmlContent(node)) return;

  var attributes = serializeHtmlAttributes(node);
  if (tag === "pre") {
    lines.push(indent + "<pre" + attributes + ">" + node.innerHTML + "</pre>");
    return;
  }

  if (hasHtmlBlockChild(node)) {
    lines.push(indent + "<" + tag + attributes + ">");
    appendFormattedChildren(node, depth + 1, lines);
    lines.push(indent + "</" + tag + ">");
    return;
  }

  var inline = serializeInlineChildren(node).replace(/[ \t\r\n]+/g, " ").trim();
  lines.push(indent + "<" + tag + attributes + ">" + inline + "</" + tag + ">");
}

function formatHtmlBody(html) {
  var parsed = new DOMParser().parseFromString(String(html || ""), "text/html");
  var lines = [];
  appendFormattedChildren(parsed.body, 1, lines);
  return lines.join("\n");
}

function formatMarkdown(markdown) {
  var formatted = String(markdown || "")
    .replace(/\r\n?/g, "\n")
    .replace(/[ \t]+$/gm, "")
    .replace(/\n{3,}/g, "\n\n")
    .replace(/^(\s*)[-*+]\s{2,}/gm, "$1- ")
    .replace(/^(\s*\d+\.)\s{2,}/gm, "$1 ")
    .trim();
  return formatted ? formatted + "\n" : "";
}

function promoteMarkdownHeadings(doc) {
  var headingCount = 0;

  function visit(parent) {
    var isHeadingContainer = (
      parent === doc.body ||
      parent.tagName === "DIV" ||
      parent.tagName === "SECTION"
    );

    Array.from(parent.children).forEach(function (child) {
      if (isHeadingContainer && child.tagName === "STRONG") {
        var heading = doc.createElement(headingCount === 0 ? "h1" : "h2");
        heading.textContent = child.textContent || "";
        child.replaceWith(heading);
        headingCount += 1;
        return;
      }
      if (child.tagName === "DIV" || child.tagName === "SECTION") visit(child);
    });
  }

  visit(doc.body);
}

function convertHtmlToMd(html) {
  var service = new TurndownService({
    headingStyle: 'atx',
    codeBlockStyle: 'fenced',
    bulletListMarker: '-',
  });
  service.addRule('div', {
    filter: 'div',
    replacement: function (content) {
      return content;
    },
  });
  service.addRule('br', {
    filter: 'br',
    replacement: function () {
      return "\n\n";
    },
  });
  var doc = new DOMParser().parseFromString(html, 'text/html');
  promoteMarkdownHeadings(doc);
  return formatMarkdown(service.turndown(doc.body));
}

function getRawHTML(content, title) {
  var body = formatHtmlBody(content);
  var lines = [
    "<!DOCTYPE html>",
    "<html>",
    "<head>",
    "  <meta charset='utf-8'>",
    "  <meta name='viewport' content='width=device-width'>",
    "  <title>" + escapeHtml(title || "") + "</title>",
    "  <style>",
    "    body { font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; padding: 1em; }",
    "  </style>",
    "</head>",
    "<body>",
  ];
  if (body) lines.push(body);
  lines.push("</body>", "</html>", "");
  return lines.join("\n");
}

window.getContent = function(id) {
  var content = document.getElementById(id);
  return content ? content.innerHTML : '';
}

function getTitle(id) {
  var content = document.getElementById(id)
  if (!content) return document.title || ''
  var title = content.getElementsByTagName('strong')[0]
  return title ? (title.textContent || '') : (document.title || '')
}

function loadInTextView(id, content) {
  var textarea = document.getElementById(id)
  if (textarea) textarea.value = content
}
