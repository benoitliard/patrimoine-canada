/**
 * Data loading and utilities
 * Quebec heritage places
 */
const DATA = {
    places: [],
    loaded: false,
    _callbacks: [],
    
    async load() {
        if (this.loaded) return this.places;
        
        try {
            const resp = await fetch('data/places.json');
            if (!resp.ok) throw new Error('Failed to load data');
            this.places = await resp.json();
            this.loaded = true;
            this._callbacks.forEach(cb => cb(this.places));
            this._callbacks = [];
            return this.places;
        } catch (e) {
            console.error('Error loading places:', e);
            return [];
        }
    },
    
    onReady(cb) {
        if (this.loaded) cb(this.places);
        else this._callbacks.push(cb);
    },
    
    // Get image URL (local or remote)
    imageUrl(place, idx = 0) {
        if (place.images && place.images[idx]) {
            const img = place.images[idx];
            if (img.filename) return 'images/' + img.filename;
            if (img.url) return img.url;
        }
        if (place.thumbnail_local) return 'images/' + place.thumbnail_local;
        if (place.thumbnail) return place.thumbnail;
        return null;
    },
    
    // Get thumbnail URL
    thumbUrl(place) {
        if (place.thumbnail_local) return 'images/' + place.thumbnail_local;
        if (place.thumbnail) return place.thumbnail;
        return this.imageUrl(place, 0);
    },
    
    // Get construction year
    year(place) {
        const d = place.construction_date || '';
        const m = d.match(/(\d{4})/);
        return m ? parseInt(m[1]) : null;
    },
    
    // Get display date
    displayDate(place) {
        const d = place.construction_date || '';
        const m = d.match(/(\d{4})/);
        return m ? m[1] : '';
    },
    
    // Get city from address
    getCity(place) {
        const addr = place.address || '';
        const parts = addr.split(',').map(s => s.trim());
        // Typically format is "street, city, province" or "area, city, province"
        if (parts.length >= 2) {
            // Second-to-last is usually the city
            return parts[parts.length - 2];
        }
        return '';
    },
    
    // Distance between two places (km)
    distance(a, b) {
        if (!a.latitude || !b.latitude) return Infinity;
        const R = 6371;
        const dLat = (b.latitude - a.latitude) * Math.PI / 180;
        const dLon = (b.longitude - a.longitude) * Math.PI / 180;
        const x = Math.sin(dLat/2) * Math.sin(dLat/2) +
            Math.cos(a.latitude * Math.PI / 180) * Math.cos(b.latitude * Math.PI / 180) *
            Math.sin(dLon/2) * Math.sin(dLon/2);
        return R * 2 * Math.atan2(Math.sqrt(x), Math.sqrt(1-x));
    },
    
    // Search places
    search(query, filters = {}) {
        const q = query.toLowerCase().trim();
        
        return this.places.filter(p => {
            // City filter
            if (filters.city) {
                const city = this.getCity(p);
                if (city !== filters.city) return false;
            }
            
            // Century filter
            if (filters.century) {
                const y = this.year(p);
                const c = parseInt(filters.century);
                if (!y || y < c || y >= c + 100) return false;
            }
            
            // Type filter (recognition type)
            if (filters.type && p.recognition_type !== filters.type) return false;
            
            // Text search
            if (q) {
                const searchable = [
                    p.name, p.name_fr, p.address, p.address_fr,
                    p.province, p.description, p.description_fr,
                    p.heritage_value, p.heritage_value_fr,
                    p.recognition_type, p.recognition_type_fr,
                    p.architect, p.builder,
                    ...(p.other_names || [])
                ].join(' ').toLowerCase();
                return searchable.includes(q);
            }
            
            return true;
        });
    },
    
    // Get unique cities with counts
    getCities() {
        const map = {};
        this.places.forEach(p => {
            const city = this.getCity(p);
            if (city && city !== 'Quebec') {
                map[city] = (map[city] || 0) + 1;
            }
        });
        return Object.entries(map)
            .map(([name, count]) => ({ name, count }))
            .sort((a, b) => b.count - a.count);
    },
    
    // Get unique provinces with counts
    getProvinces() {
        const map = {};
        this.places.forEach(p => {
            if (p.province) {
                map[p.province] = (map[p.province] || 0) + 1;
            }
        });
        return Object.entries(map)
            .map(([name, count]) => ({ name, count }))
            .sort((a, b) => b.count - a.count);
    },
    
    // Get unique recognition types
    getTypes() {
        const map = {};
        this.places.forEach(p => {
            if (p.recognition_type && p.recognition_type !== 'n/a') {
                map[p.recognition_type] = (map[p.recognition_type] || 0) + 1;
            }
        });
        return Object.entries(map)
            .map(([name, count]) => ({ name, count }))
            .sort((a, b) => b.count - a.count);
    },
    
    // Get place by ID
    getById(id) {
        return this.places.find(p => p.id == id);
    },
    
    // Get nearby places
    getNearby(place, limit = 4) {
        return this.places
            .filter(p => p.id !== place.id && p.latitude)
            .map(p => ({ ...p, dist: this.distance(place, p) }))
            .sort((a, b) => a.dist - b.dist)
            .slice(0, limit);
    }
};

// Auto-load
DATA.load();
