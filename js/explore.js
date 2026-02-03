/**
 * Explore page — search, filter, grid & map views
 * Focused on Quebec heritage places
 */

let currentResults = [];
let displayCount = 24;
let exploreMap = null;
let mapMarkers = null;

function createCard(place) {
    const name = I18N.field(place, 'name') || place.name;
    const imgUrl = DATA.thumbUrl(place);
    const year = DATA.displayDate(place);
    
    const imgHtml = imgUrl 
        ? `<img src="${imgUrl}" alt="${name}" loading="lazy" onerror="this.parentElement.innerHTML='<div class=card-placeholder><svg viewBox=\\'0 0 24 24\\' fill=\\'none\\' stroke=\\'currentColor\\' stroke-width=\\'1.5\\'><path d=\\'M3 21h18M5 21V7l7-4 7 4v14M9 21v-6h6v6\\'/></svg></div>'">`
        : `<div class="card-placeholder"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M3 21h18M5 21V7l7-4 7 4v14M9 21v-6h6v6"/></svg></div>`;
    
    const city = DATA.getCity(place);
    
    return `
    <a href="place.html?id=${place.id}" class="card">
        <div class="card-image">
            ${imgHtml}
            ${year ? `<span class="card-badge">${year}</span>` : ''}
        </div>
        <div class="card-body">
            <h3 class="card-title">${name}</h3>
            <div class="card-meta">
                ${city ? `<span class="card-meta-item">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0z"/><circle cx="12" cy="10" r="3"/></svg>
                    ${city}
                </span>` : ''}
                ${place.recognition_type && place.recognition_type !== 'n/a' ? `<span class="card-meta-item tag">
                    ${place.recognition_type}
                </span>` : ''}
            </div>
            <p class="card-desc">${(I18N.field(place, 'description') || '').substring(0, 120)}${(place.description || '').length > 120 ? '…' : ''}</p>
        </div>
    </a>`;
}


function getFilters() {
    return {
        city: document.getElementById('filterCity')?.value || '',
        century: document.getElementById('filterCentury')?.value || '',
        type: document.getElementById('filterType')?.value || '',
    };
}


function doSearch() {
    const query = document.getElementById('searchInput').value;
    const filters = getFilters();
    
    currentResults = DATA.search(query, filters);
    displayCount = 24;
    renderResults();
    updateMap();
}


function renderResults() {
    const container = document.getElementById('exploreCards');
    const toShow = currentResults.slice(0, displayCount);
    
    container.innerHTML = toShow.length 
        ? toShow.map(createCard).join('')
        : `<div style="grid-column:1/-1;text-align:center;padding:60px 20px;color:var(--text-muted)">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" style="width:48px;height:48px;margin-bottom:12px;opacity:0.3">
                <circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/>
            </svg>
            <p>${I18N.t('No places found. Try a different search.', 'Aucun lieu trouvé. Essayez une autre recherche.')}</p>
           </div>`;
    
    document.getElementById('searchCount').textContent = 
        `${currentResults.length} ${I18N.t('results', 'résultats')}`;
    document.getElementById('resultsInfo').textContent = 
        `${I18N.t('Showing', 'Affichage')} ${Math.min(displayCount, currentResults.length)} ${I18N.t('of', 'sur')} ${currentResults.length}`;
    
    const loadMore = document.getElementById('loadMore');
    loadMore.style.display = displayCount < currentResults.length ? '' : 'none';
}


function updateMap() {
    if (!exploreMap) return;
    
    if (mapMarkers) {
        exploreMap.removeLayer(mapMarkers);
    }
    
    mapMarkers = L.layerGroup();
    const withCoords = currentResults.filter(p => p.latitude && p.longitude);
    
    withCoords.forEach(p => {
        const name = I18N.field(p, 'name') || p.name;
        const imgUrl = DATA.thumbUrl(p);
        const year = DATA.displayDate(p);
        
        const marker = L.circleMarker([p.latitude, p.longitude], {
            radius: 8,
            fillColor: '#2D5A27',
            fillOpacity: 0.85,
            color: '#fff',
            weight: 2.5
        });
        
        const imgPart = imgUrl ? `<img src="${imgUrl}" alt="${name}" style="width:100%;height:120px;object-fit:cover;border-radius:8px 8px 0 0;margin:-13px -20px 10px;width:calc(100% + 40px);" onerror="this.style.display='none'">` : '';
        
        marker.bindPopup(`
            <div class="map-popup" style="min-width:220px">
                ${imgPart}
                <div class="map-popup-title">${name}</div>
                <div class="map-popup-meta">${DATA.getCity(p) || ''} ${year ? '· ' + year : ''}</div>
                <a href="place.html?id=${p.id}" class="map-popup-link">${I18N.t('View details →', 'Voir les détails →')}</a>
            </div>
        `, { maxWidth: 280 });
        
        mapMarkers.addLayer(marker);
    });
    
    mapMarkers.addTo(exploreMap);
    
    if (withCoords.length > 0) {
        const bounds = L.latLngBounds(withCoords.map(p => [p.latitude, p.longitude]));
        exploreMap.fitBounds(bounds, { padding: [40, 40], maxZoom: 12 });
    }
}


