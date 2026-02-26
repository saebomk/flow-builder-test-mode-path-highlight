// UI script — runs inside the plugin iframe

const app = document.getElementById("app")!;
const tabCSS = document.getElementById("tab-css") as HTMLButtonElement;
const tabHTML = document.getElementById("tab-html") as HTMLButtonElement;
const tabJSON = document.getElementById("tab-json") as HTMLButtonElement;
const codeBlock = document.getElementById("code-block")!;
const copyBtn = document.getElementById("copy-btn") as HTMLButtonElement;
const nodeName = document.getElementById("node-name")!;
const emptyState = document.getElementById("empty-state")!;
const codeContainer = document.getElementById("code-container")!;

let currentData: { css: string; html: string; data: any } | null = null;
let activeTab = "css";

function setActiveTab(tab: string) {
  activeTab = tab;
  [tabCSS, tabHTML, tabJSON].forEach((btn) => btn.classList.remove("active"));
  if (tab === "css") tabCSS.classList.add("active");
  else if (tab === "html") tabHTML.classList.add("active");
  else tabJSON.classList.add("active");
  renderCode();
}

function renderCode() {
  if (!currentData) return;
  if (activeTab === "css") {
    codeBlock.textContent = currentData.css;
  } else if (activeTab === "html") {
    codeBlock.textContent = currentData.html;
  } else {
    codeBlock.textContent = JSON.stringify(currentData.data, null, 2);
  }
}

tabCSS.addEventListener("click", () => setActiveTab("css"));
tabHTML.addEventListener("click", () => setActiveTab("html"));
tabJSON.addEventListener("click", () => setActiveTab("json"));

copyBtn.addEventListener("click", () => {
  if (!codeBlock.textContent) return;
  navigator.clipboard.writeText(codeBlock.textContent).then(() => {
    copyBtn.textContent = "Copied!";
    setTimeout(() => (copyBtn.textContent = "Copy"), 1500);
  });
});

window.onmessage = (event: MessageEvent) => {
  const msg = event.data.pluginMessage;
  if (!msg) return;

  if (msg.type === "empty") {
    emptyState.style.display = "flex";
    codeContainer.style.display = "none";
    return;
  }

  if (msg.type === "export") {
    emptyState.style.display = "none";
    codeContainer.style.display = "flex";
    nodeName.textContent = msg.nodeName;
    currentData = { css: msg.css, html: msg.html, data: msg.data };
    renderCode();
  }
};

// Request initial export on load
parent.postMessage({ pluginMessage: { type: "export-current" } }, "*");
