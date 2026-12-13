// The one way a Worca page keeps itself current (#132). A page opts in with <main data-refresh="SECONDS"> (the portal's
// "refresh" setting, never a number here) and marks what may change with data-live="NAME". Public file: nothing private is in it.
// A page asks for updates in one place, ask(): today it asks the same page again; when the stream (#109) comes, only ask() changes.
(function () {
	var main = document.querySelector("main[data-refresh]");
	var secs = main ? parseInt(main.getAttribute("data-refresh"), 10) : 0;
	if (!(secs > 0)) return;
	var bar = document.createElement("p");
	var last = new Date();
	var fails = 0;
	bar.className = "upd";
	bar.setAttribute("role", "status");
	var h1 = main.querySelector("h1");
	if (h1) h1.insertAdjacentElement("afterend", bar); else main.insertBefore(bar, main.firstChild);
	function when() { return last.toLocaleTimeString(); }
	function fresh() { bar.className = "upd"; bar.textContent = "Last updated " + when(); }
	// after repeated failures the wait doubles each time, up to 8 times the interval and never over an hour
	function wait() { return Math.min(secs * Math.pow(2, Math.min(fails, 3)), 3600) * 1000; }
	function ask() {
		return fetch(location.href, { credentials: "same-origin", headers: { Accept: "text/html" } }).then(function (r) {
			if (!r.ok || r.redirected) throw new Error("not answered");
			return r.text();
		});
	}
	// a changed region is replaced, then the board's scroll and the focused link or field are put back
	function swap(el, html) {
		var boards = el.querySelectorAll(".board"), left = [], a = document.activeElement, key = null, i;
		for (i = 0; i < boards.length; i++) left.push(boards[i].scrollLeft);
		if (a && a !== document.body && el.contains(a)) key = a.id ? "#" + a.id : a.getAttribute("href");
		el.innerHTML = html;
		boards = el.querySelectorAll(".board");
		for (i = 0; i < boards.length && i < left.length; i++) boards[i].scrollLeft = left[i];
		if (key) {
			var all = el.querySelectorAll("a[href],button,input,select,textarea,[id]");
			for (i = 0; i < all.length; i++) {
				if ((key.charAt(0) === "#" ? "#" + all[i].id : all[i].getAttribute("href")) === key) { all[i].focus({ preventScroll: true }); break; }
			}
		}
	}
	// only a region whose markup differs is redrawn; the rest of the page, the scroll and the focus stay as they are
	function draw(html) {
		var doc = new DOMParser().parseFromString(html, "text/html");
		var live = document.querySelectorAll("[data-live]");
		for (var i = 0; i < live.length; i++) {
			var name = live[i].getAttribute("data-live");
			var now = doc.querySelector('[data-live="' + name + '"]');
			if (now && now.innerHTML !== live[i].innerHTML) swap(live[i], now.innerHTML);
		}
	}
	function tick() {
		if (document.hidden) { setTimeout(tick, secs * 1000); return; }
		ask().then(function (html) {
			draw(html);
			fails = 0;
			last = new Date();
			fresh();
		}, function () {
			fails++;
			bar.className = "upd err";
			bar.textContent = "Cannot reach the portal. Showing the view of " + when() + ". Trying again.";
		}).then(function () { setTimeout(tick, wait()); });
	}
	fresh();
	setTimeout(tick, secs * 1000);
})();
