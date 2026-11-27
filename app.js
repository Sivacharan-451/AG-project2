/**
 * BHARAT / INDIA INTERACTIVE MAP EXPLORER
 * Core Application Logic & Geospatial Controller
 */

(function () {
  'use strict';

  // =========================================================================
  // STATE MANAGEMENT
  // =========================================================================
  const appState = {
    currentTheme: 'dark',
    activeStyle: 'dark',
    activeZone: 'all',
    selectedState: null,
    selectedLayer: null,
    showCities: true,
    showMonuments: true,
    showFill: true,
    stateLayersMap: new Map(), // stateName -> Leaflet Layer
    cityMarkersGroup: null,
    monumentMarkersGroup: null,
    geoJsonLayerGroup: null
  };

  // Safe fallback if metadata is loading or missing
  const meta = window.INDIA_METADATA || { states: {}, cities: [], monuments: [], zones: {} };

  // Center Coordinates for India
  const INDIA_CENTER = [22.9734, 78.6569];
  const DEFAULT_ZOOM = 5;

  // =========================================================================
  // LEAFLET MAP INITIALIZATION
  // =========================================================================
  const map = L.map('map', {
    center: INDIA_CENTER,
    zoom: DEFAULT_ZOOM,
    minZoom: 4,
    maxZoom: 14,
    zoomControl: false,
    attributionControl: true
  });

  // Basemap Tile Providers
  const tileProviders = {
    dark: L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
      attribution: '&copy; <a href="https://carto.com/">CARTO</a> | &copy; OpenStreetMap',
      subdomains: 'abcd',
      maxZoom: 19
    }),
    voyager: L.tileLayer('https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png', {
      attribution: '&copy; <a href="https://carto.com/">CARTO</a> | &copy; OpenStreetMap',
      subdomains: 'abcd',
      maxZoom: 19
    }),
    light: L.tileLayer('https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png', {
      attribution: '&copy; <a href="https://carto.com/">CARTO</a> | &copy; OpenStreetMap',
      subdomains: 'abcd',
      maxZoom: 19
    }),
    satellite: L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
      attribution: '&copy; Esri, Maxar, Earthstar Geographics, GIS Community',
      maxZoom: 18
    })
  };

  // Add default dark basemap
  tileProviders.dark.addTo(map);

  // Initialize Layer Groups
  appState.cityMarkersGroup = L.layerGroup().addTo(map);
  appState.monumentMarkersGroup = L.layerGroup().addTo(map);

  // =========================================================================
  // HELPER FUNCTIONS
  // =========================================================================
  function normalizeStateName(name) {
    if (!name) return '';
    const clean = name.trim();
    if (clean.includes('Andaman')) return 'Andaman & Nicobar';
    if (clean.includes('Jammu')) return 'Jammu & Kashmir';
    if (clean.includes('Dadra') || clean.includes('Daman')) return 'Dadra and Nagar Haveli and Daman and Diu';
    if (clean.includes('Delhi')) return 'Delhi';
    if (clean.includes('Puducherry') || clean.includes('Pondicherry')) return 'Puducherry';
    if (clean.includes('Orissa')) return 'Odisha';
    return clean;
  }

  function getStateMeta(stateName) {
    const norm = normalizeStateName(stateName);
    if (meta.states[norm]) return meta.states[norm];
    for (const [key, val] of Object.entries(meta.states)) {
      if (key.toLowerCase() === norm.toLowerCase()) return val;
    }
    return {
      capital: 'State Capital',
      type: 'State',
      zone: 'Central',
      population: 'N/A',
      area: 'N/A',
      literacy: 'N/A',
      language: 'Hindi, English',
      tagline: 'Incredible India',
      famous: ['State Heritage Sites', 'Scenic Landscapes'],
      cuisine: 'Traditional Regional Delicacies',
      geography: 'Spans diverse geographical landscapes of the subcontinent.'
    };
  }

  function getZoneStyle(zoneName) {
    const zones = meta.zones || {};
    return zones[zoneName] || {
      primary: '#38BDF8',
      bg: 'rgba(56, 189, 248, 0.2)',
      border: '#0284C7'
    };
  }

  // =========================================================================
  // GEOJSON STATE BOUNDARIES RENDERING
  // =========================================================================
  function getFeatureStyle(feature) {
    const stateName = normalizeStateName(feature.properties.ST_NM || feature.properties.state);
    const stateData = getStateMeta(stateName);
    const zoneInfo = getZoneStyle(stateData.zone);
    const isSelected = appState.selectedState === stateName;

    const isZoneMatch = appState.activeZone === 'all' || 
      (appState.activeZone === 'UT' ? stateData.type === 'Union Territory' : stateData.zone === appState.activeZone);

    return {
      fillColor: zoneInfo.primary,
      weight: isSelected ? 3 : 1.5,
      opacity: isZoneMatch ? 0.9 : 0.2,
      color: isSelected ? '#FFFFFF' : zoneInfo.border,
      fillOpacity: !appState.showFill ? 0.02 : (isSelected ? 0.75 : (isZoneMatch ? 0.35 : 0.05)),
      dashArray: isSelected ? '4, 4' : null,
      lineCap: 'round',
      lineJoin: 'round'
    };
  }

  function highlightFeature(e) {
    const layer = e.target;
    const stateName = normalizeStateName(layer.feature.properties.ST_NM || layer.feature.properties.state);
    const stateData = getStateMeta(stateName);
    const zoneInfo = getZoneStyle(stateData.zone);

    if (appState.selectedState !== stateName) {
      layer.setStyle({
        weight: 2.8,
        color: '#FFFFFF',
        fillOpacity: appState.showFill ? 0.65 : 0.15
      });
      if (!L.Browser.ie && !L.Browser.opera && !L.Browser.edge) {
        layer.bringToFront();
      }
    }

    // Update Bottom HUD Hover Indicator
    const indicator = document.getElementById('hover-state-indicator');
    if (indicator) {
      indicator.innerHTML = `<span class="hover-state-name" style="color: ${zoneInfo.primary}">${stateName}</span> &bull; ${stateData.capital} (${stateData.zone} Zone)`;
    }

    // Show Custom Tooltip
    showTooltip(e.originalEvent, stateName, stateData);
  }

  function resetHighlight(e) {
    const layer = e.target;
    const stateName = normalizeStateName(layer.feature.properties.ST_NM || layer.feature.properties.state);
    if (appState.selectedState !== stateName) {
      appState.geoJsonLayerGroup.resetStyle(layer);
    }

    // Reset Bottom HUD Hover Indicator
    const indicator = document.getElementById('hover-state-indicator');
    if (indicator) {
      if (appState.selectedState) {
        const selData = getStateMeta(appState.selectedState);
        indicator.innerHTML = `<span class="hover-state-name">${appState.selectedState}</span> (${selData.capital})`;
      } else {
        indicator.innerHTML = '<span class="indicator-hint">Hover or tap on any state to inspect</span>';
      }
    }

    hideTooltip();
  }

  function onStateClick(e) {
    const layer = e.target;
    const stateName = normalizeStateName(layer.feature.properties.ST_NM || layer.feature.properties.state);
    selectState(stateName, layer);
  }

  function initGeoJson(geojsonData) {
    if (appState.geoJsonLayerGroup) {
      map.removeLayer(appState.geoJsonLayerGroup);
    }

    appState.geoJsonLayerGroup = L.geoJSON(geojsonData, {
      style: getFeatureStyle,
      onEachFeature: function (feature, layer) {
        const stateName = normalizeStateName(feature.properties.ST_NM || feature.properties.state);
        appState.stateLayersMap.set(stateName, layer);

        layer.on({
          mouseover: highlightFeature,
          mouseout: resetHighlight,
          mousemove: moveTooltip,
          click: onStateClick
        });
      }
    }).addTo(map);
  }

  // Load GeoJSON safely
  if (window.INDIA_GEOJSON) {
    initGeoJson(window.INDIA_GEOJSON);
  } else {
    fetch('data/india_states.geojson')
      .then(res => res.json())
      .then(data => initGeoJson(data))
      .catch(err => {
        console.warn('Could not load local GeoJSON, falling back to CDN:', err);
        fetch('https://gist.githubusercontent.com/jbrobst/56c13bbbf9d97d187fea01ca62ea5112/raw/e388c4cae20aa53cb5090210a42ebb9b765c0a36/india_states.geojson')
          .then(res => res.json())
          .then(data => initGeoJson(data));
      });
  }

  // =========================================================================
  // STATE SELECTION & PROFILE DRAWER
  // =========================================================================
  function selectState(stateName, layer) {
    // Reset previous selection style
    if (appState.selectedLayer) {
      appState.geoJsonLayerGroup.resetStyle(appState.selectedLayer);
    }

    appState.selectedState = stateName;
    const targetLayer = layer || appState.stateLayersMap.get(stateName);
    appState.selectedLayer = targetLayer;

    if (targetLayer) {
      targetLayer.setStyle({
        weight: 3.5,
        color: '#FFFFFF',
        fillOpacity: 0.8,
        dashArray: '3, 3'
      });
      if (!L.Browser.ie && !L.Browser.opera && !L.Browser.edge) {
        targetLayer.bringToFront();
      }

      // Smooth camera pan and zoom to state bounds
      map.flyToBounds(targetLayer.getBounds(), {
        paddingTopLeft: [60, 60],
        paddingBottomRight: [380, 60], // Account for open right drawer
        duration: 1.2,
        easeLinearity: 0.25
      });
    }

    // Populate and open drawer
    populateStateDrawer(stateName);
    openDrawer();

    // Hide tooltip when drawer is open
    hideTooltip();
  }

  function populateStateDrawer(stateName) {
    const data = getStateMeta(stateName);
    const zoneInfo = getZoneStyle(data.zone);

    // Elements
    document.getElementById('drawer-state-name').textContent = stateName;
    document.getElementById('drawer-state-tagline').textContent = `"${data.tagline}"`;
    
    const zoneBadge = document.getElementById('drawer-zone-badge');
    zoneBadge.textContent = `${data.zone} Zone`;
    zoneBadge.style.color = zoneInfo.primary;
    zoneBadge.style.borderColor = zoneInfo.border;
    zoneBadge.style.background = zoneInfo.bg;

    document.getElementById('drawer-type-badge').textContent = data.type;
    document.getElementById('drawer-capital').textContent = data.capital;
    document.getElementById('drawer-population').textContent = data.population;
    document.getElementById('drawer-area').textContent = data.area;
    document.getElementById('drawer-language').textContent = data.language;

    // Literacy Rate
    document.getElementById('drawer-literacy-value').textContent = data.literacy;
    const literacyFill = document.getElementById('drawer-literacy-fill');
    const literacyNum = parseFloat(data.literacy) || 75;
    literacyFill.style.width = `${literacyNum}%`;

    // Geography
    document.getElementById('drawer-geography').textContent = data.geography;

    // Landmarks Tags Cloud
    const landmarksContainer = document.getElementById('drawer-landmarks');
    landmarksContainer.innerHTML = '';
    (data.famous || []).forEach(landmark => {
      const tag = document.createElement('span');
      tag.className = 'tag-item';
      tag.innerHTML = `<span>📍</span> ${landmark}`;
      tag.title = `Search or view ${landmark}`;
      tag.addEventListener('click', () => {
        // Quick search landmark or show toast
        const searchInput = document.getElementById('state-search-input');
        searchInput.value = landmark;
        searchInput.dispatchEvent(new Event('input'));
      });
      landmarksContainer.appendChild(tag);
    });

    // Cuisine
    document.getElementById('drawer-cuisine').textContent = data.cuisine;

    // Focus State Button
    document.getElementById('btn-focus-state').onclick = function () {
      if (appState.selectedLayer) {
        map.flyToBounds(appState.selectedLayer.getBounds(), {
          padding: [80, 80],
          duration: 1.0
        });
      }
    };

    // Copy Summary Button
    document.getElementById('btn-copy-info').onclick = function () {
      const summaryText = `${stateName} (${data.type})
Capital: ${data.capital} | Zone: ${data.zone}
Population: ${data.population} | Area: ${data.area}
Literacy: ${data.literacy} | Languages: ${data.language}
Famous For: ${(data.famous || []).join(', ')}
Tagline: "${data.tagline}"`;

      navigator.clipboard.writeText(summaryText).then(() => {
        const copyBtnText = document.getElementById('copy-btn-text');
        const origText = copyBtnText.textContent;
        copyBtnText.textContent = 'Copied!';
        setTimeout(() => { copyBtnText.textContent = origText; }, 2000);
      });
    };
  }

  function openDrawer() {
    const drawer = document.getElementById('state-drawer');
    drawer.classList.add('open');
  }

  function closeDrawer() {
    const drawer = document.getElementById('state-drawer');
    drawer.classList.remove('open');
    if (appState.selectedLayer) {
      appState.geoJsonLayerGroup.resetStyle(appState.selectedLayer);
    }
    appState.selectedState = null;
    appState.selectedLayer = null;
  }

  document.getElementById('drawer-close-btn').addEventListener('click', closeDrawer);

  // Close drawer on Escape key
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closeDrawer();
      hideDropdown();
    }
  });

  // =========================================================================
  // MAJOR CITIES LAYER (Pulsing Radar Markers)
  // =========================================================================
  function renderCityMarkers() {
    appState.cityMarkersGroup.clearLayers();
    if (!appState.showCities) return;

    (meta.cities || []).forEach(city => {
      const icon = L.divIcon({
        className: 'custom-city-marker',
        html: `
          <div class="city-marker-wrap" title="${city.name} (${city.type})">
            <div class="city-radar-ring"></div>
            <div class="city-dot"></div>
          </div>
        `,
        iconSize: [28, 28],
        iconAnchor: [14, 14]
      });

      const marker = L.marker(city.coords, { icon: icon });
      marker.bindPopup(`
        <div class="popup-title">${city.name}</div>
        <div class="popup-badge">${city.type} &bull; ${city.state}</div>
        <div class="popup-desc">${city.desc}</div>
        <div style="margin-top:6px; font-size:0.72rem; color: var(--text-muted)">
          Pop: <strong>${city.pop}</strong>
        </div>
      `, { offset: [0, -10] });

      marker.on('click', () => {
        selectState(city.state);
      });

      appState.cityMarkersGroup.addLayer(marker);
    });
  }

  renderCityMarkers();

  // =========================================================================
  // ICONIC MONUMENTS LAYER (Golden Wonder Badges)
  // =========================================================================
  function renderMonumentMarkers() {
    appState.monumentMarkersGroup.clearLayers();
    if (!appState.showMonuments) return;

    (meta.monuments || []).forEach(monument => {
      const icon = L.divIcon({
        className: 'custom-monument-marker',
        html: `
          <div class="monument-marker-wrap" title="${monument.name} - ${monument.type}">
            <div class="monument-badge">
              <svg viewBox="0 0 24 24" fill="currentColor">
                <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>
              </svg>
            </div>
          </div>
        `,
        iconSize: [32, 32],
        iconAnchor: [16, 16]
      });

      const marker = L.marker(monument.coords, { icon: icon });
      marker.bindPopup(`
        <div class="popup-title">✨ ${monument.name}</div>
        <div class="popup-badge" style="color: #F59E0B">${monument.type} &bull; ${monument.location}</div>
        <div class="popup-desc">${monument.desc}</div>
        <div style="margin-top:6px; font-size:0.72rem; color: var(--text-muted)">
          Period: <strong>${monument.era}</strong>
        </div>
      `, { offset: [0, -12] });

      appState.monumentMarkersGroup.addLayer(marker);
    });
  }

  renderMonumentMarkers();

  // =========================================================================
  // SEARCH & AUTOCOMPLETE FUNCTIONALITY
  // =========================================================================
  const searchInput = document.getElementById('state-search-input');
  const searchDropdown = document.getElementById('search-results-dropdown');
  const searchClearBtn = document.getElementById('search-clear-btn');

  function buildSearchDatabase() {
    const list = [];
    // States and UTs
    for (const [name, s] of Object.entries(meta.states)) {
      list.push({
        type: s.type === 'Union Territory' ? 'UT' : 'State',
        name: name,
        sub: `Capital: ${s.capital} • ${s.zone} Zone`,
        targetState: name
      });
      list.push({
        type: 'Capital',
        name: s.capital,
        sub: `Capital of ${name}`,
        targetState: name
      });
    }
    // Major Cities
    (meta.cities || []).forEach(c => {
      list.push({
        type: 'City',
        name: c.name,
        sub: `${c.type} (${c.state})`,
        targetState: c.state,
        coords: c.coords
      });
    });
    // Monuments
    (meta.monuments || []).forEach(m => {
      list.push({
        type: 'Monument',
        name: m.name,
        sub: `${m.type} • ${m.location}`,
        coords: m.coords
      });
    });
    return list;
  }

  const searchIndex = buildSearchDatabase();

  searchInput.addEventListener('input', function (e) {
    const q = e.target.value.trim().toLowerCase();
    searchClearBtn.classList.toggle('visible', q.length > 0);

    if (!q) {
      hideDropdown();
      return;
    }

    const matches = searchIndex.filter(item => 
      item.name.toLowerCase().includes(q) || item.sub.toLowerCase().includes(q)
    ).slice(0, 8);

    renderSearchResults(matches);
  });

  searchClearBtn.addEventListener('click', function () {
    searchInput.value = '';
    searchClearBtn.classList.remove('visible');
    hideDropdown();
    searchInput.focus();
  });

  function renderSearchResults(items) {
    if (!items.length) {
      searchDropdown.innerHTML = '<div style="padding: 12px; font-size: 0.8rem; color: var(--text-muted); text-align: center;">No matching locations found</div>';
      searchDropdown.classList.remove('hidden');
      return;
    }

    searchDropdown.innerHTML = items.map(item => `
      <div class="search-item" data-state="${item.targetState || ''}" data-coords="${item.coords ? item.coords.join(',') : ''}">
        <div class="search-item-info">
          <span class="search-item-name">${item.name}</span>
          <span class="search-item-meta">${item.sub}</span>
        </div>
        <span class="search-item-badge">${item.type}</span>
      </div>
    `).join('');

    searchDropdown.classList.remove('hidden');

    searchDropdown.querySelectorAll('.search-item').forEach(el => {
      el.addEventListener('click', function () {
        const targetState = this.getAttribute('data-state');
        const coordsStr = this.getAttribute('data-coords');

        if (targetState) {
          selectState(targetState);
        } else if (coordsStr) {
          const parts = coordsStr.split(',').map(Number);
          map.flyTo(parts, 11, { duration: 1.2 });
        }

        searchInput.value = this.querySelector('.search-item-name').textContent;
        hideDropdown();
      });
    });
  }

  function hideDropdown() {
    searchDropdown.classList.add('hidden');
  }

  document.addEventListener('click', function (e) {
    if (!document.querySelector('.search-container').contains(e.target)) {
      hideDropdown();
    }
  });

  // =========================================================================
  // REGIONAL ZONE FILTERS
  // =========================================================================
  const zonePillsContainer = document.getElementById('zone-pills-container');
  const activeFilterLabel = document.getElementById('active-filter-label');

  zonePillsContainer.addEventListener('click', function (e) {
    const pill = e.target.closest('.zone-pill');
    if (!pill) return;

    zonePillsContainer.querySelectorAll('.zone-pill').forEach(p => p.classList.remove('active'));
    pill.classList.add('active');

    const zone = pill.getAttribute('data-zone');
    appState.activeZone = zone;

    activeFilterLabel.textContent = pill.textContent.trim();

    // Re-style all features according to filter
    if (appState.geoJsonLayerGroup) {
      appState.geoJsonLayerGroup.setStyle(getFeatureStyle);
    }

    // Zoom to filtered region bounds
    if (zone !== 'all') {
      const bounds = L.latLngBounds([]);
      let count = 0;
      appState.stateLayersMap.forEach((layer, name) => {
        const s = getStateMeta(name);
        const match = zone === 'UT' ? s.type === 'Union Territory' : s.zone === zone;
        if (match) {
          bounds.extend(layer.getBounds());
          count++;
        }
      });

      if (count > 0 && bounds.isValid()) {
        map.flyToBounds(bounds, {
          padding: [70, 70],
          duration: 1.0
        });
      }
    } else {
      map.flyTo(INDIA_CENTER, DEFAULT_ZOOM, { duration: 1.0 });
    }
  });

  // =========================================================================
  // BASEMAP STYLE SWITCHER
  // =========================================================================
  const basemapSelector = document.getElementById('basemap-selector');

  basemapSelector.addEventListener('click', function (e) {
    const card = e.target.closest('.basemap-card');
    if (!card) return;

    const styleKey = card.getAttribute('data-style');
    if (styleKey === appState.activeStyle) return;

    basemapSelector.querySelectorAll('.basemap-card').forEach(c => c.classList.remove('active'));
    card.classList.add('active');

    // Remove old basemap, add new
    map.removeLayer(tileProviders[appState.activeStyle]);
    tileProviders[styleKey].addTo(map);
    tileProviders[styleKey].bringToBack();
    appState.activeStyle = styleKey;
  });

  // =========================================================================
  // LAYER TOGGLES (Cities, Monuments, Fill)
  // =========================================================================
  document.getElementById('toggle-cities').addEventListener('change', function (e) {
    appState.showCities = e.target.checked;
    renderCityMarkers();
  });

  document.getElementById('toggle-monuments').addEventListener('change', function (e) {
    appState.showMonuments = e.target.checked;
    renderMonumentMarkers();
  });

  document.getElementById('toggle-fill').addEventListener('change', function (e) {
    appState.showFill = e.target.checked;
    if (appState.geoJsonLayerGroup) {
      appState.geoJsonLayerGroup.setStyle(getFeatureStyle);
    }
  });

  // Island Collapse Toggle
  const islandCollapseBtn = document.getElementById('btn-collapse-island');
  const toolIsland = document.getElementById('tool-island');

  islandCollapseBtn.addEventListener('click', function () {
    toolIsland.classList.toggle('collapsed');
  });

  // =========================================================================
  // FLOATING TOOLTIP HANDLERS
  // =========================================================================
  const customTooltip = document.getElementById('custom-tooltip');

  function showTooltip(e, stateName, data) {
    document.getElementById('tooltip-title').textContent = stateName;
    document.getElementById('tooltip-zone').textContent = `${data.zone} Zone`;
    document.getElementById('tooltip-type').textContent = data.type;
    document.getElementById('tooltip-capital').textContent = data.capital;
    document.getElementById('tooltip-population').textContent = data.population;

    moveTooltip(e);
    customTooltip.classList.remove('hidden');
  }

  function moveTooltip(e) {
    const x = e.clientX || (e.originalEvent && e.originalEvent.clientX) || 0;
    const y = e.clientY || (e.originalEvent && e.originalEvent.clientY) || 0;
    
    // Prevent tooltip from overflowing the right side
    const tooltipWidth = 190;
    const leftPos = (x + tooltipWidth + 30 > window.innerWidth) ? x - tooltipWidth - 15 : x + 15;
    
    customTooltip.style.left = `${leftPos}px`;
    customTooltip.style.top = `${y + 15}px`;
  }

  function hideTooltip() {
    customTooltip.classList.add('hidden');
  }

  // =========================================================================
  // HEADER CONTROLS (Theme, Fullscreen, Reset View)
  // =========================================================================
  // Theme Toggle
  const themeToggleBtn = document.getElementById('btn-theme-toggle');
  themeToggleBtn.addEventListener('click', function () {
    const isDark = appState.currentTheme === 'dark';
    appState.currentTheme = isDark ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', appState.currentTheme);

    // Synchronize basemap style to match theme
    const targetStyle = isDark ? 'light' : 'dark';
    const matchingCard = basemapSelector.querySelector(`[data-style="${targetStyle}"]`);
    if (matchingCard) matchingCard.click();
  });

  // Fullscreen Toggle
  const fullscreenBtn = document.getElementById('btn-fullscreen');
  fullscreenBtn.addEventListener('click', function () {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(err => {
        console.warn('Error attempting to enable fullscreen:', err);
      });
      document.body.classList.add('is-fullscreen');
    } else {
      if (document.exitFullscreen) {
        document.exitFullscreen();
        document.body.classList.remove('is-fullscreen');
      }
    }
  });

  document.addEventListener('fullscreenchange', function () {
    document.body.classList.toggle('is-fullscreen', !!document.fullscreenElement);
  });

  // Reset View to Full India
  document.getElementById('btn-reset-view').addEventListener('click', function () {
    closeDrawer();
    map.flyTo(INDIA_CENTER, DEFAULT_ZOOM, {
      duration: 1.2,
      easeLinearity: 0.25
    });
  });

  // Custom Zoom Controls
  document.getElementById('btn-zoom-in').addEventListener('click', () => map.zoomIn());
  document.getElementById('btn-zoom-out').addEventListener('click', () => map.zoomOut());
  document.getElementById('btn-recenter').addEventListener('click', () => {
    map.flyTo([28.6139, 77.2090], 8, { duration: 1.2 }); // Center on New Delhi
  });

  // =========================================================================
  // QUICK JUMP STATE PILLS
  // =========================================================================
  document.getElementById('quick-jump-pills').addEventListener('click', function (e) {
    const pill = e.target.closest('.quick-pill');
    if (!pill) return;
    const stateName = pill.getAttribute('data-name');
    selectState(stateName);
  });

  // =========================================================================
  // LIVE GPS COORDINATE DISPLAY ON HUD
  // =========================================================================
  const coordDisplay = document.getElementById('hud-coordinates');
  map.on('mousemove', function (e) {
    const lat = e.latlng.lat.toFixed(4);
    const lng = e.latlng.lng.toFixed(4);
    coordDisplay.textContent = `${lat}° N, ${lng}° E`;
  });

  // Brand click triggers full view reset
  document.querySelector('.brand-badge').addEventListener('click', () => {
    document.getElementById('btn-reset-view').click();
  });

})();
