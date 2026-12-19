// Loads looping demo videos (converted from GIFs) only when they scroll into view,
// so hidden slideshow slides and collapsed sections cost nothing until shown.
(function () {
  var videos = document.querySelectorAll("video[data-src]");
  function load(v) {
    v.src = v.getAttribute("data-src");
    v.removeAttribute("data-src");
    v.load();
    var p = v.play();
    if (p && p.catch) p.catch(function () {});
  }
  if (!("IntersectionObserver" in window)) {
    videos.forEach(load);
    return;
  }
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (e.isIntersecting) {
        io.unobserve(e.target);
        load(e.target);
      }
    });
  }, { rootMargin: "200px" });
  videos.forEach(function (v) { io.observe(v); });
})();