function initExploreMap() {
    if (exploreMap) return;
    
    // Center on Quebec
    exploreMap = L.map('exploreMap', {}).setView([47.0, -71.0], 7);
    
    L.tileLayer('https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png', {
        attribution: '© <a href="https://www.openstreetmap.org">OSM</a> © <a href="https://carto.com">CARTO</a>',
        maxZoom: 18
    }).addTo(exploreMap);
    
    updateMap();
}


function initFilters(places) {
    // Populate city filter
    const citySelect = document.getElementById('filterCity');
    if (citySelect) {
        const cities = DATA.getCities();
        cities.forEach(c => {
            const opt = document.createElement('option');
            opt.value = c.name;
            opt.textContent = `${c.name} (${c.count})`;
            citySelect.appendChild(opt);
        });
    }
    
    // Populate type filter
    const typeSelect = document.getElementById('filterType');
    if (typeSelect) {
        DATA.getTypes().slice(0, 10).forEach(t => {
            const opt = document.createElement('option');
            opt.value = t.name;
            opt.textContent = `${t.name} (${t.count})`;
            typeSelect.appendChild(opt);
        });
    }
}


function initExplore(places) {
    currentResults = places;
    
    initFilters(places);
    renderResults();
    
    // Search input
    const searchInput = document.getElementById('searchInput');
    let debounce;
    searchInput.addEventListener('input', () => {
        clearTimeout(debounce);
        debounce = setTimeout(doSearch, 200);
    });
    
    // Filters
    ['filterCity', 'filterCentury', 'filterType'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.addEventListener('change', doSearch);
    });
    
    // Clear filters
    document.getElementById('clearFilters').addEventListener('click', () => {
        searchInput.value = '';
        ['filterCity', 'filterCentury', 'filterType'].forEach(id => {
            const el = document.getElementById(id);
            if (el) el.value = '';
        });
        doSearch();
    });
    
    // Load more
    document.getElementById('loadMoreBtn').addEventListener('click', () => {
        displayCount += 24;
        renderResults();
    });
    
    // View toggle
    const gridViewBtn = document.getElementById('gridViewBtn');
    const mapViewBtn = document.getElementById('mapViewBtn');
    const gridView = document.getElementById('gridView');
    const mapView = document.getElementById('mapView');
    
    gridViewBtn.addEventListener('click', () => {
        gridView.classList.remove('hidden');
        mapView.classList.add('hidden');
        gridViewBtn.classList.add('active');
        mapViewBtn.classList.remove('active');
    });
    
    mapViewBtn.addEventListener('click', () => {
        gridView.classList.add('hidden');
        mapView.classList.remove('hidden');
        mapViewBtn.classList.add('active');
        gridViewBtn.classList.remove('active');
        initExploreMap();
        setTimeout(() => exploreMap.invalidateSize(), 100);
    });
    
    // URL params
    const params = new URLSearchParams(window.location.search);
    if (params.get('q')) {
        searchInput.value = params.get('q');
    }
    if (params.get('city')) {
        const cityEl = document.getElementById('filterCity');
        if (cityEl) cityEl.value = params.get('city');
    }
    if (params.get('q') || params.get('city')) {
        doSearch();
    }
    
    // Hash-based map view
    if (window.location.hash === '#map') {
        mapViewBtn.click();
    }
}


// Init
document.addEventListener('DOMContentLoaded', () => {
    I18N.init();
    DATA.onReady(initExplore);
    
    window.addEventListener('langChange', () => {
        renderResults();
        if (exploreMap) updateMap();
    });
});
