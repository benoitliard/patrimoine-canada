/**
 * Place detail page
 */

let currentImageIdx = 0;
let currentImages = [];

function openLightbox(idx) {
    currentImageIdx = idx;
    const img = currentImages[idx];
    document.getElementById('lightboxImg').src = img.url;
    document.getElementById('lightboxCaption').textContent = img.caption || img.alt || '';
    document.getElementById('lightbox').classList.add('active');
    document.body.style.overflow = 'hidden';
}

function closeLightbox() {
    document.getElementById('lightbox').classList.remove('active');
    document.body.style.overflow = '';
}

function nextImage() {
    openLightbox((currentImageIdx + 1) % currentImages.length);
}

function prevImage() {
    openLightbox((currentImageIdx - 1 + currentImages.length) % currentImages.length);
}

// Keyboard navigation
document.addEventListener('keydown', (e) => {
    if (!document.getElementById('lightbox').classList.contains('active')) return;
    if (e.key === 'Escape') closeLightbox();
    if (e.key === 'ArrowRight') nextImage();
    if (e.key === 'ArrowLeft') prevImage();
});


function createCard(place) {
    const name = I18N.field(place, 'name') || place.name;
    const imgUrl = DATA.thumbUrl(place);
    const year = DATA.displayDate(place);
    
    const imgHtml = imgUrl 
        ? `<img src="${imgUrl}" alt="${name}" loading="lazy">`
        : `<div class="card-placeholder"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M3 21h18M5 21V7l7-4 7 4v14M9 21v-6h6v6"/></svg></div>`;
    
    return `
    <a href="place.html?id=${place.id}" class="card">
        <div class="card-image">
            ${imgHtml}
            <span class="card-badge">${place.province || ''}</span>
        </div>
        <div class="card-body">
            <h3 class="card-title">${name}</h3>
            <div class="card-meta">
                ${year ? `<span class="card-meta-item">${year}</span>` : ''}
                ${place.dist !== undefined ? `<span class="card-meta-item">${place.dist < 1 ? '<1' : Math.round(place.dist)} km</span>` : ''}
            </div>
        </div>
    </a>`;
}


