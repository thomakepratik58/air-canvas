export const el = <T extends HTMLElement = HTMLElement>(id: string) =>
  document.getElementById(id) as T;
export const input = (id: string) => el<HTMLInputElement>(id);
export function btn(
  parent: string,
  label: string,
  fn: () => void,
  icon = "",
  id = "",
) {
  const b = document.createElement("button");
  b.title = label;
  b.ariaLabel = label;
  b.id = id;
  if (icon) b.innerHTML = '<i data-lucide="' + icon + '"></i>';
  else b.textContent = label;
  b.onclick = fn;
  el(parent).append(b);
  return b;
}
let timer = 0;
export function note(s: string) {
  el("notice").textContent = s;
  clearTimeout(timer);
  timer = window.setTimeout(() => (el("notice").textContent = ""), 3200);
}
