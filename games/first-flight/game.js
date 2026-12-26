export function mount(container) {
  const frame = document.createElement("iframe");
  frame.className = "game-frame";
  frame.title = "Кабіна пілота";
  frame.src = new URL("./Flight.html", import.meta.url).href;
  frame.addEventListener("load", () => {
    if (document.activeElement === document.body) frame.focus();
  }, { once: true });

  container.replaceChildren(frame);
  return () => frame.remove();
}
