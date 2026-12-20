const API = `${API_BASE}/views`;

function renderViewCount(container, countEl, count) {
  countEl.value = String(count);
  countEl.textContent = `${count.toLocaleString()} views`;
  container.hidden = false;
}

async function loadPostViews() {
  const container = document.getElementById("post-views");
  if (!container) return;

  const path = window.location.pathname;
  const storageKey = `viewed:${path}`;

  try {
    const alreadyViewed = sessionStorage.getItem(storageKey) === "1";
    const response = alreadyViewed
      ? await fetch(`${API}?path=${encodeURIComponent(path)}`)
      : await fetch(API, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ path }),
          keepalive: true,
        });

    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    if (!alreadyViewed) sessionStorage.setItem(storageKey, "1");

    const count = Number((await response.text()).trim());
    renderViewCount(container, document.getElementById("view-count"), count);
  } catch (err) {
    console.error("Failed to load views:", err);
  }
}

async function loadListViews() {
  const list = document.getElementById("post-list");
  if (!list) return;

  try {
    const response = await fetch(API);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);

    const counts = await response.json();
    for (const item of list.children) {
      const path = item.querySelector("a[href]").pathname;
      renderViewCount(
        item.querySelector(".post-views"),
        item.querySelector(".view-count"),
        counts[path] ?? 0,
      );
    }
  } catch (err) {
    console.error("Failed to load views:", err);
  }
}

void loadPostViews();
void loadListViews();
