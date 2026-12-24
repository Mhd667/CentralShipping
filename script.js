const toggle = document.querySelector('.menu-toggle');
const nav = document.querySelector('.nav');
toggle.addEventListener('click', () => {
  const open = nav.classList.toggle('open');
  toggle.setAttribute('aria-expanded', String(open));
});
nav.querySelectorAll('a').forEach(link => link.addEventListener('click', () => {
  nav.classList.remove('open');
  toggle.setAttribute('aria-expanded', 'false');
}));
document.querySelector('#year').textContent = new Date().getFullYear();

const counters = document.querySelectorAll('[data-count]');
const numberFormat = new Intl.NumberFormat('fr-FR');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
function showCounter(element, animate = true) {
  const target = Number(element.dataset.count);
  if (!animate) {
    element.textContent = numberFormat.format(target);
    return;
  }
  const start = performance.now();
  const duration = 1300;
  function tick(now) {
    const progress = Math.min((now - start) / duration, 1);
    const eased = 1 - Math.pow(1 - progress, 4);
    element.textContent = numberFormat.format(Math.round(target * eased));
    if (progress < 1) requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
}

if ('IntersectionObserver' in window && !reducedMotion) {
  const counterObserver = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      showCounter(entry.target);
      counterObserver.unobserve(entry.target);
    });
  }, { threshold: 0.6 });
  counters.forEach(counter => counterObserver.observe(counter));
} else {
  counters.forEach(counter => showCounter(counter, false));
}


const revealTargets = document.querySelectorAll(
  '.intro-label, .intro-copy, .intro-index, .section-heading, .service-card, .journey-heading, .journey-step, .capacity-feature, .capacity-stats, .about-image, .about-content, .partners-head, .contact-grid > div'
);
if ('IntersectionObserver' in window && !reducedMotion) {
  revealTargets.forEach((element, index) => {
    element.classList.add('reveal');
    if (element.classList.contains('service-card')) {
      element.style.setProperty('--reveal-delay', `${(index % 4) * 90}ms`);
    } else if (element.classList.contains('journey-step')) {
      element.style.setProperty('--reveal-delay', `${(index % 5) * 75}ms`);
    }
  });
  const revealObserver = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('is-visible');
      revealObserver.unobserve(entry.target);
    });
  }, { threshold: 0.14, rootMargin: '0px 0px -35px 0px' });
  revealTargets.forEach(element => revealObserver.observe(element));
} else {
  revealTargets.forEach(element => element.classList.add('is-visible'));
}

window.addEventListener('load', () => document.querySelector('.hero')?.classList.add('is-loaded'));

const mapElement = document.querySelector('#service-map');
if (mapElement && window.maplibregl && window.centralShippingRegions) {
  const cities = [
    ['Dakar', -17.4441, 14.6937, 'port'],
    ['Saint-Louis', -16.4897, 16.0179], ['Louga', -15.6143, 15.6145], ['Matam', -13.2554, 15.6559],
    ['Thiès', -16.9359, 14.7910], ['Diourbel', -16.2310, 14.6550], ['Fatick', -16.4111, 14.3390],
    ['Kaolack', -16.0726, 14.1519], ['Kaffrine', -15.5500, 14.1059], ['Tambacounda', -13.6673, 13.7707],
    ['Kédougou', -12.1817, 12.5556], ['Kolda', -14.9500, 12.8833], ['Sédhiou', -15.5569, 12.7081],
    ['Ziguinchor', -16.2733, 12.5681], ['Banjul', -16.5790, 13.4549, 'border'], ['Bamako', -8.0029, 12.6392, 'border']
  ];
  const dakar = [-17.4441, 14.6937];
  const destinations = cities.slice(1);
  const points = {
    type: 'FeatureCollection',
    features: cities.map(([name, lon, lat, kind = 'city']) => ({
      type: 'Feature', properties: { name, kind }, geometry: { type: 'Point', coordinates: [lon, lat] }
    }))
  };
  const routes = {
    type: 'FeatureCollection',
    features: destinations.map(([name, lon, lat]) => ({
      type: 'Feature', properties: { name }, geometry: { type: 'LineString', coordinates: [dakar, [lon, lat]] }
    }))
  };

  try {
    const serviceMap = new maplibregl.Map({
      container: mapElement,
      style: 'https://tiles.openfreemap.org/styles/positron',
      center: [-14.1, 14.25],
      zoom: 6.1,
      minZoom: 3.7,
      maxZoom: 11,
      attributionControl: true,
      cooperativeGestures: true
    });
    serviceMap.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'top-right');

    serviceMap.on('load', () => {
      serviceMap.addSource('senegal-regions', { type: 'geojson', data: window.centralShippingRegions });
      const basemapLabels = serviceMap.getStyle().layers.find(layer => layer.type === 'symbol')?.id;
      serviceMap.addLayer({
        id: 'regions-fill', type: 'fill', source: 'senegal-regions',
        paint: { 'fill-color': '#00a6d6', 'fill-opacity': 0.16 }
      }, basemapLabels);
      serviceMap.addLayer({
        id: 'regions-outline', type: 'line', source: 'senegal-regions',
        paint: { 'line-color': '#087ca8', 'line-width': 1.25, 'line-opacity': 0.82 }
      }, basemapLabels);
      serviceMap.addSource('delivery-routes', { type: 'geojson', data: routes });
      serviceMap.addLayer({
        id: 'delivery-routes-line', type: 'line', source: 'delivery-routes',
        paint: { 'line-color': '#063b70', 'line-width': 1.7, 'line-opacity': 0.76, 'line-dasharray': [2, 2] }
      });
      serviceMap.addSource('service-cities', { type: 'geojson', data: points });
      serviceMap.addLayer({
        id: 'service-city-points', type: 'circle', source: 'service-cities',
        paint: {
          'circle-radius': ['match', ['get', 'kind'], 'port', 8, 'border', 6, 4.5],
          'circle-color': ['match', ['get', 'kind'], 'port', '#071d3b', 'border', '#063b70', '#00a6d6'],
          'circle-stroke-color': '#ffffff', 'circle-stroke-width': 2.5
        }
      });
      serviceMap.addLayer({
        id: 'service-city-labels', type: 'symbol', source: 'service-cities',
        layout: {
          'text-field': ['get', 'name'], 'text-font': ['Open Sans Semibold'], 'text-size': 11,
          'text-offset': [0.8, 0], 'text-anchor': 'left', 'text-allow-overlap': false,
          'text-optional': true
        },
        paint: { 'text-color': '#071d3b', 'text-halo-color': '#ffffff', 'text-halo-width': 1.8 }
      });

      serviceMap.on('click', 'service-city-points', event => {
        const item = event.features?.[0];
        if (!item) return;
        new maplibregl.Popup({ closeButton: false, offset: 12 })
          .setLngLat(item.geometry.coordinates)
          .setText(item.properties.kind === 'port' ? 'Port de Dakar · point de départ' : `${item.properties.name} · zone desservie`)
          .addTo(serviceMap);
      });
      serviceMap.on('mouseenter', 'service-city-points', () => { serviceMap.getCanvas().style.cursor = 'pointer'; });
      serviceMap.on('mouseleave', 'service-city-points', () => { serviceMap.getCanvas().style.cursor = ''; });
      mapElement.querySelector('.map-fallback')?.remove();
      serviceMap.resize();
    });
    serviceMap.on('error', event => {
      if (!serviceMap.isStyleLoaded()) return;
      console.warn('La carte n’a pas pu charger une ressource.', event.error || event);
    });
  } catch (error) {
    console.warn('La carte interactive est indisponible.', error);
  }
}
