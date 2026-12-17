function flycricketText(value) {
  return String(value || "").replace(/[ \t\r\n]+/g, " ");
}

function flycricketCopyAnchor(anchor, clone) {
  ["href", "target", "rel"].forEach(function (name) {
    if (anchor.hasAttribute(name)) clone.setAttribute(name, anchor.getAttribute(name));
  });
}

function flycricketInlineNode(node) {
  if (node.nodeType === Node.TEXT_NODE) return document.createTextNode(flycricketText(node.nodeValue));
  if (node.nodeType !== Node.ELEMENT_NODE) return null;
  if (node.tagName === "BR") return document.createTextNode(" ");
  var clone = document.createElement(node.tagName.toLowerCase());
  if (node.tagName === "A") flycricketCopyAnchor(node, clone);
  Array.from(node.childNodes).forEach(function (child) {
    var childClone = flycricketInlineNode(child);
    if (childClone) clone.appendChild(childClone);
  });
  return clone;
}

function flycricketInlineNodes(children) {
  var nodes = [];
  Array.from(children).forEach(function (child) {
    var clone = flycricketInlineNode(child);
    if (clone) nodes.push(clone);
  });
  while (nodes.length && nodes[0].nodeType === Node.TEXT_NODE && !nodes[0].nodeValue.trim()) nodes.shift();
  while (nodes.length && nodes[nodes.length - 1].nodeType === Node.TEXT_NODE && !nodes[nodes.length - 1].nodeValue.trim()) nodes.pop();
  if (!nodes.length) return nodes;
  if (nodes[0].nodeType === Node.TEXT_NODE) nodes[0].nodeValue = nodes[0].nodeValue.replace(/^\s+/, "");
  var last = nodes[nodes.length - 1];
  if (last.nodeType === Node.TEXT_NODE) last.nodeValue = last.nodeValue.replace(/\s+$/, "");
  return nodes;
}

function flycricketAppendParagraph(output, children) {
  var nodes = flycricketInlineNodes(children);
  if (!nodes.length) return;
  var paragraph = document.createElement("p");
  nodes.forEach(function (node) { paragraph.appendChild(node); });
  if (!paragraph.textContent.trim()) return;
  output.appendChild(paragraph);
}

function flycricketAppendList(output, listNode) {
  var list = document.createElement(listNode.tagName.toLowerCase());
  Array.from(listNode.children).forEach(function (item) {
    if (item.tagName !== "LI") return;
    var nodes = flycricketInlineNodes(item.childNodes);
    if (!nodes.length) return;
    var listItem = document.createElement("li");
    nodes.forEach(function (node) { listItem.appendChild(node); });
    if (!listItem.textContent.trim()) return;
    list.appendChild(listItem);
  });
  if (list.children.length) output.appendChild(list);
}

function flycricketAppendBlocks(parent, output, pending) {
  function flushPending() {
    if (!pending.length) return;
    flycricketAppendParagraph(output, pending);
    pending.length = 0;
  }

  Array.from(parent.childNodes).forEach(function (node) {
    if (node.nodeType === Node.TEXT_NODE) {
      pending.push(node);
      return;
    }
    if (node.nodeType !== Node.ELEMENT_NODE) return;

    var tag = node.tagName;
    if (tag === "BR") {
      flushPending();
      return;
    }
    if (tag === "DIV" || tag === "SECTION") {
      flushPending();
      flycricketAppendBlocks(node, output, pending);
      flushPending();
      return;
    }
    if (tag === "P") {
      flushPending();
      flycricketAppendParagraph(output, node.childNodes);
      return;
    }
    if (tag === "UL" || tag === "OL") {
      flushPending();
      flycricketAppendList(output, node);
      return;
    }
    if (tag === "HR") {
      flushPending();
      output.appendChild(document.createElement("hr"));
      return;
    }
    pending.push(node);
  });
  flushPending();
}

function flycricketContent(contentId) {
  var source = document.createElement("div");
  source.innerHTML = getContent(contentId);
  var output = document.createElement("div");
  flycricketAppendBlocks(source, output, []);
  return output.innerHTML;
}

window.fc_deploy = function (bodyContentId) {
  var form = document.getElementById("fc-form");
  var bodyField = document.getElementById("fc-body");
  var termsField = document.getElementById("fc-terms");
  if (!form || !bodyField || !termsField) return;
  bodyField.value = flycricketContent(bodyContentId);
  termsField.value = flycricketContent("tandc_content");
  form.submit();
};
