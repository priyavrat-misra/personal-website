const API = `${API_BASE}/views`;
const container = document.getElementById("post-views");
const viewCountEl = document.getElementById("view-count");

function getViewedState(key) {
  try {
    return sessionStorage.getItem(key) === "1";
  } catch {
    return false;
  }
}

function setViewedState(key) {
  try {
    sessionStorage.setItem(key, "1");
  } catch {
    // Ignore storage errors in restricted browsing contexts
  }
}

async function loadViews() {
  if (!container || !viewCountEl) return;

  const path = window.location.pathname;
  const storageKey = `viewed:${path}`;
  const alreadyViewed = getViewedState(storageKey);

  try {
    const response = alreadyViewed
      ? await fetch(`${API}?path=${encodeURIComponent(path)}`)
      : await fetch(API, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ path }),
          keepalive: true,
        });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    if (!alreadyViewed) {
      setViewedState(storageKey);
    }

    const count = Number((await response.text()).trim());
    if (!Number.isInteger(count)) return;

    viewCountEl.value = String(count);
    viewCountEl.textContent = `${count.toLocaleString()} ${count === 1 ? "view" : "views"}`;
    container.hidden = false;
  } catch (err) {
    console.error("Failed to load views:", err);
  }
}

void loadViews();
