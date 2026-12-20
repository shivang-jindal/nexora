// Applies the saved theme before first paint. Kept as a separate file so the
// page carries no inline script and the CSP needs no 'unsafe-inline'.
try {
  document.documentElement.dataset.theme = localStorage.getItem("nex-theme") || "light";
} catch {
  document.documentElement.dataset.theme = "light";
}