function renderPlace(place) {
    const name = I18N.field(place, 'name') || place.name;
    const address = I18N.field(place, 'address') || place.address;
    
    // Title
    document.title = `${name} | Historic Places Canada`;
    document.getElementById('placeTitle').textContent = name;
    document.getElementById('placeLocation').textContent = address;
    
    // Hero background
    const heroImg = DATA.imageUrl(place, 0);
    if (heroImg) {
        document.getElementById('placeHeroBg').style.backgroundImage = `url(${heroImg})`;
        document.getElementById('placeHeroBg').style.backgroundSize = 'cover';
        document.getElementById('placeHeroBg').style.backgroundPosition = 'center';
    }
    
    // Badges
    const badges = [];
    if (place.province) badges.push(place.province);
    if (place.recognition_type && place.recognition_type !== 'n/a') {
        badges.push(I18N.field(place, 'recognition_type') || place.recognition_type);
    }
    const year = DATA.displayDate(place);
    if (year) badges.push(year);
    
    document.getElementById('placeBadges').innerHTML = badges.map(b => `<span class="badge">${b}</span>`).join('');
    
    // Description
    const desc = I18N.field(place, 'description');
    if (desc) {
        document.getElementById('placeDescription').textContent = desc;
    } else {
        document.getElementById('sectionDescription').style.display = 'none';
    }
    
    // Heritage Value
    const hv = I18N.field(place, 'heritage_value');
    if (hv) {
        document.getElementById('placeHeritage').textContent = hv;
    } else {
        document.getElementById('sectionHeritage').style.display = 'none';
    }
    
    // Character-Defining Elements
    const cde = I18N.field(place, 'character_defining_elements');
    if (cde) {
        const el = document.getElementById('placeElements');
        // Format as list if it contains dashes
        if (cde.includes('- ')) {
            const parts = cde.split(/\n?-\s+/).filter(Boolean);
            el.innerHTML = '<ul style="padding-left:20px;color:var(--text-light);line-height:1.8">' + 
                parts.map(p => `<li>${p.trim()}</li>`).join('') + '</ul>';
        } else {
            el.innerHTML = `<p style="color:var(--text-light);line-height:1.8">${cde}</p>`;
        }
    } else {
        document.getElementById('sectionElements').style.display = 'none';
    }
    
    // Gallery
    currentImages = [];
    if (place.images && place.images.length > 0) {
        place.images.forEach((img, idx) => {
            const url = img.filename ? `images/${img.filename}` : img.url;
            if (url) {
                currentImages.push({ url, alt: img.alt || '', caption: img.caption || img.alt || '' });
            }
        });
    }
    
    if (currentImages.length > 0) {
        document.getElementById('placeGallery').innerHTML = currentImages.map((img, idx) => `
            <div class="gallery-item" onclick="openLightbox(${idx})">
                <img src="${img.url}" alt="${img.alt}" loading="lazy">
                ${img.caption ? `<div class="gallery-caption">${img.caption}</div>` : ''}
            </div>
        `).join('');
    } else {
        document.getElementById('sectionGallery').style.display = 'none';
    }
    
    // Map
    if (place.latitude && place.longitude) {
        const map = L.map('placeMap').setView([place.latitude, place.longitude], 14);
        L.tileLayer('https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png', {
            attribution: '© OSM © CARTO', maxZoom: 18
        }).addTo(map);
        L.marker([place.latitude, place.longitude]).addTo(map)
            .bindPopup(`<strong>${name}</strong><br>${address}`);
    } else {
        document.getElementById('sectionMap').style.display = 'none';
    }
    
    // Sidebar details
    const details = [];
    const addDetail = (label_en, label_fr, value) => {
        if (value && value !== 'n/a') {
            details.push(`<dt>${I18N.t(label_en, label_fr)}</dt><dd>${value}</dd>`);
        }
    };
    
    addDetail('Province', 'Province', place.province);
    addDetail('Construction Date', 'Date de construction', place.construction_date);
    addDetail('Recognition Date', 'Date de reconnaissance', place.recognition_date);
    addDetail('Listed Date', 'Date d\'inscription', place.listed_date);
    addDetail('Recognition Type', 'Type de reconnaissance', I18N.field(place, 'recognition_type'));
    addDetail('Jurisdiction', 'Juridiction', I18N.field(place, 'jurisdiction'));
    addDetail('Recognition Statute', 'Loi habilitante', place.recognition_statute);
    addDetail('Recognition Authority', 'Autorité', place.recognition_authority);
    addDetail('Architect', 'Architecte', place.architect);
    addDetail('Builder', 'Constructeur', place.builder);
    addDetail('Themes', 'Thèmes', place.themes);
    addDetail('Current Function', 'Fonction actuelle', place.functions_current);
    addDetail('Historic Function', 'Fonction historique', place.functions_historic);
    
    if (place.latitude && place.longitude) {
        addDetail('Coordinates', 'Coordonnées', `${place.latitude.toFixed(4)}°N, ${Math.abs(place.longitude).toFixed(4)}°W`);
    }
    
    document.getElementById('detailList').innerHTML = details.join('');
    
    // Other names
    if (place.other_names && place.other_names.length > 0) {
        document.getElementById('sidebarOtherNames').style.display = '';
        document.getElementById('otherNamesList').innerHTML = 
            place.other_names.map(n => `<li>${n}</li>`).join('');
    }
    
    // Original link
    document.getElementById('originalLink').href = 
        `https://www.historicplaces.ca/${I18N.lang}/rep-reg/place-lieu.aspx?id=${place.id}`;
    
    // Nearby places
    const nearby = DATA.getNearby(place, 4);
    if (nearby.length > 0) {
        document.getElementById('nearbyCards').innerHTML = nearby.map(createCard).join('');
    } else {
        document.getElementById('sectionNearby').style.display = 'none';
    }
}


// Init
document.addEventListener('DOMContentLoaded', () => {
    I18N.init();
    
    const params = new URLSearchParams(window.location.search);
    const placeId = params.get('id');
    
    if (!placeId) {
        window.location.href = 'explore.html';
        return;
    }
    
    DATA.onReady((places) => {
        const place = DATA.getById(placeId);
        if (place) {
            renderPlace(place);
        } else {
            document.getElementById('placeTitle').textContent = I18N.t('Place not found', 'Lieu non trouvé');
        }
    });
    
    // Language change
    window.addEventListener('langChange', () => {
        const place = DATA.getById(placeId);
        if (place) renderPlace(place);
    });
});
