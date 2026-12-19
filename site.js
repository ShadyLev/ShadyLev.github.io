// Site-wide polish: navigation helpers, scroll reveal, smooth collapsibles,
// slideshow keyboard/swipe support, back-to-top button and reading progress.
(function () {
  "use strict";

  var root = document.documentElement;
  root.classList.add("js");
  var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function ready(fn) {
    if (document.readyState !== "loading") fn();
    else document.addEventListener("DOMContentLoaded", fn);
  }

  function currentPage() {
    var file = location.pathname.split("/").pop();
    return file === "" ? "index.html" : file;
  }

  // ---------- Navigation ----------
  function setupNav() {
    var nav = document.querySelector(".topnav");
    if (!nav) return;
    var page = currentPage();

    // Highlight the page you are on
    nav.querySelectorAll(":scope > a").forEach(function (a) {
      a.classList.toggle("active", a.getAttribute("href") === page);
    });

    var dropdown = nav.querySelector(".dropdown");
    if (!dropdown) return;
    var btn = dropdown.querySelector(".dropbtn");
    var menu = dropdown.querySelector(".dropdown-content");

    menu.querySelectorAll("a").forEach(function (a) {
      if (a.getAttribute("href") === page) {
        a.classList.add("current");
        a.setAttribute("aria-current", "page");
        btn.classList.add("current");
      }
    });

    // Click / tap / keyboard to open, Escape or click elsewhere to close
    btn.setAttribute("aria-haspopup", "true");
    btn.setAttribute("aria-expanded", "false");
    function setOpen(open) {
      dropdown.classList.toggle("open", open);
      btn.setAttribute("aria-expanded", open ? "true" : "false");
    }
    btn.addEventListener("click", function (e) {
      e.preventDefault();
      setOpen(!dropdown.classList.contains("open"));
    });
    document.addEventListener("click", function (e) {
      if (!dropdown.contains(e.target)) setOpen(false);
    });
    dropdown.addEventListener("focusout", function (e) {
      if (!dropdown.contains(e.relatedTarget)) setOpen(false);
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && dropdown.classList.contains("open")) {
        setOpen(false);
        btn.focus();
      }
    });
    // Hovering away on a mouse closes a menu that was opened by click
    var canHover = window.matchMedia && window.matchMedia("(hover: hover)").matches;
    dropdown.addEventListener("mouseleave", function () {
      if (canHover) setOpen(false);
    });

    // Previous / next project links at the bottom of project pages
    var projects = Array.prototype.map.call(menu.querySelectorAll("a"), function (a) {
      return { href: a.getAttribute("href"), name: a.textContent.trim() };
    });
    var idx = projects.findIndex(function (p) { return p.href === page; });
    var wrapper = document.getElementById("wrapper");
    if (idx !== -1 && wrapper) {
      var pager = document.createElement("nav");
      pager.className = "project-pager";
      pager.setAttribute("aria-label", "More projects");
      var prev = projects[idx - 1];
      var next = projects[idx + 1];
      if (prev) pager.appendChild(pagerLink(prev, "prev-project", "\u2190 Previous project"));
      if (next) pager.appendChild(pagerLink(next, "next-project", "Next project \u2192"));
      wrapper.appendChild(pager);
    }
  }

  function pagerLink(project, cls, label) {
    var a = document.createElement("a");
    a.href = project.href;
    a.className = cls;
    var small = document.createElement("small");
    small.textContent = label;
    a.appendChild(small);
    a.appendChild(document.createTextNode(project.name));
    return a;
  }

  // Shadow under the nav bar once it sticks to the top
  function setupScrollEffects() {
    var nav = document.querySelector(".topnav");
    var toTop = document.createElement("button");
    toTop.type = "button";
    toTop.className = "to-top";
    toTop.setAttribute("aria-label", "Back to top");
    toTop.innerHTML = '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M6 15l6-6 6 6" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    toTop.addEventListener("click", function () {
      window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" });
    });
    document.body.appendChild(toTop);

    var bar = document.createElement("div");
    bar.className = "read-progress";
    bar.setAttribute("aria-hidden", "true");
    document.body.appendChild(bar);

    var ticking = false;
    function update() {
      ticking = false;
      var y = window.scrollY || window.pageYOffset;
      if (nav) nav.classList.toggle("scrolled", nav.getBoundingClientRect().top <= 0 && y > 0);
      toTop.classList.toggle("show", y > 500);
      var max = root.scrollHeight - window.innerHeight;
      // Only show reading progress on pages long enough to need it
      var ratio = max > window.innerHeight ? Math.min(1, y / max) : 0;
      bar.style.transform = "scaleX(" + ratio + ")";
    }
    window.addEventListener("scroll", function () {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(update);
      }
    }, { passive: true });
    window.addEventListener("resize", update);
    update();
  }

  // ---------- Scroll reveal ----------
  function setupReveal() {
    if (reduceMotion || !("IntersectionObserver" in window)) return;
    var nav = document.querySelector(".topnav");
    var selector = [
      "h1", "h2", "hr.rounded", ".img-with-text", ".grid-container > *",
      ".container", "img.border", "video", "iframe", ".contact",
      ".textbox > p", ".project-pager"
    ].join(",");
    var candidates = Array.prototype.filter.call(document.querySelectorAll(selector), function (el) {
      if (el.closest(".header, .topnav, .collapsible-content, .mySlides")) return false;
      // Only content below the navigation bar
      if (nav && !(nav.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING)) return false;
      return true;
    });
    // Skip elements whose ancestor is already animated, to avoid double motion
    var set = new Set(candidates);
    var targets = candidates.filter(function (el) {
      for (var p = el.parentElement; p; p = p.parentElement) if (set.has(p)) return false;
      return true;
    });

    var batch = 0;
    var batchTimer = null;
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        var el = entry.target;
        io.unobserve(el);
        // Small stagger for things that appear together
        el.style.setProperty("--reveal-delay", Math.min(batch, 6) * 0.07 + "s");
        batch++;
        el.classList.add("is-visible");
        el.addEventListener("transitionend", function done(e) {
          if (e.target !== el || e.propertyName !== "opacity") return;
          el.removeEventListener("transitionend", done);
          // Drop the classes so hover transforms and stacking work normally
          el.classList.remove("reveal", "is-visible");
          el.style.removeProperty("--reveal-delay");
        });
      });
      clearTimeout(batchTimer);
      batchTimer = setTimeout(function () { batch = 0; }, 120);
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.05 });

    targets.forEach(function (el) {
      el.classList.add("reveal");
      io.observe(el);
    });
  }

  // ---------- Collapsible sections with smooth height ----------
  function setupCollapsibles() {
    document.querySelectorAll(".collapsible").forEach(function (btn) {
      var content = btn.nextElementSibling;
      if (!content || !content.classList.contains("collapsible-content")) return;
      var label = btn.textContent;
      var canRelabel = /^\s*Expand/.test(label);
      btn.setAttribute("aria-expanded", "false");

      btn.addEventListener("click", function () {
        var opening = !btn.classList.contains("active");
        btn.classList.toggle("active", opening);
        btn.setAttribute("aria-expanded", opening ? "true" : "false");
        if (canRelabel) btn.textContent = opening ? label.replace("Expand", "Collapse") : label;

        if (reduceMotion) {
          content.style.display = opening ? "block" : "none";
          return;
        }
        if (opening) {
          content.classList.remove("closing");
          content.style.display = "block";
          var target = content.scrollHeight;
          content.style.height = "0px";
          content.offsetHeight; // force layout so the transition starts from 0
          content.style.height = target + "px";
        } else {
          content.style.height = content.scrollHeight + "px";
          content.offsetHeight;
          content.classList.add("closing");
          content.style.height = "0px";
        }
      });

      content.addEventListener("transitionend", function (e) {
        if (e.target !== content || e.propertyName !== "height") return;
        if (btn.classList.contains("active")) {
          content.style.height = ""; // back to natural height so media can grow
        } else {
          content.style.display = "none";
          content.style.height = "";
          content.classList.remove("closing");
        }
      });
    });
  }

  // ---------- Slideshow: arrow keys and swipe ----------
  function setupSlideshow() {
    var show = document.querySelector(".container");
    if (!show || !show.querySelector(".mySlides") || typeof window.plusSlides !== "function") return;

    document.addEventListener("keydown", function (e) {
      if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
      var tag = (document.activeElement && document.activeElement.tagName) || "";
      if (/INPUT|TEXTAREA|SELECT/.test(tag)) return;
      var r = show.getBoundingClientRect();
      if (r.bottom < 0 || r.top > window.innerHeight) return; // only when on screen
      window.plusSlides(e.key === "ArrowLeft" ? -1 : 1);
    });

    var startX = null, startY = null;
    show.addEventListener("touchstart", function (e) {
      startX = e.touches[0].clientX;
      startY = e.touches[0].clientY;
    }, { passive: true });
    show.addEventListener("touchend", function (e) {
      if (startX === null) return;
      var dx = e.changedTouches[0].clientX - startX;
      var dy = e.changedTouches[0].clientY - startY;
      startX = null;
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) window.plusSlides(dx > 0 ? -1 : 1);
    }, { passive: true });

    show.querySelectorAll(".prev, .next").forEach(function (a) {
      a.setAttribute("role", "button");
      a.setAttribute("tabindex", "0");
      a.setAttribute("aria-label", a.classList.contains("prev") ? "Previous image" : "Next image");
      a.addEventListener("keydown", function (e) {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          a.click();
        }
      });
    });
  }

  ready(function () {
    setupNav();
    setupCollapsibles();
    setupSlideshow();
    setupScrollEffects();
    setupReveal();
  });
})();
