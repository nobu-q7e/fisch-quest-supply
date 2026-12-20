const STORAGE_KEYS = {
  offers: "fisch_trade_offers_v1",
  ghConfig: "fisch_trade_gh_config_v1"
};

let state = {
  config: {
    githubOwner: "",
    githubRepo: ""
  },
  questItems: [],
  offers: []
};

const els = {
  form: document.getElementById("tradeForm"),
  clientHandle: document.getElementById("clientHandle"),
  questItemInput: document.getElementById("questItemInput"),
  quantityInput: document.getElementById("quantityInput"),
  mutationInput: document.getElementById("mutationInput"),
  offerInput: document.getElementById("offerInput"),
  notesInput: document.getElementById("notesInput"),
  previewBox: document.getElementById("previewBox"),
  markdownOutput: document.getElementById("markdownOutput"),
  statusMessage: document.getElementById("statusMessage"),
  githubIssueBtn: document.getElementById("githubIssueBtn"),
  copyMarkdownBtn: document.getElementById("copyMarkdownBtn"),
  ghOwnerInput: document.getElementById("ghOwnerInput"),
  ghRepoInput: document.getElementById("ghRepoInput"),
  saveGhBtn: document.getElementById("saveGhBtn"),
  repoBadge: document.getElementById("repoBadge"),
  checklist: document.getElementById("checklist"),
  offersList: document.getElementById("offersList"),
  exportJsonBtn: document.getElementById("exportJsonBtn"),
  clearBoardBtn: document.getElementById("clearBoardBtn")
};

function loadSavedState() {
  try {
    const savedOffers = localStorage.getItem(STORAGE_KEYS.offers);
    if (savedOffers) {
      state.offers = JSON.parse(savedOffers);
    }
  } catch (err) {
    state.offers = [];
  }

  try {
    const savedGh = localStorage.getItem(STORAGE_KEYS.ghConfig);
    if (savedGh) {
      const parsed = JSON.parse(savedGh);
      state.config.githubOwner = parsed.githubOwner || "";
      state.config.githubRepo = parsed.githubRepo || "";
    }
  } catch (err) {
    // Ignore storage errors
  }
}

async function init() {
  loadSavedState();

  try {
    const res = await fetch("items.json");
    const data = await res.json();
    state.questItems = Array.isArray(data.questItems) ? data.questItems : [];
    if (!state.config.githubOwner && data.config?.githubOwner && data.config.githubOwner !== "YOUR_GITHUB_USERNAME") {
      state.config.githubOwner = data.config.githubOwner;
    }
    if (!state.config.githubRepo && data.config?.githubRepo && data.config.githubRepo !== "YOUR_REPO_NAME") {
      state.config.githubRepo = data.config.githubRepo;
    }
  } catch (err) {
    state.questItems = [
      { name: "Megalodon", category: "Boss / Event Fish" },
      { name: "Enchant Relic", category: "Quest / Progression Item" }
    ];
  }

  els.ghOwnerInput.value = state.config.githubOwner;
  els.ghRepoInput.value = state.config.githubRepo;
  updateRepoBadge();
  renderChecklist();
  renderOffers();
  attachEvents();
}

function updateRepoBadge() {
  const { githubOwner, githubRepo } = state.config;
  if (githubOwner && githubRepo) {
    els.repoBadge.textContent = `GitHub Repo: ${githubOwner}/${githubRepo}`;
  } else {
    els.repoBadge.textContent = "GitHub Repo: Not configured yet";
  }
}

function renderChecklist() {
  els.checklist.innerHTML = "";

  state.questItems.forEach((item) => {
    if (item.category === "Custom") return;
    const li = document.createElement("li");
    const spanName = document.createElement("span");
    spanName.textContent = item.name;
    const spanCat = document.createElement("span");
    spanCat.className = "tag";
    spanCat.textContent = item.category || "Quest";
    li.appendChild(spanName);
    li.appendChild(spanCat);
    els.checklist.appendChild(li);
  });
}

function getFormTradeData() {
  const handle = els.clientHandle.value.trim();
  const questItem = els.questItemInput.value.trim();
  const quantity = Math.max(1, parseInt(els.quantityInput.value, 10) || 1);
  const mutation = els.mutationInput.value.trim();
  const offer = els.offerInput.value.trim();
  const notes = els.notesInput.value.trim();

  return {
    id: `trade-${Date.now()}`,
    handle,
    questItem,
    quantity,
    mutation,
    offer,
    notes,
    createdAt: new Date().toISOString()
  };
}

