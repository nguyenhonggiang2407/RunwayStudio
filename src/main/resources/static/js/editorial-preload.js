// Discover the editorial before the homepage waits for session/catalog data.
// Other routes keep their network budget for the action the visitor is taking.
(function () {
  const path = location.pathname.replace(/\/$/, "") || "/";
  if (path !== "/" && path !== "/index.html") return;
  const image = document.createElement("link");
  image.rel = "preload";
  image.as = "image";
  image.type = "image/avif";
  image.href = "/media/licensed/city-editorial-1200.avif";
  image.imageSrcset = "/media/licensed/city-editorial-600.avif 600w, /media/licensed/city-editorial-800.avif 800w, /media/licensed/city-editorial-1200.avif 1200w";
  image.imageSizes = "(max-width: 760px) 100vw, 50vw";
  image.fetchPriority = "high";
  image.dataset.editorialPreload = "";
  document.head.appendChild(image);
})();
