/**
 * i18n — Bilingual toggle (EN/FR)
 */
const I18N = {
    _lang: localStorage.getItem('hp-lang') || 'en',
    
    get lang() { return this._lang; },
    
    set lang(l) {
        this._lang = l;
        localStorage.setItem('hp-lang', l);
        this.apply();
    },
    
    toggle() {
        this.lang = this._lang === 'en' ? 'fr' : 'en';
    },
    
    t(en, fr) {
        return this._lang === 'fr' && fr ? fr : en;
    },
    
    // Get bilingual field from a place object
    field(place, key) {
        if (this._lang === 'fr') {
            return place[key + '_fr'] || place[key] || '';
        }
        return place[key] || '';
    },
    
    apply() {
        const lang = this._lang;
        document.documentElement.lang = lang;
        
        // Update all elements with data-en/data-fr
        document.querySelectorAll('[data-en]').forEach(el => {
            const text = lang === 'fr' ? el.dataset.fr : el.dataset.en;
            if (text) el.textContent = text;
        });
        
        // Update placeholders
        document.querySelectorAll('[data-en-placeholder]').forEach(el => {
            el.placeholder = lang === 'fr' ? el.dataset.frPlaceholder : el.dataset.enPlaceholder;
        });
        
        // Update lang toggle button
        document.querySelectorAll('.lang-toggle').forEach(btn => {
            btn.querySelector('.lang-active').textContent = lang.toUpperCase();
            btn.querySelector('.lang-inactive').textContent = lang === 'en' ? 'FR' : 'EN';
        });
    },
    
    init() {
        this.apply();
        
        // Bind toggle buttons
        document.querySelectorAll('.lang-toggle, #langToggle').forEach(btn => {
            btn.addEventListener('click', () => {
                this.toggle();
                // Dispatch event for pages to react
                window.dispatchEvent(new CustomEvent('langChange', { detail: this._lang }));
            });
        });
    }
};

// Mobile menu
document.addEventListener('DOMContentLoaded', () => {
    const menuBtn = document.getElementById('mobileMenuBtn');
    const navLinks = document.querySelector('.nav-links');
    
    if (menuBtn && navLinks) {
        menuBtn.addEventListener('click', () => {
            navLinks.classList.toggle('mobile-open');
        });
    }
    
    // Navbar scroll behavior
    const navbar = document.getElementById('navbar');
    if (navbar && !navbar.classList.contains('navbar-solid')) {
        window.addEventListener('scroll', () => {
            navbar.classList.toggle('scrolled', window.scrollY > 50);
        });
    }
});
