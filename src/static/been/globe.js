// world.json and geo.js are built by scripts/been-globe.js
(async () => {
  const { geoOrthographic, geoPath, feature, merge, mesh } = window.beenGeo;
  const figure = document.querySelector(".globe");
  const canvas = figure.querySelector(".globe__canvas");
  const label = figure.querySelector(".globe__label");
  const zoomInBtn = figure.querySelector('[data-zoom="in"]');
  const zoomOutBtn = figure.querySelector('[data-zoom="out"]');
  const buttons = [...document.querySelectorAll(".been__city")];
  const ctx = canvas.getContext("2d");
  const places = JSON.parse(document.getElementById("been-data").textContent);
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const darkMode = matchMedia("(prefers-color-scheme: dark)");

  const RAD = Math.PI / 180;
  const SPIN = 6; // degrees per second
  const RESUME = 2500; // ms of calm before spinning again
  const FLIGHT = 900; // ms to turn to a city
  const ZOOM_FLIGHT = 300; // ms to animate a zoom step
  const MIN_ZOOM = 1;
  const MAX_ZOOM = 4;
  const ZOOM_STEP = 1.5;
  const MARGIN = 10; // px around the globe for city rings

  const countryIds = new Set(places.countries.map((c) => c.id));

  let topo;
  try {
    const res = await fetch("/been/world.json");
    if (!res.ok) throw new Error(res.statusText);
    topo = await res.json();
  } catch {
    return;
  }
  const map = (() => {
    const { countries, divisions } = topo.objects;
    const collection = (features) => ({ type: "FeatureCollection", features });
    return {
      land: merge(topo, countries.geometries),
      visited: collection(feature(topo, countries).features.filter((f) => countryIds.has(f.id))),
      divisions: collection(feature(topo, divisions).features.filter((f) => f.properties.v)),
      countryBorders: mesh(topo, countries, (a, b) => a !== b),
      divisionBorders: mesh(topo, divisions, (a, b) => a !== b),
    };
  })();

  const flags = Object.fromEntries(places.countries.map((c) => [c.code, c.flag]));
  const cities = places.cities.map((c) => ({
    ...c,
    sinLat: Math.sin(c.lat * RAD),
    cosLat: Math.cos(c.lat * RAD),
    x: 0,
    y: 0,
    z: -1,
  }));

  const projection = geoOrthographic().precision(1);
  const path = geoPath(projection, ctx);

  const view = { lon: 40, lat: 32, zoom: 1 };
  let targetZoom = 1;
  let size = 0;
  let dpr = 1;
  let colors = {};
  let hovered = null;
  let selected = null;
  let drag = null;
  let flight = null;
  let calmSince = 0;
  let onScreen = true;
  let frame = 0;
  let last = 0;

  function readColors() {
    const style = getComputedStyle(canvas);
    colors = Object.fromEntries(
      ["sea", "rim", "land", "country", "region", "border", "city", "ring"].map((name) => [
        name,
        style.getPropertyValue(`--globe-${name}`).trim(),
      ]),
    );
  }

  function resize() {
    size = canvas.clientWidth;
    dpr = window.devicePixelRatio || 1;
    canvas.width = canvas.height = Math.round(size * dpr);
    request();
  }

  const radius = () => size / 2 - MARGIN;

  function fill(shape, color) {
    ctx.beginPath();
    path(shape);
    ctx.fillStyle = color;
    ctx.fill();
  }

  function stroke(shape, color, width, alpha = 1) {
    ctx.beginPath();
    path(shape);
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.globalAlpha = alpha;
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  function draw() {
    const R = radius();
    const c = size / 2;
    projection.rotate([-view.lon, -view.lat]).scale(R * view.zoom).translate([c, c]);

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, size, size);

    ctx.save();
    ctx.beginPath();
    ctx.arc(c, c, R, 0, 2 * Math.PI);
    ctx.fillStyle = colors.sea;
    ctx.fill();
    ctx.clip();

    fill(map.land, colors.land);
    fill(map.visited, colors.country);
    fill(map.divisions, colors.region);
    stroke(map.divisionBorders, colors.border, 0.3, 0.8);
    stroke(map.countryBorders, colors.border, 0.5);

    const sp0 = Math.sin(view.lat * RAD);
    const cp0 = Math.cos(view.lat * RAD);
    for (const city of cities) {
      // z > 0 is the visible hemisphere
      city.z = sp0 * city.sinLat + cp0 * city.cosLat * Math.cos((city.lon - view.lon) * RAD);
      [city.x, city.y] = projection([city.lon, city.lat]);
      city.visible = city.z > 0 && Math.hypot(city.x - c, city.y - c) <= R;
    }
    const focus = selected || hovered;
    // Home above other cities, focused city on top
    const order = cities
      .filter((city) => city.visible && city !== focus)
      .sort((a, b) => a.home - b.home);
    if (focus && focus.visible) order.push(focus);
    ctx.fillStyle = colors.city;
    ctx.strokeStyle = colors.ring;
    for (const city of order) {
      const big = city === focus || city.home;
      const scale = 0.6 + 0.4 * city.z;
      if (city.home) {
        ctx.beginPath();
        ctx.arc(city.x, city.y, 7.5 * scale, 0, 2 * Math.PI);
        ctx.lineWidth = 1.5;
        ctx.strokeStyle = colors.city;
        ctx.stroke();
        ctx.strokeStyle = colors.ring;
      }
      ctx.beginPath();
      ctx.arc(city.x, city.y, (big ? 4 : 2.75) * scale, 0, 2 * Math.PI);
      ctx.lineWidth = big ? 2 : 1.25;
      ctx.stroke();
      ctx.fill();
    }
    ctx.restore();

    ctx.beginPath();
    ctx.arc(c, c, R, 0, 2 * Math.PI);
    ctx.lineWidth = 1;
    ctx.strokeStyle = colors.rim;
    ctx.stroke();

    if (focus && focus.visible && focus.z > 0.05) {
      label.textContent = `${flags[focus.country]} ${focus.name}${focus.home ? " · Home" : ""}`;
      label.hidden = false;
      const half = label.offsetWidth / 2;
      const x = Math.max(half, Math.min(size - half, focus.x));
      label.style.left = `${canvas.offsetLeft + x}px`;
      label.style.top = `${canvas.offsetTop + focus.y}px`;
    } else {
      label.hidden = true;
    }
  }

  const spinning = () => !reduceMotion.matches && !selected && !drag;
  const animating = () => onScreen && (flight || spinning());

  function tick(now) {
    frame = 0;
    const dt = Math.min(now - last, 100) / 1000;
    last = now;
    if (flight) {
      const t = Math.min((now - flight.start) / flight.duration, 1);
      const e = t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;
      for (const k in flight.to) view[k] = flight.from[k] + flight.to[k] * e;
      if (t === 1) flight = null;
    } else if (spinning()) {
      const ease = Math.min(Math.max((now - calmSince - RESUME) / 1000, 0), 1);
      view.lon = ((view.lon - (SPIN / view.zoom) * ease * dt + 540) % 360) - 180;
    }
    draw();
    if (animating()) request();
  }

  function request() {
    if (frame) return;
    frame = requestAnimationFrame((now) => {
      if (!last || now - last > 100) last = now;
      tick(now);
    });
  }

  function select(city) {
    selected = city;
    calmSince = performance.now();
    for (const b of buttons) b.setAttribute("aria-pressed", String(b.dataset.city === city?.name));
    if (city) {
      const lat = Math.max(-60, Math.min(60, city.lat));
      if (reduceMotion.matches) {
        flight = null;
        Object.assign(view, { lon: city.lon, lat, zoom: targetZoom });
      } else {
        const dLon = ((city.lon - view.lon + 540) % 360) - 180;
        flight = {
          start: performance.now(),
          duration: FLIGHT,
          from: { ...view },
          to: { lon: dLon, lat: lat - view.lat, zoom: targetZoom - view.zoom },
        };
      }
    }
    request();
  }

  function updateZoomButtons() {
    zoomInBtn.setAttribute("aria-disabled", String(targetZoom >= MAX_ZOOM));
    zoomOutBtn.setAttribute("aria-disabled", String(targetZoom <= MIN_ZOOM));
  }

  function zoomBy(factor) {
    const next = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, targetZoom * factor));
    if (next === targetZoom) return;
    targetZoom = next;
    calmSince = performance.now();
    updateZoomButtons();
    if (reduceMotion.matches) {
      flight = null;
      view.zoom = targetZoom;
    } else {
      flight = {
        start: performance.now(),
        duration: ZOOM_FLIGHT,
        from: { ...view },
        to: { zoom: targetZoom - view.zoom },
      };
    }
    request();
  }

  function cityAt(event, reach) {
    const rect = canvas.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    let best = null;
    let bestDist = reach;
    for (const city of cities) {
      const d = Math.hypot(city.x - x, city.y - y);
      if (city.visible && d < bestDist) [best, bestDist] = [city, d];
    }
    return best;
  }

  canvas.addEventListener("pointerdown", (event) => {
    if (event.button !== 0) return;
    canvas.setPointerCapture(event.pointerId);
    drag = { x: event.clientX, y: event.clientY, lon: view.lon, lat: view.lat, moved: false };
    if (flight) {
      flight = null;
      targetZoom = view.zoom;
      updateZoomButtons();
    }
    canvas.classList.add("is-dragging");
  });

  canvas.addEventListener("pointermove", (event) => {
    if (!drag) {
      const city = cityAt(event, 10);
      if (city !== hovered) {
        hovered = city;
        canvas.classList.toggle("is-pointing", !!city);
        request();
      }
      return;
    }
    const dx = event.clientX - drag.x;
    const dy = event.clientY - drag.y;
    if (!drag.moved && Math.hypot(dx, dy) < 4) return;
    drag.moved = true;
    const R = radius() * view.zoom;
    view.lon = ((drag.lon - dx / R / RAD + 540) % 360) - 180;
    view.lat = Math.max(-80, Math.min(80, drag.lat + dy / R / RAD));
    request();
  });

  const release = (event) => {
    if (!drag) return;
    const tapped = !drag.moved && event.type === "pointerup";
    drag = null;
    calmSince = performance.now();
    canvas.classList.remove("is-dragging");
    if (tapped) select(cityAt(event, event.pointerType === "mouse" ? 10 : 20));
    else request();
  };
  canvas.addEventListener("pointerup", release);
  canvas.addEventListener("pointercancel", release);
  canvas.addEventListener("pointerleave", () => {
    if (hovered && !drag) {
      hovered = null;
      canvas.classList.remove("is-pointing");
      request();
    }
  });

  for (const button of buttons) {
    button.setAttribute("aria-pressed", "false");
    button.addEventListener("click", () => {
      const city = cities.find((c) => c.name === button.dataset.city);
      select(selected === city ? null : city);
      figure.scrollIntoView({ block: "nearest", behavior: reduceMotion.matches ? "auto" : "smooth" });
    });
  }

  zoomInBtn.addEventListener("click", () => {
    if (zoomInBtn.getAttribute("aria-disabled") === "true") return;
    zoomBy(ZOOM_STEP);
  });
  zoomOutBtn.addEventListener("click", () => {
    if (zoomOutBtn.getAttribute("aria-disabled") === "true") return;
    zoomBy(1 / ZOOM_STEP);
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && selected) select(null);
  });

  new ResizeObserver(resize).observe(canvas);
  new IntersectionObserver(([entry]) => {
    onScreen = entry.isIntersecting;
    if (onScreen) request();
  }).observe(canvas);
  darkMode.addEventListener("change", () => {
    readColors();
    request();
  });
  reduceMotion.addEventListener("change", request);

  readColors();
  updateZoomButtons();
  resize();
})();