function formatTradeMarkdown(trade) {
  const lines = [
    `### Trade Request: ${trade.quantity}x ${trade.questItem}`,
    `- **Trader / Handle:** ${trade.handle || "Unspecified"}`,
    `- **Quest Item / Fish:** ${trade.questItem} (x${trade.quantity})`,
    `- **Mutation / Trait:** ${trade.mutation || "Any / Not specified"}`,
    `- **Offering:** ${trade.offer || "Unspecified"}`
  ];
  if (trade.notes) {
    lines.push(`- **Notes:** ${trade.notes}`);
  }
  return lines.join("\n");
}

function saveOffers() {
  try {
    localStorage.setItem(STORAGE_KEYS.offers, JSON.stringify(state.offers));
  } catch (err) {
    // Ignore storage quota errors
  }
}

function renderOffers() {
  els.offersList.innerHTML = "";
  if (!state.offers.length) {
    const empty = document.createElement("p");
    empty.className = "empty-state";
    empty.textContent = "No trade offers logged yet. Submit the form above to add one.";
    els.offersList.appendChild(empty);
    return;
  }

  state.offers.forEach((trade) => {
    const card = document.createElement("article");
    card.className = "offer-card";

    const top = document.createElement("div");
    top.className = "offer-top";

    const title = document.createElement("div");
    title.className = "offer-title";
    title.textContent = `${trade.quantity}x ${trade.questItem}`;

    const meta = document.createElement("div");
    meta.className = "offer-meta";
    meta.textContent = trade.handle || "Anonymous";

    top.appendChild(title);
    top.appendChild(meta);

    const offerText = document.createElement("p");
    offerText.className = "offer-body";
    offerText.textContent = `Offering: ${trade.offer}`;

    card.appendChild(top);
    card.appendChild(offerText);

    if (trade.mutation) {
      const mutText = document.createElement("p");
      mutText.className = "offer-meta";
      mutText.textContent = `Mutation/Trait: ${trade.mutation}`;
      card.appendChild(mutText);
    }

    if (trade.notes) {
      const notesText = document.createElement("p");
      notesText.className = "offer-meta";
      notesText.textContent = `Notes: ${trade.notes}`;
      card.appendChild(notesText);
    }

    els.offersList.appendChild(card);
  });
}

function attachEvents() {
  els.saveGhBtn.addEventListener("click", () => {
    state.config.githubOwner = els.ghOwnerInput.value.trim();
    state.config.githubRepo = els.ghRepoInput.value.trim();
    localStorage.setItem(STORAGE_KEYS.ghConfig, JSON.stringify(state.config));
    updateRepoBadge();
    els.statusMessage.textContent = "GitHub settings saved.";
    els.previewBox.classList.remove("hidden");
  });

  els.form.addEventListener("submit", (e) => {
    e.preventDefault();
    if (!els.form.reportValidity()) return;

    const trade = getFormTradeData();
    state.offers.unshift(trade);
    saveOffers();
    renderOffers();

    const md = formatTradeMarkdown(trade);
    els.markdownOutput.textContent = md;
    els.previewBox.classList.remove("hidden");
    els.statusMessage.textContent = "Added to board & formatted.";
  });

  els.copyMarkdownBtn.addEventListener("click", async () => {
    const trade = getFormTradeData();
    const md = formatTradeMarkdown(trade);
    els.markdownOutput.textContent = md;
    els.previewBox.classList.remove("hidden");

    try {
      await navigator.clipboard.writeText(md);
      els.statusMessage.textContent = "Copied Markdown to clipboard.";
    } catch (err) {
      els.statusMessage.textContent = "Ready to copy from box below.";
    }
  });

  els.githubIssueBtn.addEventListener("click", () => {
    if (!els.form.reportValidity()) return;
    const { githubOwner, githubRepo } = state.config;
    if (!githubOwner || !githubRepo) {
      els.previewBox.classList.remove("hidden");
      els.statusMessage.textContent = "Enter your GitHub Username and Repo Name on the right first.";
      return;
    }

    const trade = getFormTradeData();
    const title = encodeURIComponent(`[Trade Offer] ${trade.quantity}x ${trade.questItem} — from ${trade.handle}`);
    const body = encodeURIComponent(formatTradeMarkdown(trade));
    const url = `https://github.com/${encodeURIComponent(githubOwner)}/${encodeURIComponent(githubRepo)}/issues/new?title=${title}&body=${body}`;
    window.open(url, "_blank", "noopener,noreferrer");
  });

  els.exportJsonBtn.addEventListener("click", () => {
    const blob = new Blob([JSON.stringify(state.offers, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "fisch-trade-offers.json";
    a.click();
    URL.revokeObjectURL(url);
  });

  els.clearBoardBtn.addEventListener("click", () => {
    state.offers = [];
    saveOffers();
    renderOffers();
  });
}

init();
