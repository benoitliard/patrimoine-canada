/**
 * Home page logic — Quebec focused
 */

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
            </div>
        </div>
    </a>`;
}


function initHome(places) {
    // Stats
    document.getElementById('statTotal').textContent = places.length;
    
    // Count unique cities
    const cities = new Set();
    places.forEach(p => {
        const city = DATA.getCity(p);
        if (city) cities.add(city);
    });
    document.getElementById('statCities').textContent = cities.size;
    
    // Find oldest
    let oldest = null;
    places.forEach(p => {
        const y = DATA.year(p);
        if (y && (!oldest || y < oldest)) oldest = y;
    });
    document.getElementById('statOldest').textContent = oldest || '—';
    
    // Featured: pick 6 places with good data diversity
    const withImages = places.filter(p => DATA.thumbUrl(p));
    const featured = [];
    const usedCities = new Set();
    
    // First pass: one per city, prefer those with French names
    const sorted = [...withImages].sort((a, b) => {
        const aScore = (a.name_fr ? 2 : 0) + (a.heritage_value ? 1 : 0);
        const bScore = (b.name_fr ? 2 : 0) + (b.heritage_value ? 1 : 0);
        return bScore - aScore;
    });
    
    for (const p of sorted) {
        if (featured.length >= 6) break;
        const city = DATA.getCity(p);
        if (!usedCities.has(city)) {
            featured.push(p);
            usedCities.add(city);
        }
    }
    // Fill remaining
    for (const p of sorted) {
        if (featured.length >= 6) break;
        if (!featured.includes(p)) featured.push(p);
    }
    
    document.getElementById('featuredCards').innerHTML = featured.map(createCard).join('');
    
    // Map
    initHomeMap(places);
}


function initHomeMap(places) {
    // Center on Quebec (47°N, -71°W, zoom 6)
    const map = L.map('homeMap', {
        scrollWheelZoom: false
    }).setView([47.0, -71.0], 6);
    
    L.tileLayer('https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png', {
        attribution: '© <a href="https://www.openstreetmap.org">OSM</a> © <a href="https://carto.com">CARTO</a>',
        maxZoom: 18
    }).addTo(map);
    
    const markers = L.layerGroup();
    
    places.filter(p => p.latitude && p.longitude).forEach(p => {
        const name = I18N.field(p, 'name') || p.name;
        const imgUrl = DATA.thumbUrl(p);
        const year = DATA.displayDate(p);
        
        const marker = L.circleMarker([p.latitude, p.longitude], {
            radius: 7,
            fillColor: '#2D5A27',
            fillOpacity: 0.8,
            color: '#fff',
            weight: 2
        });
        
        const imgPart = imgUrl ? `<img src="${imgUrl}" alt="${name}" style="width:100%;height:100px;object-fit:cover;border-radius:8px 8px 0 0;margin:-13px -20px 10px;width:calc(100% + 40px);" onerror="this.style.display='none'">` : '';
        
        marker.bindPopup(`
            <div class="map-popup" style="min-width:200px">
                ${imgPart}
                <div class="map-popup-title">${name}</div>
                <div class="map-popup-meta">${DATA.getCity(p) || ''} ${year ? '· ' + year : ''}</div>
                <a href="place.html?id=${p.id}" class="map-popup-link">${I18N.t('View details →', 'Voir les détails →')}</a>
            </div>
        `, { maxWidth: 260 });
        
        markers.addLayer(marker);
    });
    
    markers.addTo(map);
}


function doHeroSearch() {
    const q = document.getElementById('heroSearch').value.trim();
    if (q) {
        window.location.href = `explore.html?q=${encodeURIComponent(q)}`;
    }
}

document.addEventListener('DOMContentLoaded', () => {
    const searchInput = document.getElementById('heroSearch');
    if (searchInput) {
        searchInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') doHeroSearch();
        });
    }
});


// Init
document.addEventListener('DOMContentLoaded', () => {
    I18N.init();
    DATA.onReady(initHome);
    
    window.addEventListener('langChange', () => {
        DATA.onReady(initHome);
    });
});
