// Main plugin code — runs in Figma's sandbox environment

figma.showUI(__html__, { width: 520, height: 600 });

function rgbToHex(r: number, g: number, b: number): string {
  const toHex = (v: number) =>
    Math.round(v * 255)
      .toString(16)
      .padStart(2, "0");
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

function extractFills(node: SceneNode): string | null {
  if ("fills" in node && Array.isArray(node.fills) && node.fills.length > 0) {
    const fill = node.fills[0];
    if (fill.type === "SOLID") {
      return rgbToHex(fill.color.r, fill.color.g, fill.color.b);
    }
  }
  return null;
}

function extractNodeData(node: SceneNode): Record<string, any> {
  const data: Record<string, any> = {
    name: node.name,
    type: node.type,
    id: node.id,
  };

  // Dimensions
  if ("width" in node && "height" in node) {
    data.width = Math.round(node.width);
    data.height = Math.round(node.height);
  }

  // Position
  if ("x" in node && "y" in node) {
    data.x = Math.round(node.x);
    data.y = Math.round(node.y);
  }

  // Fill color
  const fill = extractFills(node);
  if (fill) {
    data.backgroundColor = fill;
  }

  // Border radius
  if ("cornerRadius" in node && typeof node.cornerRadius === "number") {
    data.borderRadius = node.cornerRadius;
  }

  // Opacity
  if ("opacity" in node && node.opacity !== 1) {
    data.opacity = node.opacity;
  }

  // Typography (TEXT nodes)
  if (node.type === "TEXT") {
    const textNode = node as TextNode;
    data.text = textNode.characters;
    if (typeof textNode.fontSize === "number") {
      data.fontSize = textNode.fontSize;
    }
    if (typeof textNode.fontName === "object" && textNode.fontName !== (figma.mixed as any)) {
      data.fontFamily = textNode.fontName.family;
      data.fontWeight = textNode.fontName.style;
    }
    if (typeof textNode.lineHeight === "object" && textNode.lineHeight !== (figma.mixed as any)) {
      const lh = textNode.lineHeight as { value: number; unit: string };
      if (lh.unit === "PIXELS") {
        data.lineHeight = `${lh.value}px`;
      } else if (lh.unit === "PERCENT") {
        data.lineHeight = `${lh.value}%`;
      }
    }
  }

  // Auto Layout
  if ("layoutMode" in node) {
    const frame = node as FrameNode;
    if (frame.layoutMode !== "NONE") {
      data.display = "flex";
      data.flexDirection = frame.layoutMode === "HORIZONTAL" ? "row" : "column";
      data.gap = frame.itemSpacing;
      data.paddingTop = frame.paddingTop;
      data.paddingRight = frame.paddingRight;
      data.paddingBottom = frame.paddingBottom;
      data.paddingLeft = frame.paddingLeft;

      if (frame.primaryAxisAlignItems === "CENTER") data.justifyContent = "center";
      else if (frame.primaryAxisAlignItems === "MAX") data.justifyContent = "flex-end";
      else if (frame.primaryAxisAlignItems === "SPACE_BETWEEN") data.justifyContent = "space-between";

      if (frame.counterAxisAlignItems === "CENTER") data.alignItems = "center";
      else if (frame.counterAxisAlignItems === "MAX") data.alignItems = "flex-end";
    }
  }

  // Children
  if ("children" in node) {
    data.children = (node as FrameNode).children.map(extractNodeData);
  }

  return data;
}

function generateCSS(data: Record<string, any>, className: string): string {
  const props: string[] = [];

  if (data.width) props.push(`  width: ${data.width}px;`);
  if (data.height) props.push(`  height: ${data.height}px;`);
  if (data.backgroundColor) props.push(`  background-color: ${data.backgroundColor};`);
  if (data.borderRadius) props.push(`  border-radius: ${data.borderRadius}px;`);
  if (data.opacity !== undefined) props.push(`  opacity: ${data.opacity};`);
  if (data.display) props.push(`  display: ${data.display};`);
  if (data.flexDirection) props.push(`  flex-direction: ${data.flexDirection};`);
  if (data.gap) props.push(`  gap: ${data.gap}px;`);
  if (data.justifyContent) props.push(`  justify-content: ${data.justifyContent};`);
  if (data.alignItems) props.push(`  align-items: ${data.alignItems};`);
  if (data.paddingTop || data.paddingRight || data.paddingBottom || data.paddingLeft) {
    props.push(`  padding: ${data.paddingTop || 0}px ${data.paddingRight || 0}px ${data.paddingBottom || 0}px ${data.paddingLeft || 0}px;`);
  }
  if (data.fontSize) props.push(`  font-size: ${data.fontSize}px;`);
  if (data.fontFamily) props.push(`  font-family: "${data.fontFamily}";`);
  if (data.fontWeight) props.push(`  font-weight: ${data.fontWeight};`);
  if (data.lineHeight) props.push(`  line-height: ${data.lineHeight};`);

  let css = `.${className} {\n${props.join("\n")}\n}\n`;

  if (data.children) {
    data.children.forEach((child: Record<string, any>, i: number) => {
      const childClass = `${className}__${child.name?.replace(/[^a-zA-Z0-9]/g, "-").toLowerCase() || `child-${i}`}`;
      css += "\n" + generateCSS(child, childClass);
    });
  }

  return css;
}

function generateHTML(data: Record<string, any>, className: string, indent = 0): string {
  const pad = "  ".repeat(indent);
  const tag = data.type === "TEXT" ? "span" : "div";

  if (data.type === "TEXT") {
    return `${pad}<${tag} class="${className}">${data.text || ""}</${tag}>`;
  }

  if (data.children && data.children.length > 0) {
    const childrenHTML = data.children
      .map((child: Record<string, any>, i: number) => {
        const childClass = `${className}__${child.name?.replace(/[^a-zA-Z0-9]/g, "-").toLowerCase() || `child-${i}`}`;
        return generateHTML(child, childClass, indent + 1);
      })
      .join("\n");
    return `${pad}<${tag} class="${className}">\n${childrenHTML}\n${pad}</${tag}>`;
  }

  return `${pad}<${tag} class="${className}"></${tag}>`;
}

// Listen for selection changes
figma.on("selectionchange", () => {
  const selection = figma.currentPage.selection;
  if (selection.length === 0) {
    figma.ui.postMessage({ type: "empty" });
    return;
  }

  const node = selection[0];
  const data = extractNodeData(node);
  const rootClass = node.name.replace(/[^a-zA-Z0-9]/g, "-").toLowerCase();
  const css = generateCSS(data, rootClass);
  const html = generateHTML(data, rootClass);

  figma.ui.postMessage({
    type: "export",
    data,
    css,
    html,
    nodeName: node.name,
  });
});

// Handle messages from UI
figma.ui.onmessage = (msg: { type: string }) => {
  if (msg.type === "export-current") {
    const selection = figma.currentPage.selection;
    if (selection.length === 0) {
      figma.ui.postMessage({ type: "empty" });
      return;
    }
    const node = selection[0];
    const data = extractNodeData(node);
    const rootClass = node.name.replace(/[^a-zA-Z0-9]/g, "-").toLowerCase();
    const css = generateCSS(data, rootClass);
    const html = generateHTML(data, rootClass);

    figma.ui.postMessage({
      type: "export",
      data,
      css,
      html,
      nodeName: node.name,
    });
  }
};
