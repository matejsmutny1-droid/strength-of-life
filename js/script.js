// Mobilné menu
const hamburger = document.getElementById('hamburger');
const navMenu = document.getElementById('nav-menu');

if (hamburger && navMenu) {
    const mobileNavigation = window.matchMedia('(max-width: 992px)');
    const setMenuOpen = (isOpen) => {
        hamburger.classList.toggle('open', isOpen);
        navMenu.classList.toggle('active', isOpen);
        hamburger.setAttribute('aria-expanded', String(isOpen));
        hamburger.setAttribute('aria-label', isOpen ? 'Zavrieť navigáciu' : 'Otvoriť navigáciu');
        navMenu.inert = mobileNavigation.matches && !isOpen;
        document.documentElement.classList.toggle('no-scroll', isOpen);
        document.body.classList.toggle('no-scroll', isOpen);
    };

    hamburger.setAttribute('aria-controls', navMenu.id);
    hamburger.setAttribute('aria-expanded', 'false');
    setMenuOpen(false);
    mobileNavigation.addEventListener('change', () => setMenuOpen(false));
    hamburger.addEventListener('click', () => {
        setMenuOpen(!navMenu.classList.contains('active'));
    });
    navMenu.addEventListener('click', (event) => {
        if (event.target.closest('a')) setMenuOpen(false);
    });
    document.addEventListener('keydown', (event) => {
        if (event.key === 'Escape' && navMenu.classList.contains('active')) {
            setMenuOpen(false);
            hamburger.focus();
        }
        if (event.key === 'Tab' && navMenu.classList.contains('active')) {
            const links = [...navMenu.querySelectorAll('a[href]')];
            if (!links.length) return;
            if (event.shiftKey && document.activeElement === hamburger) {
                event.preventDefault();
                links[links.length - 1].focus();
            } else if (!event.shiftKey && document.activeElement === links[links.length - 1]) {
                event.preventDefault();
                hamburger.focus();
            }
        }
    });
}

// Auto-skrytie hlavičky pri scrollovaní nadol
let lastScroll = 0;
const header = document.querySelector('.header');

window.addEventListener('scroll', () => {
    if (!header) return;
    const currentScroll = window.pageYOffset;

    if (currentScroll <= 0) {
        header.classList.remove('hide');
        lastScroll = currentScroll;
        return;
    }

    if (document.body.classList.contains('no-scroll')) return;

    if (currentScroll > lastScroll && !header.classList.contains('hide')) {
        // Scroll nadol - skryť hlavičku
        header.classList.add('hide');
    } else if (currentScroll < lastScroll && header.classList.contains('hide')) {
        // Scroll nahor - zobraziť hlavičku
        header.classList.remove('hide');
    }

    lastScroll = currentScroll;
});
document.addEventListener('DOMContentLoaded', () => {
    const offerName = new URLSearchParams(window.location.search).get('ponuka');
    const contactMessage = document.querySelector('#contactForm textarea[name="message"]');
    if (offerName && offerName.length <= 160 && contactMessage && !contactMessage.value) {
        contactMessage.value = `Dobrý deň, mám záujem o ponuku „${offerName}“. Prosím o bližšie informácie.`;
        const subject = document.querySelector('#contactForm input[name="subject"]');
        if (subject) subject.value = `StrengthofLife – záujem: ${offerName}`;
    }
    const loadMap = document.getElementById('load-map');
    const contactMap = document.getElementById('contact-map');
    if (loadMap && contactMap) {
        loadMap.addEventListener('click', () => {
            contactMap.src = contactMap.dataset.src;
            contactMap.hidden = false;
            document.getElementById('map-placeholder').hidden = true;
            contactMap.focus();
        });
    }
    const slider = document.getElementById('servicesSlider');
    const prevBtn = document.getElementById('slidePrev');
    const nextBtn = document.getElementById('slideNext');

    if (slider && prevBtn && nextBtn) {
        prevBtn.addEventListener('click', () => {
            slider.scrollBy({ left: -410, behavior: 'smooth' });
        });

        nextBtn.addEventListener('click', () => {
            slider.scrollBy({ left: 410, behavior: 'smooth' });
        });
    }
});
