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
	function fresh() { bar.className = "upd"; bar.textContent = main.querySelector(".age") ? "" : "Last updated " + when(); }
	// after repeated failures the wait doubles each time, up to 8 times the interval and never over an hour
	function wait() { return Math.min(secs * Math.pow(2, Math.min(fails, 3)), 3600) * 1000; }
	function ask() {
		return fetch(location.href, { credentials: "same-origin", headers: { Accept: "text/html" } }).then(function (r) {
			if (!r.ok || r.redirected) throw new Error("not answered");
			return r.text();
		});
	}
	// how an element is found again after a redraw: its id, else its link target, name or aria-label, else its data-id or
	// data-key, else its first data-* attribute, else its tag. Elements may share a key: keys() adds their place among them.
	function keyOf(e) {
		var j, at, v;
		if (e.id) return "#" + e.id;
		if (e.getAttribute("href")) return e.getAttribute("href");
		if (e.getAttribute("name")) return e.tagName + "[name=" + e.getAttribute("name") + "]";
		if (e.getAttribute("aria-label")) return e.tagName + "[aria-label=" + e.getAttribute("aria-label") + "]";
		v = e.getAttribute("data-id") !== null ? "data-id" : e.getAttribute("data-key") !== null ? "data-key" : null;
		if (v) return e.tagName + "[" + v + "=" + e.getAttribute(v) + "]";
		for (j = 0; j < e.attributes.length; j++) {
			at = e.attributes[j];
			if (at.name.indexOf("data-") === 0) return e.tagName + "[" + at.name + "=" + at.value + "]";
		}
		return e.tagName;
	}
	// the unique keys of all elements inside el, in one pass: the key, then "~" and the place among elements with that key
	function keys(el) {
		var all = el.getElementsByTagName("*"), seen = {}, out = [], i, k;
		for (i = 0; i < all.length; i++) {
			k = keyOf(all[i]);
			seen[k] = (seen[k] || 0) + 1;
			out.push(k + "~" + (seen[k] - 1));
		}
		return out;
	}
	// a changed region is replaced, then the scroll of everything inside it and the focused element are put back
	function swap(el, html) {
		var all = el.getElementsByTagName("*"), ks = keys(el), pos = [], a = document.activeElement, key = null, i, j;
		for (i = 0; i < all.length; i++) {
			if (all[i].scrollLeft || all[i].scrollTop) pos.push([ks[i], all[i].scrollLeft, all[i].scrollTop]);
			if (all[i] === a && a !== document.body) key = ks[i];
		}
		el.innerHTML = html;
		all = el.getElementsByTagName("*");
		ks = keys(el);
		for (i = 0; i < all.length; i++) {
			for (j = 0; j < pos.length; j++) {
				if (pos[j][0] === ks[i]) { all[i].scrollLeft = pos[j][1]; all[i].scrollTop = pos[j][2]; pos.splice(j, 1); break; }
			}
			if (key !== null && ks[i] === key) { all[i].focus({ preventScroll: true }); key = null; }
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
	// the age line (<p class="age" data-at="SECOND READ"><span class="ago">) counts up between refreshes
	function ago() {
		var els = document.querySelectorAll(".age[data-at]"), i, s, t;
		for (i = 0; i < els.length; i++) {
			s = Math.max(0, Math.floor(Date.now() / 1000) - parseInt(els[i].getAttribute("data-at"), 10));
			t = s < 60 ? s + " s" : s < 3600 ? Math.floor(s / 60) + " min" : Math.floor(s / 3600) + " h";
			els[i].querySelector(".ago").textContent = t;
		}
	}
	fresh();
	ago();
	setInterval(ago, 1000);
	setTimeout(tick, secs * 1000);
})();
