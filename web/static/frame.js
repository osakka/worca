// The light/dark choice of every Worca page (#233). Without a saved choice the page follows prefers-color-scheme (web/static/worca.css); the toggle in the
// header (data-theme-toggle) flips it and the choice is kept in this browser's localStorage under "worca-theme". Loaded in <head> without defer, so the saved
// choice is on <html> before the page is drawn. Public file: nothing private is in it.
(function () {
	var root = document.documentElement, key = "worca-theme";
	function saved() { try { return localStorage.getItem(key); } catch (e) { return null; } }
	function shown() {
		if (root.getAttribute("data-theme")) return root.getAttribute("data-theme");
		return window.matchMedia && matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
	}
	if (saved() === "light" || saved() === "dark") root.setAttribute("data-theme", saved());
	document.addEventListener("click", function (ev) {
		var t = ev.target.closest ? ev.target.closest("[data-theme-toggle]") : null, next;
		if (!t) return;
		next = shown() === "dark" ? "light" : "dark";
		root.setAttribute("data-theme", next);
		try { localStorage.setItem(key, next); } catch (e) { /* the choice then lasts for this page only */ }
	});
})();
