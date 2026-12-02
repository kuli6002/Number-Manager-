const $ = id => document.getElementById(id);

const grid = $("numberGrid");
const result = $("result");
const search = $("search");

const favoriteList = $("favoriteList");
const historyList = $("historyList");

const totalCount = $("totalCount");
const favoriteCount = $("favoriteCount");
const historyCount = $("historyCount");

const STORAGE_KEY = "numberManagerFinal";

let selected = null;
let favorites = new Set();
let history = [];
let theme = "dark";

function loadData() {
  try {
    const data = JSON.parse(localStorage.getItem(STORAGE_KEY));

    if (!data || data.version !== 1) return;

    favorites = new Set(
      (Array.isArray(data.favorites) ? data.favorites : [])
        .filter(n => typeof n === "string" && /^\d{2}$/.test(n))
    );

    history = (
      Array.isArray(data.history) ? data.history : []
    ).filter(item =>
      item &&
      typeof item.number === "string" &&
      /^\d{2}$/.test(item.number) &&
      typeof item.time === "string"
    ).slice(0, 50);

    theme = data.theme === "light" ? "light" : "dark";
  } catch (error) {
    console.log("No valid saved data.");
  }
}

function saveData() {
  const data = {
    version: 1,
    favorites: [...favorites],
    history,
    theme
  };

  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch (error) {
    alert("Data သိမ်းဆည်းမှု မအောင်မြင်ပါ။");
  }
}

function applyTheme() {
  document.body.classList.toggle("light", theme === "light");
  $("themeBtn").textContent = theme === "light" ? "🌙" : "☀️";
}

$("themeBtn").addEventListener("click", () => {
  theme = theme === "dark" ? "light" : "dark";
  applyTheme();
  saveData();
});

function createGrid() {
  grid.innerHTML = "";

  for (let i = 0; i < 100; i++) {
    const number = String(i).padStart(2, "0");

    const card = document.createElement("div");
    card.className = "number-card";
    card.dataset.number = number;

    const selectBtn = document.createElement("button");
    selectBtn.className = "number-select";
    selectBtn.textContent = number;
    selectBtn.setAttribute("aria-label", "Select " + number);

    selectBtn.addEventListener("click", () => {
      selectNumber(number);
    });

    const starBtn = document.createElement("button");
    starBtn.className = "star-btn";
    starBtn.dataset.number = number;
    starBtn.setAttribute("aria-label", "Toggle favorite " + number);

    starBtn.addEventListener("click", () => {
      toggleFavorite(number);
    });

    card.append(selectBtn, starBtn);
    grid.appendChild(card);
  }

  updateGrid();
}

function updateGrid() {
  document.querySelectorAll(".number-card").forEach(card => {
    const number = card.dataset.number;

    card.classList.toggle("active", selected === number);

    const star = card.querySelector(".star-btn");
    star.textContent = favorites.has(number) ? "★" : "☆";
  });
}

function selectNumber(number) {
  selected = number;

  result.textContent = number;
  $("selectedInfo").textContent =
    "Selected at " + new Date().toLocaleTimeString();

  history.unshift({
    number,
    time: new Date().toISOString()
  });

  history = history.slice(0, 50);

  saveData();
  updateGrid();
  renderHistory();
  updateStats();
}

function toggleFavorite(number) {
  if (favorites.has(number)) {
    favorites.delete(number);
  } else {
    favorites.add(number);
  }

  saveData();
  updateGrid();
  renderFavorites();
  updateStats();
}

search.addEventListener("input", () => {
  const value = search.value.trim();
  let visible = 0;

  document.querySelectorAll(".number-card").forEach(card => {
    const match = card.dataset.number.includes(value);
    card.classList.toggle("hidden", !match);

    if (match) visible++;
  });

  $("noResults").classList.toggle("hidden", visible !== 0);
});

function renderFavorites() {
  favoriteList.innerHTML = "";

  $("favoriteLabel").textContent = favorites.size + " items";

  if (favorites.size === 0) {
    favoriteList.innerHTML =
      '<div class="empty">No favorites saved.</div>';
    return;
  }

  [...favorites].sort().forEach(number => {
    const item = document.createElement("div");
    item.className = "list-item";

    const name = document.createElement("strong");
    name.textContent = "⭐ " + number;

    const actions = document.createElement("div");
    actions.className = "list-actions";

    const viewBtn = document.createElement("button");
    viewBtn.className = "mini-btn";
    viewBtn.textContent = "View";

    viewBtn.addEventListener("click", () => {
      selectNumber(number);
      window.scrollTo({ top: 0, behavior: "smooth" });
    });

    const removeBtn = document.createElement("button");
    removeBtn.className = "mini-btn";
    removeBtn.textContent = "Remove";

    removeBtn.addEventListener("click", () => {
      toggleFavorite(number);
    });

    actions.append(viewBtn, removeBtn);
    item.append(name, actions);
    favoriteList.appendChild(item);
  });
}

