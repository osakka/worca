// The portal's one chart script (templates/parts/chart.html). The chart is drawn by the page itself; this adds the hover readout (a crosshair that snaps to the
// nearest point, and one readout with every series at that time) and, on Insights, updates the chart in place when a choice changes (the form works without it).
// Public file: nothing private is in it. No library; every text goes in through textContent.
(function () {
	"use strict";
	function fmt(u, n) {
		var s = n < 0 ? "-" : "", a = Math.abs(n);
		if (u === "usd") return a >= 100000 ? s + "$" + (a / 100000).toFixed(1) + " k" : s + "$" + (a / 100).toFixed(2);
		if (u === "h") return s + (a >= 1000 ? Math.round(a / 10) : (a / 10).toFixed(1)) + " h";
		if (u === "pct") return s + a + " %";
		if (a >= 1e9) return s + (a / 1e9).toFixed(1) + " B";
		if (a >= 1e6) return s + (a / 1e6).toFixed(1) + " M";
		if (a >= 1e3) return s + (a / 1e3).toFixed(1) + " k";
		return s + a;
	}
	function when(t, step) {
		var d = new Date(t * 1000), p = function (x) { return (x < 10 ? "0" : "") + x; };
		var day = d.getUTCFullYear() + "-" + p(d.getUTCMonth() + 1) + "-" + p(d.getUTCDate());
		return step >= 86400 ? day : day + " " + p(d.getUTCHours()) + ":" + p(d.getUTCMinutes()) + " UTC";
	}
	function wire(fig) {
		var data, svg = fig.querySelector("svg.iplot"), tip = fig.querySelector(".itip"), cross, body = fig.querySelector(".ibody");
		if (!svg || !tip || fig.getAttribute("data-wired")) return;
		try { data = JSON.parse(fig.getAttribute("data-chart") || "{}"); } catch (e) { return; }
		if (!data.t || data.t.length < 2) return;
		fig.setAttribute("data-wired", "1");
		cross = svg.querySelector(".cross");
		function at(ev) {
			var r = svg.getBoundingClientRect(), vb = svg.viewBox.baseVal, x = (ev.clientX - r.left) * vb.width / r.width;
			var n = data.t.length, i = Math.round((x - data.x0) * (n - 1) / (data.x1 - data.x0));
			return Math.max(0, Math.min(n - 1, i));
		}
		function show(i) {
			var n = data.t.length, x = data.x0 + i * (data.x1 - data.x0) / (n - 1), rows = [], k, p, sw, nm, v, b;
			cross.setAttribute("x1", x); cross.setAttribute("x2", x);
			svg.classList.add("hover");
			while (tip.firstChild) tip.removeChild(tip.firstChild);
			b = document.createElement("b"); b.textContent = when(data.t[i], data.step); tip.appendChild(b);
			for (k = 0; k < data.s.length; k++) rows.push(data.s[k]);
			rows.sort(function (a, c) { return (c.v[i] || 0) - (a.v[i] || 0); });
			for (k = 0; k < rows.length; k++) {
				p = document.createElement("p");
				sw = document.createElement("span"); sw.className = "sw " + rows[k].cls;
				nm = document.createElement("span"); nm.textContent = rows[k].name;
				v = document.createElement("span"); v.className = "v"; v.textContent = fmt(data.unit, rows[k].v[i] || 0);
				p.appendChild(sw); p.appendChild(nm); p.appendChild(v); tip.appendChild(p);
			}
			tip.hidden = false;
			var r = svg.getBoundingClientRect(), br = body.getBoundingClientRect(), px = r.left - br.left + x * r.width / svg.viewBox.baseVal.width;
			tip.style.left = Math.max(0, Math.min(px + 12, r.width - tip.offsetWidth)) + "px";
		}
		function hide() { svg.classList.remove("hover"); tip.hidden = true; }
		svg.addEventListener("pointermove", function (ev) { show(at(ev)); });
		svg.addEventListener("pointerleave", hide);
		svg.setAttribute("tabindex", "0");
		var cur = data.t.length - 1;
		svg.addEventListener("keydown", function (ev) {
			if (ev.key === "ArrowLeft") cur = Math.max(0, cur - 1); else if (ev.key === "ArrowRight") cur = Math.min(data.t.length - 1, cur + 1); else if (ev.key === "Escape") { hide(); return; } else return;
			ev.preventDefault(); show(cur);
		});
		svg.addEventListener("blur", hide);
	}
	function wireAll(root) { var f = (root || document).querySelectorAll("figure.ichart"), i; for (i = 0; i < f.length; i++) wire(f[i]); }
	// Insights: a changed choice asks for the same page with the new query and puts its chart in place; the address follows, so the view can be linked
	function insights() {
		var form = document.querySelector("form[data-insights]"), view = document.getElementById("ins-view");
		if (!form || !view || !window.fetch || !window.DOMParser) return;
		function go(push) {
			var q = new URLSearchParams(new FormData(form)), k, url;
			for (k of Array.from(q.keys())) if (q.get(k) === "") q.delete(k);
			url = "/insights?" + q.toString();
			view.setAttribute("aria-busy", "true");
			fetch(url, { credentials: "same-origin", headers: { Accept: "text/html" } }).then(function (r) {
				if (!r.ok || r.redirected) throw new Error("not answered");
				return r.text();
			}).then(function (html) {
				var doc = new DOMParser().parseFromString(html, "text/html"), nv = doc.getElementById("ins-view");
				if (!nv) throw new Error("no view");
				view.innerHTML = nv.innerHTML;
				wireAll(view);
				if (push) history.pushState(null, "", url);
			}).catch(function () { form.submit(); }).then(function () { view.removeAttribute("aria-busy"); });
		}
		form.addEventListener("change", function () { go(true); });
		form.addEventListener("submit", function (ev) { ev.preventDefault(); go(true); });
		window.addEventListener("popstate", function () { location.reload(); });
	}
	function start() { wireAll(document); insights(); }
	if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
	// refresh.js redraws live regions: wire the charts it puts in
	new MutationObserver(function () { wireAll(document); }).observe(document.documentElement, { childList: true, subtree: true });
})();
