import { create } from "asciinema-player";

const parseBoolean = (value) => value !== "false";

const initPlayers = () => {
  document.querySelectorAll(".asciinema-player[data-src]").forEach((el) => {
    if (el.dataset.initialized === "true") return;
    el.dataset.initialized = "true";

    const opts = { theme: "tango", controls: "auto" };
    if (el.dataset.cols) opts.cols = Number(el.dataset.cols);
    if (el.dataset.rows) opts.rows = Number(el.dataset.rows);
    if (el.dataset.preload) opts.preload = parseBoolean(el.dataset.preload);
    if (el.dataset.keystroke)
      opts.keystrokeOverlay = parseBoolean(el.dataset.keystroke);
    if (el.dataset.loop) opts.loop = parseBoolean(el.dataset.loop);
    if (el.dataset.speed) opts.speed = Number(el.dataset.speed);
    if (el.dataset.poster) opts.poster = el.dataset.poster;
    if (el.dataset.controls) opts.controls = parseBoolean(el.dataset.controls);

    create(el.dataset.src, el, opts);
  });
};

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initPlayers);
} else {
  initPlayers();
}