function renderHistory() {
  historyList.innerHTML = "";

  if (history.length === 0) {
    historyList.innerHTML =
      '<div class="empty">No history available.</div>';
    return;
  }

  history.forEach(entry => {
    const item = document.createElement("div");
    item.className = "list-item";

    const info = document.createElement("div");

    const number = document.createElement("strong");
    number.textContent = entry.number;

    const time = document.createElement("small");
    const date = new Date(entry.time);

    time.textContent = isNaN(date.getTime())
      ? "Unknown date"
      : date.toLocaleString();

    info.append(number, time);

    const button = document.createElement("button");
    button.className = "mini-btn";
    button.textContent = "View";

    button.addEventListener("click", () => {
      selectNumber(entry.number);
    });

    item.append(info, button);
    historyList.appendChild(item);
  });
}

function updateStats() {
  totalCount.textContent = 100;
  favoriteCount.textContent = favorites.size;
  historyCount.textContent = history.length;
}

$("clearHistory").addEventListener("click", () => {
  if (!confirm("History ကို ရှင်းမှာ သေချာပါသလား?")) return;

  history = [];
  saveData();
  renderHistory();
  updateStats();
});

$("resetBtn").addEventListener("click", () => {
  selected = null;
  result.textContent = "--";
  $("selectedInfo").textContent = "No number selected";

  search.value = "";

  document.querySelectorAll(".number-card").forEach(card => {
    card.classList.remove("hidden");
  });

  $("noResults").classList.add("hidden");

  updateGrid();
});

$("exportBtn").addEventListener("click", () => {
  const backup = {
    version: 1,
    exportedAt: new Date().toISOString(),
    favorites: [...favorites],
    history,
    theme
  };

  const blob = new Blob(
    [JSON.stringify(backup, null, 2)],
    { type: "application/json" }
  );

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = "number-manager-backup.json";
  document.body.appendChild(link);
  link.click();
  link.remove();

  setTimeout(() => URL.revokeObjectURL(url), 1000);
});

$("importBtn").addEventListener("click", () => {
  $("importFile").click();
});

$("importFile").addEventListener("change", async event => {
  const file = event.target.files[0];
  if (!file) return;

  try {
    const text = await file.text();
    const data = JSON.parse(text);

    if (
      data.version !== 1 ||
      !Array.isArray(data.favorites) ||
      !Array.isArray(data.history)
    ) {
      throw new Error("Invalid backup format");
    }

    const validFavorites = data.favorites.every(n =>
      typeof n === "string" && /^\d{2}$/.test(n)
    );

    const validHistory = data.history.every(item =>
      item &&
      typeof item.number === "string" &&
      /^\d{2}$/.test(item.number) &&
      typeof item.time === "string"
    );

    if (!validFavorites || !validHistory) {
      throw new Error("Invalid number data");
    }

    favorites = new Set(data.favorites);
    history = data.history.slice(0, 50);
    theme = data.theme === "light" ? "light" : "dark";

    saveData();
    applyTheme();
    renderFavorites();
    renderHistory();
    updateGrid();
    updateStats();

    alert("Backup Import အောင်မြင်ပါပြီ!");
  } catch (error) {
    alert("Backup File မှားနေပါတယ်။");
  }

  event.target.value = "";
});

$("clearAllBtn").addEventListener("click", () => {
  if (!confirm("သိမ်းထားသော Favorites နှင့် History အားလုံး ဖျက်မှာ သေချာပါသလား?")) {
    return;
  }

  favorites.clear();
  history = [];
  selected = null;

  result.textContent = "--";
  $("selectedInfo").textContent = "No number selected";

  saveData();
  renderFavorites();
  renderHistory();
  updateGrid();
  updateStats();

  alert("Saved data ရှင်းပြီးပါပြီ။");
});

// Initialize
loadData();
createGrid();
applyTheme();
renderFavorites();
renderHistory();
updateStats();
