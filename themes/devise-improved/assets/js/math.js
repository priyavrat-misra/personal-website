import renderMathInElement from "katex/contrib/auto-render";

const renderMath = () => {
  renderMathInElement(document.body, {
    delimiters: [
      { left: "\\[", right: "\\]", display: true },
      { left: "$$", right: "$$", display: true },
      { left: "\\(", right: "\\)", display: false },
    ],
    throwOnError: false,
  });
};

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", renderMath);
} else {
  renderMath();
}
