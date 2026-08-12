// ─── SUPABASE CONNECTION ───
const SUPABASE_URL = "https://pesqwpvwvfqxwfrzktfb.supabase.co";
const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InBlc3F3cHZ3dmZxeHdmcnprdGZiIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODI2Mzk0OTQsImV4cCI6MjA5ODIxNTQ5NH0.OSSO6kiUNdMGrrq-dzVa_mNofkmkLe9NYmeztLB2euU";
const supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// ─── VEHICLE DATABASE (loaded live from Supabase) ───
let vehicles = [];

async function loadVehicles() {
    const { data, error } = await supabaseClient
        .from('vehicles')
        .select('*');

    if (error) {
        console.error('Error loading vehicles:', error);
        vehicles = [];
        return;
    }

    // Map Supabase column names (snake_case) to the names used in this script
    vehicles = data.map(v => ({
        id: v.id,
        name: v.name,
        price: v.price,
        image: v.image,
        year: v.year,
        kmDriven: v.km_driven,
        ownership: v.ownership,
        fuelType: v.fuel_type,
        mileage: v.mileage,
        dateAdded: v.date_added
    }));

    renderTrending();
}

// ─── RENDER TRENDING CARDS ───
// NOTE: clicking a trending card navigates to the full inventory list (list.html)
// rather than jumping straight to vehicle-detail.html. From list.html, clicking
// an individual vehicle then goes to vehicle-detail.html.
function renderTrending() {
    const grid = document.getElementById('trendingGrid');
    if (!grid) return;

    if (vehicles.length === 0) {
        grid.innerHTML = `<p style="font-family:'Jost',sans-serif;color:#888;padding:20px 0;">No vehicles found.</p>`;
        return;
    }

    // Show most recently added vehicles first (top 3)
    const trendingVehicles = [...vehicles]
        .sort((a, b) => new Date(b.dateAdded) - new Date(a.dateAdded))
        .slice(0, 3);

    grid.innerHTML = trendingVehicles.map((v) => {
        const i = vehicles.findIndex(veh => veh.id === v.id);
        return `
        <div class="vehicle-card">
            <div class="vehicle-img-wrap" onclick="window.location.href='list.html'" style="cursor:pointer;">
                <img src="${v.image}" alt="${v.name}">
                <button class="wish-btn" id="wish-${i}" onclick="event.stopPropagation(); toggleWish(${i})">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none"
                        stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06
                            a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78
                            1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/>
                    </svg>
                </button>
            </div>
            <div class="vehicle-info">
                <div class="vehicle-top-row">
                    <span class="vehicle-name">${v.name}</span>
                    <span class="vehicle-price">${v.price}</span>
                </div>
                <div class="vehicle-specs">
                    <div class="spec-item">
                        <span class="spec-label">YEAR</span>
                        <div class="spec-icon">
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none"
                                stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                                <rect x="3" y="4" width="18" height="18" rx="2" ry="2"/>
                                <line x1="16" y1="2" x2="16" y2="6"/>
                                <line x1="8" y1="2" x2="8" y2="6"/>
                                <line x1="3" y1="10" x2="21" y2="10"/>
                            </svg>
                        </div>
                        <span class="spec-value">${v.year}</span>
                    </div>
                    <div class="spec-item">
                        <span class="spec-label">KM DRIVEN</span>
                        <div class="spec-icon">
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none"
                                stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                                <path d="M3 12h18M3 6l9-3 9 3M3 18l9 3 9-3"/>
                            </svg>
                        </div>
                        <span class="spec-value">${v.kmDriven}</span>
                    </div>
                    <div class="spec-item">
                        <span class="spec-label">OWNERSHIP</span>
                        <div class="spec-icon">
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none"
                                stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                                <path d="M17 21v-2a4 4 0 0 0-4-4H5
                                    a4 4 0 0 0-4 4v2"/>
                                <circle cx="9" cy="7" r="4"/>
                                <path d="M23 21v-2a4 4 0 0 0-3-3.87"/>
                                <path d="M16 3.13a4 4 0 0 1 0 7.75"/>
                            </svg>
                        </div>
                        <span class="spec-value">${v.ownership}</span>
                    </div>
                </div>
                <button class="contact-btn" onclick="window.location.href='contact.html'">
                    Contact Us
                </button>
            </div>
        </div>
    `;
    }).join('');

    // After rendering: apply 3D tilt to dynamic cards
    grid.querySelectorAll('.vehicle-card').forEach((card, i) => {
        card.style.opacity = '0';
        card.style.transform = 'translateY(40px) scale(0.96)';
        card.style.transition = `opacity 0.6s ease ${i * 0.12}s, transform 0.6s cubic-bezier(0.25, 1, 0.5, 1) ${i * 0.12}s`;
        setTimeout(() => {
            card.style.opacity = '1';
            card.style.transform = 'translateY(0) scale(1)';
        }, 100 + i * 120);
    });
    // Re-init 3D tilt on freshly rendered cards
    if (typeof init3DCardTilt === 'function') init3DCardTilt();
}

function toggleWish(i) {
    const btn = document.getElementById(`wish-${i}`);
    btn.classList.toggle('active');

    let wishlist = JSON.parse(localStorage.getItem('kmWishlist') || '[]');
    const vehicle = vehicles[i];
    const exists = wishlist.findIndex(v => v.name === vehicle.name);

    if (exists === -1) {
        wishlist.push(vehicle);
    } else {
        wishlist.splice(exists, 1);
    }
    localStorage.setItem('kmWishlist', JSON.stringify(wishlist));
    syncTravelWishlistCount();
    syncShowcaseWishlistCount();
}

// ─── SEARCH ───
function toggleSearch() {
    const box = document.getElementById('searchBox');
    const mobileBar = document.getElementById('mobileSearchBar');

    if (window.innerWidth <= 768) {
        mobileBar.classList.toggle('open');
        if (mobileBar.classList.contains('open')) {
            document.getElementById('mobileSearchInput').focus();
        }
    } else {
        box.classList.toggle('active');
        if (box.classList.contains('active')) {
            box.focus();
        } else {
            box.value = '';
            document.getElementById('searchClear').classList.remove('visible');
        }
    }
}

function clearSearch(inputId, clearId) {
    const input = document.getElementById(inputId);
    const clearBtn = document.getElementById(clearId);
    input.value = '';
    clearBtn.classList.remove('visible');
    input.focus();
    if (inputId === 'searchBox') input.classList.remove('active');
}

function handleSearchKey(event, inputId) {
    const input = document.getElementById(inputId);
    const clearId = inputId === 'searchBox' ? 'searchClear' : 'mobileSearchClear';
    const clearBtn = document.getElementById(clearId);
    if (input.value.trim().length > 0) {
        clearBtn.classList.add('visible');
    } else {
        clearBtn.classList.remove('visible');
    }
    if (event.key === 'Enter' && input.value.trim() !== '') {
        const query = encodeURIComponent(input.value.trim());
        window.location.href = `list.html?search=${query}`;
    }
}

// ─── MENU ───
function toggleMenu() {
    const menu = document.getElementById('mobileMenu');
    const overlay = document.getElementById('mobileOverlay');
    menu.classList.toggle('open');
    overlay.classList.toggle('open');
    document.body.style.overflow = menu.classList.contains('open') ? 'hidden' : '';
}

function toggleMobileCategory() {
    const dropdown = document.getElementById('mobileCatDropdown');
    const chevron = document.getElementById('mobileCat');
    dropdown.classList.toggle('open');
    chevron.classList.toggle('rotated');
}

// ─── INIT ───
document.addEventListener('DOMContentLoaded', loadVehicles);

// ─── FLOATING ACTION BUTTON ───
// Clicking the main button lists out the Instagram / WhatsApp / Wishlist icons
// (via the .fab-container.open CSS transitions already in style.css) and
// clicking any of them navigates out as normal.
function toggleFab() {
    document.getElementById('fabContainer').classList.toggle('open');
}

// ─── FAB MAIN ICON + COLOR CYCLER ───
// Every 3 seconds, swap both the icon AND the background color shown inside
// the central FAB button — plus/black, Instagram gradient, WhatsApp green,
// Wishlist red — looping forever, so it's a clearer visual hint of what's
// inside before the user clicks. This only changes what's drawn inside
// .fab-main; toggleFab() above still controls opening/closing the
// surrounding fab-items exactly as before.
const FAB_MAIN_STATES = [
    // 1. Plus (default)
    {
        bg: '#111',
        icon: `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <line x1="12" y1="5" x2="12" y2="19"/>
            <line x1="5" y1="12" x2="19" y2="12"/>
        </svg>`
    },
    // 2. Instagram
    {
        bg: 'linear-gradient(135deg, #f09433, #e6683c, #dc2743, #cc2366, #bc1888)',
        icon: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <rect x="2" y="2" width="20" height="20" rx="5" ry="5"/>
            <circle cx="12" cy="12" r="4"/>
            <circle cx="17.5" cy="6.5" r="1" fill="#fff" stroke="none"/>
        </svg>`
    },
    // 3. WhatsApp
    {
        bg: '#25d366',
        icon: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7
                8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8
                8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5
                a8.48 8.48 0 0 1 8 8v.5z"/>
        </svg>`
    },
    // 4. Wishlist heart
    {
        bg: '#e74c3c',
        icon: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06
                a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78
                1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/>
        </svg>`
    }
];

function startFabIconCycle() {
    const btn = document.querySelector('.fab-main');
    if (!btn) return; // page has no FAB (or FAB not loaded yet)

    btn.style.transition = 'background 0.4s ease';

    let stateIndex = 0;
    setInterval(() => {
        stateIndex = (stateIndex + 1) % FAB_MAIN_STATES.length;
        const state = FAB_MAIN_STATES[stateIndex];
        btn.style.background = state.bg;
        btn.innerHTML = state.icon;
    }, 3000);
}

document.addEventListener('DOMContentLoaded', startFabIconCycle);

// ─── REVIEW SLIDER ───
// Cards slide right-to-left (translateX becomes more negative as the track
// advances) and every card that becomes visible after a shift gets a fresh
// fade-in + pop animation via the .pop-in class (see @keyframes reviewFadeInPop
// in style.css).
let reviewIndex = 0;

function triggerReviewPop() {
    const track = document.getElementById('reviewsTrack');
    if (!track) return;
    const cards = track.querySelectorAll('.review-card');
    cards.forEach(c => {
        c.classList.remove('pop-in');
        void c.offsetWidth; // force reflow so the animation restarts every time
        c.classList.add('pop-in');
    });
}

function slideReview(dir) {
    const track = document.getElementById('reviewsTrack');
    if (!track) return;
    const cards = track.querySelectorAll('.review-card');
    const total = cards.length;
    const visible = window.innerWidth <= 768 ? 1 : 3;
    const max = Math.max(0, total - visible);

    reviewIndex = Math.max(0, Math.min(reviewIndex + dir, max));

    const cardWidth = cards[0].offsetWidth + 20;
    track.style.transform = `translateX(-${reviewIndex * cardWidth}px)`;
    triggerReviewPop();
}

// Auto-slide every 4 seconds, right to left, looping back to the start
setInterval(() => {
    const track = document.getElementById('reviewsTrack');
    if (!track) return;
    const cards = track.querySelectorAll('.review-card');
    if (!cards.length) return;
    const visible = window.innerWidth <= 768 ? 1 : 3;
    const max = Math.max(0, cards.length - visible);
    reviewIndex = reviewIndex >= max ? 0 : reviewIndex + 1;
    const cardWidth = cards[0].offsetWidth + 20;
    track.style.transform = `translateX(-${reviewIndex * cardWidth}px)`;
    triggerReviewPop();
}, 4000);

// Fire once on load so the first set of cards fades/pops in immediately
document.addEventListener('DOMContentLoaded', triggerReviewPop);

// ─── EXPERIENCE SECTION — ANIMATED STAT COUNTERS ───
// When the stats section scrolls into view, each number counts up smoothly
// from 0 to its data-target value. Uses IntersectionObserver for efficiency.
let countersAnimated = false;

function animateCounters() {
    if (countersAnimated) return;
    countersAnimated = true;

    const counters = document.querySelectorAll('.travel-stat-number');
    counters.forEach(counter => {
        const target = parseInt(counter.getAttribute('data-target'), 10);
        const duration = 2000; // 2 seconds
        const steps = 60;
        const stepTime = duration / steps;
        let current = 0;
        const increment = target / steps;

        const timer = setInterval(() => {
            current += increment;
            if (current >= target) {
                counter.textContent = target.toLocaleString();
                clearInterval(timer);
            } else {
                counter.textContent = Math.floor(current).toLocaleString();
            }
        }, stepTime);
    });
}

// Observe the experience section and trigger counters when it enters the viewport
function initCounterObserver() {
    const section = document.getElementById('experienceSection');
    if (!section) return;

    // If IntersectionObserver is not supported, animate immediately
    if (!('IntersectionObserver' in window)) {
        animateCounters();
        return;
    }

    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                animateCounters();
                observer.unobserve(section);
            }
        });
    }, { threshold: 0.3 });

    observer.observe(section);
}

document.addEventListener('DOMContentLoaded', initCounterObserver);

function syncTravelWishlistCount() {
    const countEl = document.getElementById('travelWishCount');
    if (!countEl) return;
    const wishlist = JSON.parse(localStorage.getItem('kmWishlist') || '[]');
    countEl.textContent = wishlist.length;
}

function syncShowcaseWishlistCount() {
    const countEl = document.getElementById('showcaseWishCount');
    if (!countEl) return;
    const wishlist = JSON.parse(localStorage.getItem('kmWishlist') || '[]');
    countEl.textContent = wishlist.length;
}

// ─── SCROLL-DRIVEN 3D FRAME PLAYER ───
const totalFrames = 300;
const framesArray = [];
let framesPreloaded = false;

function initScrollFramePlayer() {
    const canvas = document.getElementById('scrollCanvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const loaderEl = document.getElementById('canvasLoader');
    const percentEl = document.getElementById('loadingPercent');

    // Preload images with instant initial reveal (<1.5 sec)
    let loadedCount = 0;
    const minInitialBatch = 10; // Unblock UI as soon as first 10 frames are ready!
    let UIUnblocked = false;

    function unblockUI() {
        if (UIUnblocked) return;
        UIUnblocked = true;
        if (loaderEl) {
            loaderEl.style.opacity = '0';
            setTimeout(() => { loaderEl.style.display = 'none'; }, 400);
        }
        const firstGood = framesArray.find(f => f && f.complete && f.naturalWidth > 0);
        if (firstGood) {
            canvas.width = firstGood.naturalWidth || 1280;
            canvas.height = firstGood.naturalHeight || 720;
            drawFrame(0);
        }
    }

    for (let i = 1; i <= totalFrames; i++) {
        const img = new Image();
        const numStr = String(i).padStart(3, '0');
        img.src = `images/frames/ezgif-frame-${numStr}.png`;
        img.onload = () => {
            loadedCount++;
            if (percentEl) percentEl.textContent = Math.min(100, Math.round((loadedCount / minInitialBatch) * 100));
            if (loadedCount >= minInitialBatch) {
                unblockUI();
            }
            if (loadedCount === totalFrames) {
                framesPreloaded = true;
            }
        };
        img.onerror = () => {
            loadedCount++;
            if (loadedCount >= minInitialBatch) {
                unblockUI();
            }
        };
        framesArray.push(img);
    }

    // Safety fallback: if network is super slow, reveal UI after 1.8 seconds max
    setTimeout(() => { unblockUI(); }, 1800);

    function drawFrame(index) {
        let img = framesArray[index];
        if (!img || !img.complete || img.naturalWidth === 0) {
            // Find nearest loaded frame for zero-lag smooth fallback
            for (let offset = 1; offset < 30; offset++) {
                if (framesArray[index - offset] && framesArray[index - offset].complete && framesArray[index - offset].naturalWidth > 0) {
                    img = framesArray[index - offset];
                    break;
                }
                if (framesArray[index + offset] && framesArray[index + offset].complete && framesArray[index + offset].naturalWidth > 0) {
                    img = framesArray[index + offset];
                    break;
                }
            }
        }
        if (!img || !img.complete || img.naturalWidth === 0) return;
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    }

    const pointCards = document.querySelectorAll('.review-point-card');
    const mobileNodes = document.querySelectorAll('.mobile-step-node');

    let lastActiveIndex = -1;

    function updatePointHighlight(prog) {
        if (!pointCards || pointCards.length === 0) return;
        let activeIndex = Math.min(pointCards.length - 1, Math.floor(prog * pointCards.length));

        if (activeIndex !== lastActiveIndex) {
            lastActiveIndex = activeIndex;
            pointCards.forEach((card, idx) => {
                if (idx === activeIndex) {
                    card.classList.add('active');
                } else {
                    card.classList.remove('active');
                }
            });

            if (mobileNodes && mobileNodes.length > 0) {
                mobileNodes.forEach((node, idx) => {
                    if (idx === activeIndex) {
                        node.classList.add('active');
                    } else {
                        node.classList.remove('active');
                    }
                });
            }
        }
    }

    function jumpToStep(idx, total) {
        const parent = document.getElementById('scrollShowcaseSec');
        if (!parent) return;
        const targetRatio = idx / Math.max(1, (total - 1));
        const parentTop = parent.offsetTop;
        const scrollableDistance = parent.offsetHeight - window.innerHeight;
        const targetScrollY = parentTop + (targetRatio * scrollableDistance);
        window.scrollTo({ top: targetScrollY, behavior: 'smooth' });
    }

    // Allow clicking points to jump scroll position
    pointCards.forEach((card, idx) => {
        card.addEventListener('click', () => jumpToStep(idx, pointCards.length));
    });

    mobileNodes.forEach((node, idx) => {
        node.addEventListener('click', () => jumpToStep(idx, mobileNodes.length));
    });

    let targetProgress = 0;
    let currentProgress = 0;
    let animationFrameId = null;
    let lastTimestamp = 0;

    // Apple-Grade Delta-Time Exponential Smoothing Lerp (60Hz & 120Hz ProMotion Calibrated)
    function updateAnimationLoop(timestamp) {
        if (!timestamp) timestamp = performance.now();
        if (!lastTimestamp) lastTimestamp = timestamp;

        const dt = Math.min((timestamp - lastTimestamp) / 1000, 0.05);
        lastTimestamp = timestamp;

        const diff = targetProgress - currentProgress;

        if (Math.abs(diff) < 0.00005) {
            currentProgress = targetProgress;
            const frameIndex = Math.min(totalFrames - 1, Math.max(0, Math.round(currentProgress * (totalFrames - 1))));
            drawFrame(frameIndex);
            updatePointHighlight(currentProgress);
            animationFrameId = null;
            lastTimestamp = 0;
            return;
        }

        // Exponential smoothing factor tuned for Apple-like buttery glide physics
        const lerpFactor = 1 - Math.exp(-22 * dt);
        currentProgress += diff * lerpFactor;

        const frameIndex = Math.min(totalFrames - 1, Math.max(0, Math.round(currentProgress * (totalFrames - 1))));
        drawFrame(frameIndex);
        updatePointHighlight(currentProgress);

        animationFrameId = requestAnimationFrame(updateAnimationLoop);
    }

    function calculateScrollProgress() {
        const parent = document.getElementById('scrollShowcaseSec');
        if (!parent) return;

        const rect = parent.getBoundingClientRect();
        const viewportHeight = window.innerHeight;

        const scrollableDistance = rect.height - viewportHeight;
        if (scrollableDistance <= 0) return;

        let progress = -rect.top / scrollableDistance;
        targetProgress = Math.max(0, Math.min(1, progress));

        if (!animationFrameId) {
            lastTimestamp = performance.now();
            animationFrameId = requestAnimationFrame(updateAnimationLoop);
        }
    }

    // Passive, hardware-accelerated scroll and touch movement listeners
    window.addEventListener('scroll', calculateScrollProgress, { passive: true });
    window.addEventListener('touchmove', calculateScrollProgress, { passive: true });
    window.addEventListener('resize', calculateScrollProgress, { passive: true });
}

document.addEventListener('DOMContentLoaded', initScrollFramePlayer);


// ─── SEND MAIL ───
async function sendMail(e) {
    e.preventDefault();
    const email = document.getElementById('footerEmail').value.trim();
    const msg = document.getElementById('footerMsg');

    const emailPattern = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;

    if (!emailPattern.test(email)) {
        msg.style.color = '#e74c3c';
        msg.textContent = 'Please enter a valid email address (e.g. user@domain.com).';
        return;
    }

    try {
        if (window.supabase && typeof window.supabase.createClient === 'function') {
            const SUPABASE_URL = "https://pesqwpvwvfqxwfrzktfb.supabase.co";
            const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InBlc3F3cHZ3dmZxeHdmcnprdGZiIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODI2Mzk0OTQsImV4cCI6MjA5ODIxNTQ5NH0.OSSO6kiUNdMGrrq-dzVa_mNofkmkLe9NYmeztLB2euU";
            const supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
            await supabaseClient.from('enquiries').insert([{
                name: 'Newsletter Subscriber', email: email, message: 'Newsletter subscription request', created_at: new Date().toISOString()
            }]);
        }
    } catch (err) {
        console.warn('Newsletter log fallback:', err);
    }

    msg.style.color = '#4caf50';
    msg.textContent = 'Thank you for subscribing to King Motors updates!';
    document.getElementById('footerEmail').value = '';

    setTimeout(() => { msg.textContent = ''; }, 6000);
}

/* ==========================================================================
   MULTI-VEHICLE TOONHUB 3D DEPTH CAROUSEL ENGINE ("ANTI-G" EDITION)
   Vehicles: Yamaha R15 V4, Royal Enfield GT 650, Ather 450X, Himalayan 450
   ========================================================================== */

const CAROUSEL_VEHICLES = [
    {
        ghost: 'R15 V4',
        bg: '#EFF6FF',
        hp: '18.4 HP',
        cc: '155 cc',
        torque: '14.2 Nm',
        desc: 'Super Sports DNA | Variable Valve Actuation | Quick Shifter | Traction Control | Delta Box Frame',
        title: 'YAMAHA R15 V4 FIGURINE',
        img: 'images/r15 2.png'
    },
    {
        ghost: 'GT 650',
        bg: '#FFF7ED',
        hp: '47 HP',
        cc: '648 cc',
        torque: '52 Nm',
        desc: 'Café Racer Twin | 648cc Parallel Twin | Slipper Clutch | Dual-Channel ABS | Classic British Pedigree',
        title: 'CONTINENTAL GT 650 FIGURINE',
        img: 'images/gt650.png'
    },
    {
        ghost: 'ATHER 450X',
        bg: '#F0FDF4',
        hp: '6.4 kW',
        cc: 'Electric',
        torque: '26 Nm',
        desc: 'Smart EV | 0–40 km/h in 3.3s | Warp Mode | 5" Touchscreen | Fast-Charge in 90 min',
        title: 'ATHER 450X FIGURINE',
        img: 'images/ather.png'
    },
    {
        ghost: 'HIMALAYAN',
        bg: '#FFF8F0',
        hp: '40 HP',
        cc: '452 cc',
        torque: '40 Nm',
        desc: 'Sherpa 450 Engine | Ride-by-Wire | DOHC Liquid Cooled | Showa USD Forks | 230mm Ground Clearance',
        title: 'HIMALAYAN 450 FIGURINE',
        img: 'images/himalayan.png'
    }
];

function initToonhubCarousel() {
    const heroSection = document.getElementById('toonhubHero');
    const carouselEl = document.getElementById('toonhubCarousel');
    const prevBtn = document.getElementById('prevBtn');
    const nextBtn = document.getElementById('nextBtn');
    const ghostText = document.getElementById('ghostText');
    const hudHp = document.getElementById('hudHp');
    const hudCc = document.getElementById('hudCc');
    const hudTorque = document.getElementById('hudTorque');
    const controlsTitle = document.querySelector('.controls-title');
    const controlsDesc = document.querySelector('.controls-desc');

    if (!heroSection || !carouselEl) return;

    const n = CAROUSEL_VEHICLES.length;
    let activeIndex = 0;
    let isAnimating = false;

    // Build carousel items from data
    carouselEl.innerHTML = CAROUSEL_VEHICLES.map((v, i) => `
        <div class="carousel-item" data-idx="${i}" data-role="${i === 0 ? 'center' : i === 1 ? 'right' : i === n - 1 ? 'left' : 'back'}">
            <div class="item-img-wrapper">
                <img src="${v.img}" alt="${v.title}" onerror="this.style.opacity='0.3'">
            </div>
        </div>
    `).join('');

    const items = carouselEl.querySelectorAll('.carousel-item');

    function updateCarousel(animate = true) {
        const centerIdx = activeIndex;
        const rightIdx = (activeIndex + 1) % n;
        const backIdx = (activeIndex + 2) % n;
        const leftIdx = (activeIndex + 3) % n;

        items.forEach((item, idx) => {
            if (idx === centerIdx) item.setAttribute('data-role', 'center');
            else if (idx === rightIdx) item.setAttribute('data-role', 'right');
            else if (idx === backIdx) item.setAttribute('data-role', 'back');
            else if (idx === leftIdx) item.setAttribute('data-role', 'left');
            else item.setAttribute('data-role', 'back');
        });

        const v = CAROUSEL_VEHICLES[centerIdx];

        // Update background tint with smooth transition
        if (heroSection) heroSection.style.backgroundColor = v.bg;

        // Update Ghost text with slide-out/in transition
        if (ghostText) {
            ghostText.style.transform = 'translateY(-30px)';
            ghostText.style.opacity = '0';
            setTimeout(() => {
                ghostText.textContent = v.ghost;
                ghostText.style.transform = 'translateY(0)';
                ghostText.style.opacity = '1';
            }, 200);
        }

        if (hudHp) animateHudVal(hudHp, v.hp);
        if (hudCc) animateHudVal(hudCc, v.cc);
        if (hudTorque) animateHudVal(hudTorque, v.torque);

        // Update title and description
        if (controlsTitle) {
            controlsTitle.style.opacity = '0';
            controlsTitle.style.transform = 'translateY(10px)';
            setTimeout(() => {
                controlsTitle.textContent = v.title;
                controlsTitle.style.opacity = '1';
                controlsTitle.style.transform = 'translateY(0)';
            }, 200);
        }
        if (controlsDesc) {
            controlsDesc.style.opacity = '0';
            setTimeout(() => {
                controlsDesc.textContent = v.desc;
                controlsDesc.style.opacity = '1';
            }, 250);
        }
    }

    function animateHudVal(el, newVal) {
        el.style.transform = 'scale(0.7)';
        el.style.opacity = '0';
        setTimeout(() => {
            el.textContent = newVal;
            el.style.transform = 'scale(1)';
            el.style.opacity = '1';
        }, 180);
        el.style.transition = 'transform 250ms cubic-bezier(0.34,1.56,0.64,1), opacity 250ms ease';
    }

    function navigate(dir) {
        if (isAnimating) return;
        isAnimating = true;

        // Quick punch scale on arrows
        const btn = dir === 'next' ? nextBtn : prevBtn;
        if (btn) {
            btn.style.transform = 'scale(0.88) rotate(5deg)';
            setTimeout(() => { btn.style.transform = ''; }, 250);
        }

        if (dir === 'next') {
            activeIndex = (activeIndex + 1) % n;
        } else {
            activeIndex = (activeIndex - 1 + n) % n;
        }

        updateCarousel();
        setTimeout(() => { isAnimating = false; }, 680);
    }

    if (prevBtn) prevBtn.addEventListener('click', () => navigate('prev'));
    if (nextBtn) nextBtn.addEventListener('click', () => navigate('next'));

    // Touch / swipe support
    let touchStartX = 0;
    heroSection.addEventListener('touchstart', e => { touchStartX = e.touches[0].clientX; }, { passive: true });
    heroSection.addEventListener('touchend', e => {
        const dx = e.changedTouches[0].clientX - touchStartX;
        if (Math.abs(dx) > 50) navigate(dx < 0 ? 'next' : 'prev');
    });

    // Keyboard navigation
    document.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowLeft') navigate('prev');
        if (e.key === 'ArrowRight') navigate('next');
    });

    // Auto-rotate every 5 seconds
    let autoRotate = setInterval(() => navigate('next'), 5000);
    heroSection.addEventListener('mouseenter', () => clearInterval(autoRotate));
    heroSection.addEventListener('mouseleave', () => { autoRotate = setInterval(() => navigate('next'), 5000); });

    // Initial render
    updateCarousel(false);
}

/* ==========================================================================
   INTERACTIVE EXPLODED COMPONENT BREAKDOWN
   ========================================================================== */
function initExplodedSection() {
    const container = document.getElementById('canvas3dContainer');
    const slider = document.getElementById('explodeSlider');
    const pins = document.querySelectorAll('.hud-pin');

    if (!container || !slider) return;

    // ─── 1. THREE.JS INITIALIZATION ───
    const width = container.clientWidth;
    const height = container.clientHeight;

    const scene = new THREE.Scene();

    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 100);
    camera.position.set(6, 3, 9);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    container.appendChild(renderer.domElement);

    // Controls
    const controls = new THREE.OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;
    controls.maxPolarAngle = Math.PI / 2 - 0.05; // don't go below ground
    controls.minDistance = 4;
    controls.maxDistance = 15;
    controls.enableZoom = true;

    // ─── 2. LIGHTING ───
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
    scene.add(ambientLight);

    const dirLight1 = new THREE.DirectionalLight(0xffffff, 0.8);
    dirLight1.position.set(5, 8, 5);
    dirLight1.castShadow = true;
    scene.add(dirLight1);

    const dirLight2 = new THREE.DirectionalLight(0xa5f3fc, 0.4); // subtle cyan fill
    dirLight2.position.set(-5, 3, -5);
    scene.add(dirLight2);

    const pointLight = new THREE.PointLight(0x10b981, 0.6, 10); // green engine glow
    pointLight.position.set(0, 0, 0);
    scene.add(pointLight);

    // ─── 3. MATERIALS ───
    const chromeMat = new THREE.MeshStandardMaterial({
        color: 0xcccccc,
        metalness: 0.9,
        roughness: 0.1,
        name: 'chrome'
    });

    const darkMetalMat = new THREE.MeshStandardMaterial({
        color: 0x22252a,
        metalness: 0.8,
        roughness: 0.4,
        name: 'darkMetal'
    });

    const frameMat = new THREE.MeshStandardMaterial({
        color: 0xd1d5db, // Retro light silver/cream
        metalness: 0.8,
        roughness: 0.2,
        name: 'frame'
    });

    const tyreMat = new THREE.MeshStandardMaterial({
        color: 0x15171c,
        metalness: 0.1,
        roughness: 0.8,
        name: 'tyre'
    });

    const paintMat = new THREE.MeshPhysicalMaterial({
        color: 0xdd4b3e, // Retro Red
        metalness: 0.85,
        roughness: 0.15,
        clearcoat: 1.0,
        clearcoatRoughness: 0.1,
        name: 'paint'
    });

    // Materials map for pin hovers
    const matsMap = {
        'pin-engine': darkMetalMat,
        'pin-frame': frameMat,
        'pin-forks': chromeMat,
        'pin-tank': paintMat,
        'pin-exhaust': chromeMat,
        'pin-wheels': tyreMat
    };

    // ─── 4. MODEL CONSTRUCTION (High-Tech Procedural Bike - Fully Packed) ───
    const bikeGroup = new THREE.Group();
    scene.add(bikeGroup);

    // Frame Group (Stationary backbone)
    const frameGroup = new THREE.Group();
    bikeGroup.add(frameGroup);

    // Main Trellis Frame Tubes
    const trellisMat = frameMat;
    
    // Front steering headstock node
    const headstockGeom = new THREE.CylinderGeometry(0.06, 0.06, 0.35, 16);
    const headstock = new THREE.Mesh(headstockGeom, darkMetalMat);
    headstock.position.set(0.45, 1.05, 0);
    headstock.rotation.z = -0.47;
    frameGroup.add(headstock);

    // Double spar trellis diagonal tubes (Headstock down to engine & swingarm pivot)
    const mainTubeGeom = new THREE.CylinderGeometry(0.038, 0.038, 1.45, 10);
    const tube1 = new THREE.Mesh(mainTubeGeom, trellisMat);
    tube1.rotation.z = 0.52;
    tube1.position.set(-0.05, 0.55, 0.12);
    frameGroup.add(tube1);

    const tube1R = tube1.clone();
    tube1R.position.z = -0.12;
    frameGroup.add(tube1R);

    // Cross-connecting trellis struts
    for (let c = 0; c < 3; c++) {
        const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.55, 8), trellisMat);
        strut.rotation.z = -0.75;
        strut.position.set(-0.2 + (c * 0.25), 0.75 - (c * 0.2), 0.12);
        frameGroup.add(strut);

        const strutR = strut.clone();
        strutR.position.z = -0.12;
        frameGroup.add(strutR);
    }

    // Top Spine Frame Tube under tank
    const topSpine = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 1.2, 10), trellisMat);
    topSpine.rotation.z = Math.PI / 2;
    topSpine.position.set(-0.15, 0.88, 0);
    frameGroup.add(topSpine);

    // Engine bottom cradle loop tubes
    const cradleGeom = new THREE.CylinderGeometry(0.035, 0.035, 1.3, 8);
    const cradleL = new THREE.Mesh(cradleGeom, trellisMat);
    cradleL.rotation.z = Math.PI / 2;
    cradleL.position.set(-0.15, -0.4, 0.16);
    frameGroup.add(cradleL);

    const cradleR = cradleL.clone();
    cradleR.position.z = -0.16;
    frameGroup.add(cradleR);

    // Rear Subframe Rails (near seat — lowered -0.2)
    const subframeGeom = new THREE.CylinderGeometry(0.035, 0.035, 1.2, 8);
    const subframeL = new THREE.Mesh(subframeGeom, trellisMat);
    subframeL.rotation.z = Math.PI / 6;
    subframeL.position.set(-1.15, 0.45, 0.12);
    frameGroup.add(subframeL);

    const subframeR = subframeL.clone();
    subframeR.position.z = -0.12;
    frameGroup.add(subframeR);


    // ─── ENGINE GROUP (Sherpa 450 DOHC) ───
    const engineGroup = new THREE.Group();
    bikeGroup.add(engineGroup);

    // Main Engine Block Base
    const engineBlockGeom = new THREE.BoxGeometry(0.68, 0.6, 0.44);
    const engineBlock = new THREE.Mesh(engineBlockGeom, darkMetalMat);
    engineBlock.position.set(-0.05, -0.1, 0);
    engineGroup.add(engineBlock);

    // Cylinder Barrel & Head
    const cylHead = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.45, 16), darkMetalMat);
    cylHead.position.set(0.08, 0.28, 0);
    cylHead.rotation.z = -0.12; // forward slanted DOHC cylinder
    engineGroup.add(cylHead);

    // Horizontal Cooling Fins on Cylinder
    for (let i = 0; i < 6; i++) {
        const fin = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.025, 16), darkMetalMat);
        fin.position.set(0.08 + (i * 0.02), 0.15 + (i * 0.05), 0);
        fin.rotation.z = -0.12;
        engineGroup.add(fin);
    }

    // Chrome Crankcase Side Covers (Left & Right)
    const casingGeom = new THREE.CylinderGeometry(0.22, 0.22, 0.12, 20);
    const casingL = new THREE.Mesh(casingGeom, chromeMat);
    casingL.rotation.x = Math.PI / 2;
    casingL.position.set(-0.1, -0.1, 0.24);
    engineGroup.add(casingL);

    const casingR = casingL.clone();
    casingR.position.z = -0.24;
    engineGroup.add(casingR);

    // Circular Air Cleaner Pod
    const airCleaner = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.06, 20), chromeMat);
    airCleaner.rotation.x = Math.PI / 2;
    airCleaner.position.set(0.05, 0.15, 0.25);
    engineGroup.add(airCleaner);


    // ─── FORKS & FRONT END GROUP (Showa USD Forks) ───
    const forksGroup = new THREE.Group();
    bikeGroup.add(forksGroup);

    // Outer Gold/Chrome Inverted Fork Sleeves (USD)
    const upperForkGeom = new THREE.CylinderGeometry(0.055, 0.055, 1.0, 16);
    const upperForkL = new THREE.Mesh(upperForkGeom, chromeMat);
    upperForkL.position.set(0.65, 0.85, 0.16);
    upperForkL.rotation.z = -0.47;
    forksGroup.add(upperForkL);

    const upperForkR = upperForkL.clone();
    upperForkR.position.z = -0.16;
    forksGroup.add(upperForkR);

    // Inner Stanchion Tubes down to axle hub
    const lowerForkGeom = new THREE.CylinderGeometry(0.042, 0.042, 1.1, 16);
    const lowerForkL = new THREE.Mesh(lowerForkGeom, chromeMat);
    lowerForkL.position.set(1.02, 0.05, 0.16);
    lowerForkL.rotation.z = -0.47;
    forksGroup.add(lowerForkL);

    const lowerForkR = lowerForkL.clone();
    lowerForkR.position.z = -0.16;
    forksGroup.add(lowerForkR);

    // Triple Clamps (Top & Bottom Yokes)
    const yokeGeom = new THREE.BoxGeometry(0.14, 0.06, 0.42);
    const topYoke = new THREE.Mesh(yokeGeom, darkMetalMat);
    topYoke.position.set(0.48, 1.18, 0);
    topYoke.rotation.z = -0.47;
    forksGroup.add(topYoke);

    const bottomYoke = topYoke.clone();
    bottomYoke.position.set(0.65, 0.85, 0);
    forksGroup.add(bottomYoke);

    // Handlebars & Grips
    const baseBar = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.32, 10), chromeMat);
    baseBar.rotation.x = Math.PI / 2;
    baseBar.position.set(0.82, 1.3, 0);
    forksGroup.add(baseBar);

    const handlebarL = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.65, 10), chromeMat);
    handlebarL.position.set(0.7, 1.48, 0.22);
    handlebarL.rotation.z = -Math.PI / 10;
    handlebarL.rotation.x = Math.PI / 6;
    forksGroup.add(handlebarL);

    const handlebarR = handlebarL.clone();
    handlebarR.position.z = -0.22;
    handlebarR.rotation.x = -Math.PI / 6;
    forksGroup.add(handlebarR);

    // Rubber Hand Grips
    const gripL = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.2, 12), darkMetalMat);
    gripL.position.set(0.6, 1.6, 0.38);
    gripL.rotation.z = Math.PI / 2.2;
    forksGroup.add(gripL);

    const gripR = gripL.clone();
    gripR.position.z = -0.38;
    forksGroup.add(gripR);

    // Mirrors (aligned with handlebars)
    const mirrorStemL = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.3, 8), chromeMat);
    mirrorStemL.position.set(0.72, 1.76, 0.38);
    mirrorStemL.rotation.x = Math.PI / 4;
    forksGroup.add(mirrorStemL);

    const mirrorShellL = new THREE.Mesh(new THREE.SphereGeometry(0.085, 12, 12), paintMat);
    mirrorShellL.position.set(0.72, 1.9, 0.46);
    mirrorShellL.scale.set(1.2, 1.2, 0.4);
    forksGroup.add(mirrorShellL);

    const mirrorStemR = mirrorStemL.clone();
    mirrorStemR.position.z = -0.38;
    mirrorStemR.rotation.x = -Math.PI / 4;
    forksGroup.add(mirrorStemR);

    const mirrorShellR = mirrorShellL.clone();
    mirrorShellR.position.z = -0.46;
    forksGroup.add(mirrorShellR);

    // Speedometer Digital Meter Dial
    const speedo = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.04, 16), darkMetalMat);
    speedo.rotation.x = Math.PI / 4;
    speedo.position.set(0.88, 1.35, 0);
    forksGroup.add(speedo);

    // Headlight & Bezel Assembly — moved forward +0.2 and upward +0.2
    const headlightGroup = new THREE.Group();
    forksGroup.add(headlightGroup);

    const headlightShell = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.16, 20), paintMat);
    headlightShell.rotation.x = Math.PI / 2;
    headlightShell.rotation.z = Math.PI / 2;
    headlightShell.position.set(1.05, 1.25, 0);
    headlightGroup.add(headlightShell);

    const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.02, 20), new THREE.MeshBasicMaterial({ color: 0xfff3a1 }));
    lens.rotation.x = Math.PI / 2;
    lens.rotation.z = Math.PI / 2;
    lens.position.set(1.13, 1.25, 0);
    headlightGroup.add(lens);

    // Turn Signals
    const orangeMat = new THREE.MeshBasicMaterial({ color: 0xffa406 });
    const indicatorL = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.14, 8), orangeMat);
    indicatorL.rotation.x = Math.PI / 2;
    indicatorL.position.set(0.98, 1.25, 0.32);
    headlightGroup.add(indicatorL);

    const indicatorR = indicatorL.clone();
    indicatorR.position.z = -0.32;
    headlightGroup.add(indicatorR);


    // ─── FUEL TANK GROUP (17L Fuel Tank) ───
    const tankGroup = new THREE.Group();
    bikeGroup.add(tankGroup);

    const tankMesh = new THREE.Mesh(new THREE.SphereGeometry(0.52, 32, 20), paintMat);
    tankMesh.scale.set(1.45, 0.85, 0.92);
    tankMesh.position.set(-0.15, 1.12, 0);
    tankGroup.add(tankMesh);

    // Chrome Fuel Cap
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.03, 16), chromeMat);
    cap.position.set(0.05, 1.52, 0.08);
    tankGroup.add(cap);


    // ─── SEAT & BODY PANELS GROUP (Detailed Contoured Seat) ───
    const seatGroup = new THREE.Group();
    bikeGroup.add(seatGroup);

    // Seat base / subframe pan
    const seatBase = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.06, 0.46), darkMetalMat);
    seatBase.rotation.z = -Math.PI / 20;
    seatBase.position.set(-1.02, 0.90, 0);
    seatGroup.add(seatBase);

    // Seat foam cushion material (dark leathery look)
    const seatFoamMat = new THREE.MeshStandardMaterial({
        color: 0x1a1a1a,
        roughness: 0.95,
        metalness: 0.0
    });

    // Rider seat cushion — contoured saddle shape
    const riderCushion = new THREE.Mesh(new THREE.SphereGeometry(0.36, 24, 12), seatFoamMat);
    riderCushion.scale.set(1.05, 0.28, 0.65);
    riderCushion.rotation.z = -Math.PI / 20;
    riderCushion.position.set(-1.00, 0.98, 0);
    seatGroup.add(riderCushion);

    // Rider seat stitching line (thin chrome strip along centre)
    const stitchMat = new THREE.MeshStandardMaterial({ color: 0x888888, metalness: 0.4, roughness: 0.6 });
    const stitchLine = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.012, 0.02), stitchMat);
    stitchLine.rotation.z = -Math.PI / 20;
    stitchLine.position.set(-1.00, 1.04, 0);
    seatGroup.add(stitchLine);

    // Step-up divider hump between rider and pillion
    const seatHump = new THREE.Mesh(new THREE.SphereGeometry(0.14, 16, 8), seatFoamMat);
    seatHump.scale.set(0.7, 0.5, 0.6);
    seatHump.position.set(-1.30, 1.00, 0);
    seatGroup.add(seatHump);

    // Pillion seat cushion — slightly raised and stepped up
    const pillionCushion = new THREE.Mesh(new THREE.SphereGeometry(0.26, 20, 10), seatFoamMat);
    pillionCushion.scale.set(0.85, 0.32, 0.62);
    pillionCushion.position.set(-1.52, 1.06, 0);
    seatGroup.add(pillionCushion);

    // Pillion grab rail (chrome loop at the back)
    const grabRailMat = chromeMat;
    const grabRailL = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.015, 8, 20, Math.PI), grabRailMat);
    grabRailL.rotation.x = Math.PI / 2;
    grabRailL.rotation.z = Math.PI / 2;
    grabRailL.position.set(-1.80, 1.08, 0.18);
    seatGroup.add(grabRailL);

    const grabRailR = grabRailL.clone();
    grabRailR.position.z = -0.18;
    seatGroup.add(grabRailR);

    // Cross bar connecting the grab rails
    const grabCross = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.013, 0.36, 8), grabRailMat);
    grabCross.rotation.x = Math.PI / 2;
    grabCross.position.set(-1.92, 1.12, 0);
    seatGroup.add(grabCross);


    // ─── HIGH SWEEP EXHAUST GROUP ───
    const exhaustGroup = new THREE.Group();
    bikeGroup.add(exhaustGroup);

    // Exhaust Header Pipe exiting engine cylinder
    const headerPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 1.2, 16), chromeMat);
    headerPipe.rotation.z = Math.PI / 2.3;
    headerPipe.position.set(-0.4, -0.32, 0.24);
    exhaustGroup.add(headerPipe);

    // Up-swept High Clearance Performance Muffler Box
    const muffler = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.095, 0.85, 16), chromeMat);
    muffler.rotation.z = Math.PI / 2.7; // Swept up high
    muffler.position.set(-1.35, -0.15, 0.26);
    exhaustGroup.add(muffler);

    // Chrome Heat Shield Plate
    const shield = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.08, 0.02), chromeMat);
    shield.rotation.z = Math.PI / 2.3;
    shield.position.set(-0.6, -0.28, 0.28);
    exhaustGroup.add(shield);


    // ─── REAR SUSPENSION & SWINGARM ───
    const shockGroup = new THREE.Group();
    bikeGroup.add(shockGroup);

    const shockL = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.65, 12), chromeMat);
    shockL.rotation.z = Math.PI / 4;
    shockL.position.set(-1.25, 0.2, 0.2);
    shockGroup.add(shockL);

    const shockR = shockL.clone();
    shockR.position.z = -0.2;
    shockGroup.add(shockR);

    const swingarmGroup = new THREE.Group();
    bikeGroup.add(swingarmGroup);

    const swingarmL = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.038, 1.4, 12), frameMat);
    swingarmL.rotation.z = Math.PI / 2.15;
    swingarmL.position.set(-0.95, -0.22, 0.18);
    swingarmGroup.add(swingarmL);

    const swingarmR = swingarmL.clone();
    swingarmR.position.z = -0.18;
    swingarmGroup.add(swingarmR);


    // ─── FRONT WHEEL GROUP (21" Spoke Wheel) ───
    const frontWheelGroup = new THREE.Group();
    bikeGroup.add(frontWheelGroup);

    const tyreGeom = new THREE.TorusGeometry(0.78, 0.16, 16, 36);
    const frontTyre = new THREE.Mesh(tyreGeom, tyreMat);
    frontWheelGroup.add(frontTyre);

    // Wire Spokes
    for (let a = 0; a < 16; a++) {
        const spoke = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 1.56, 8), chromeMat);
        spoke.rotation.z = (a * Math.PI) / 16;
        frontWheelGroup.add(spoke);
    }

    // Perforated Brake Disc
    const frontDisc = new THREE.Mesh(new THREE.RingGeometry(0.32, 0.48, 20), new THREE.MeshStandardMaterial({ color: 0x888888, metalness: 0.9, roughness: 0.2, side: THREE.DoubleSide }));
    frontDisc.position.set(0, 0, 0.04);
    frontWheelGroup.add(frontDisc);

    // Front Fender Mudguard
    const frontFender = new THREE.Mesh(new THREE.TorusGeometry(0.84, 0.05, 8, 24, Math.PI * 0.5), paintMat);
    frontFender.rotation.z = Math.PI * 0.18;
    frontWheelGroup.add(frontFender);

    frontWheelGroup.position.set(1.25, -0.3, 0);


    // ─── REAR WHEEL GROUP ───
    const rearWheelGroup = new THREE.Group();
    bikeGroup.add(rearWheelGroup);

    const rearTyre = new THREE.Mesh(tyreGeom, tyreMat);
    rearWheelGroup.add(rearTyre);

    for (let a = 0; a < 16; a++) {
        const spoke = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 1.56, 8), chromeMat);
        spoke.rotation.z = (a * Math.PI) / 16;
        rearWheelGroup.add(spoke);
    }

    const rearFender = new THREE.Mesh(new THREE.TorusGeometry(0.84, 0.05, 8, 24, Math.PI * 0.6), paintMat);
    rearFender.rotation.z = Math.PI * 0.72;
    rearWheelGroup.add(rearFender);

    rearWheelGroup.position.set(-1.8, -0.3, 0);

    // Ground Grid Helper
    const gridHelper = new THREE.GridHelper(10, 20, 0x10B981, 0xd1d5db);
    gridHelper.position.y = -1.25;
    scene.add(gridHelper);

    bikeGroup.position.y = -0.1;

    // ─── 5. EXPLODED VALUE ANIMATION & DYNAMIC PIN ALIGNMENT ───
    function animateExplosion(val) {
        frontWheelGroup.position.x = 1.25 + (val * 1.5);
        rearWheelGroup.position.x = -1.8 - (val * 1.5);

        forksGroup.position.x = 0.6 * val;
        forksGroup.position.y = 0.5 * val;

        tankGroup.position.y = val * 0.8;

        exhaustGroup.position.x = -(val * 0.8);
        exhaustGroup.position.z = val * 0.7;

        engineGroup.position.y = -(val * 0.6);

        seatGroup.position.x = -(val * 0.5);
        seatGroup.position.y = val * 0.6;

        shockGroup.position.y = -(val * 0.25);

        swingarmGroup.position.x = -(val * 0.8);
        swingarmGroup.position.y = -(val * 0.2);

        // Exploded state translation shift for pin overlays on desktop
        pins.forEach((pin) => {
            let dx = 0, dy = 0;
            if (pin.classList.contains('pin-engine')) { dx = -140; dy = 40; }
            if (pin.classList.contains('pin-frame')) { dx = -90; dy = -100; }
            if (pin.classList.contains('pin-forks')) { dx = 160; dy = -80; }
            if (pin.classList.contains('pin-tank')) { dx = 0; dy = -140; }
            if (pin.classList.contains('pin-exhaust')) { dx = -180; dy = 90; }
            if (pin.classList.contains('pin-wheels')) { dx = 180; dy = 100; }

            pin.style.transform = `translate(${dx * val}px, ${dy * val}px)`;
        });
    }

    slider.addEventListener('input', (e) => {
        const val = parseFloat(e.target.value) / 100;
        animateExplosion(val);
    });

    // ─── 6. INTERACTIVE COLOR CUSTOMIZER ───
    const colorDots = document.querySelectorAll('.color-dot');
    const colorNameEl = document.getElementById('activeColorName');

    colorDots.forEach(dot => {
        dot.addEventListener('click', (e) => {
            colorDots.forEach(d => d.classList.remove('active'));
            dot.classList.add('active');

            const colorHex = dot.getAttribute('data-color');
            const colorName = dot.getAttribute('data-name');

            if (colorNameEl) colorNameEl.textContent = colorName;

            // Set 3D model tank material color
            paintMat.color.set(colorHex);
        });
    });

    // ─── 7. TWO-WAY PIN HUD HOVER EFFECTS ───
    // Expose matsMap globally so mobile cards can also trigger 3D highlights
    window._bikeMatsMap = matsMap;

    pins.forEach(pin => {
        pin.addEventListener('mouseenter', () => {
            // Find class to map to material
            let targetMat = null;
            pins.forEach(p => {
                if (pin === p) {
                    for (const cls in matsMap) {
                        if (pin.classList.contains(cls)) {
                            targetMat = matsMap[cls];
                        }
                    }
                }
            });

            if (targetMat) {
                targetMat.emissive.setHex(0x10B981 * 0.3); // glow green
            }
        });

        pin.addEventListener('mouseleave', () => {
            let targetMat = null;
            for (const cls in matsMap) {
                if (pin.classList.contains(cls)) {
                    targetMat = matsMap[cls];
                }
            }
            if (targetMat) {
                targetMat.emissive.setHex(0x000000); // clear glow
            }
        });
    });

    // ─── 8. RENDERING LOOP ───
    let isMouseOverCanvas = false;
    container.addEventListener('mouseenter', () => { isMouseOverCanvas = true; });
    container.addEventListener('mouseleave', () => { isMouseOverCanvas = false; });

    const clock = new THREE.Clock();

    function animate() {
        requestAnimationFrame(animate);

        // Auto rotate bike slightly if user is not actively interacting with orbitcontrols
        if (!isMouseOverCanvas && controls) {
            bikeGroup.rotation.y = Math.sin(clock.getElapsedTime() * 0.25) * 0.12;
        }

        if (controls) controls.update();
        renderer.render(scene, camera);
    }

    animate();

    // ─── 9. RESIZE HANDLER ───
    window.addEventListener('resize', () => {
        if (!container) return;
        const w = container.clientWidth;
        const h = container.clientHeight;

        camera.aspect = w / h;
        camera.updateProjectionMatrix();

        renderer.setSize(w, h);
    });
}

/* ==========================================================================
   UNIVERSAL SCROLL REVEAL ENGINE (IntersectionObserver)
   Adds .is-revealed to .reveal-on-scroll, .reveal-left, .reveal-right
   with configurable stagger delays for each section
   ========================================================================== */
function initScrollReveal() {
    const revealEls = document.querySelectorAll(
        '.reveal-on-scroll, .reveal-left, .reveal-right'
    );
    if (!revealEls.length) return;

    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('is-revealed');
                observer.unobserve(entry.target);
            }
        });
    }, { threshold: 0.12, rootMargin: '0px 0px -60px 0px' });

    revealEls.forEach(el => observer.observe(el));
}

/* ==========================================================================
   3D CARD TILT + SPECULAR GLARE PHYSICS ENGINE
   Applied to .cat-card, .vehicle-card, .step-item, .travel-stat-card, .review-card
   ========================================================================== */
function init3DCardTilt() {
    const tiltTargets = document.querySelectorAll(
        '.cat-card, .vehicle-card, .step-item, .travel-stat-card, .review-card, .aura-point, .value-card, .docket-item'
    );

    tiltTargets.forEach(card => {
        card.classList.add('card-3d-tilt');

        // Add glare element
        if (!card.querySelector('.glare-effect')) {
            const glare = document.createElement('div');
            glare.className = 'glare-effect';
            card.appendChild(glare);
        }

        card.addEventListener('mousemove', (e) => {
            const rect = card.getBoundingClientRect();
            const x = e.clientX - rect.left;
            const y = e.clientY - rect.top;
            const cx = rect.width / 2;
            const cy = rect.height / 2;

            const rotateX = ((y - cy) / cy) * -12;
            const rotateY = ((x - cx) / cx) * 12;

            card.style.transform = `perspective(1000px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) translateZ(8px)`;
        });

        card.addEventListener('mouseleave', () => {
            card.style.transform = 'perspective(1000px) rotateX(0deg) rotateY(0deg) translateZ(0px)';
            card.style.transition = 'transform 0.6s cubic-bezier(0.4, 0, 0.2, 1)';
        });

        card.addEventListener('mouseenter', () => {
            card.style.transition = 'transform 0.1s ease';
        });
    });
}

/* ==========================================================================
   STAGGERED SECTION ANIMATIONS: Apply reveal classes dynamically
   ========================================================================== */
function applyRevealClasses() {
    // Categories
    document.querySelectorAll('.cat-card').forEach((el, i) => {
        el.classList.add('reveal-on-scroll');
        el.style.transitionDelay = `${i * 0.1}s`;
    });

    // Section headings
    document.querySelectorAll(
        '.categories-title, .trending-title, .aura-title, .steps-title, .travel-title, .reviews-title, .exploded-title'
    ).forEach(el => el.classList.add('reveal-on-scroll'));

    // Apply neon glow to headings
    document.querySelectorAll(
        '.categories-title, .trending-title, .aura-title, .steps-title, .travel-title, .reviews-title, .exploded-title'
    ).forEach(el => el.classList.add('text-glow'));

    // Aura section
    const auraImg = document.querySelector('.aura-image-wrap');
    const auraContent = document.querySelector('.aura-content');
    if (auraImg) auraImg.classList.add('reveal-left');
    if (auraContent) auraContent.classList.add('reveal-right');

    // Aura points staggered
    document.querySelectorAll('.aura-point').forEach((el, i) => {
        el.classList.add('reveal-on-scroll');
        el.style.transitionDelay = `${0.15 + i * 0.15}s`;
    });

    // Step items staggered
    document.querySelectorAll('.step-item').forEach((el, i) => {
        el.classList.add('reveal-on-scroll');
        el.style.transitionDelay = `${i * 0.18}s`;
    });

    // Stats cards staggered
    document.querySelectorAll('.travel-stat-card').forEach((el, i) => {
        el.classList.add('reveal-on-scroll');
        el.style.transitionDelay = `${i * 0.12}s`;
    });

    // Trending cards staggered
    document.querySelectorAll('.vehicle-card').forEach((el, i) => {
        el.classList.add('reveal-on-scroll');
        el.style.transitionDelay = `${i * 0.12}s`;
    });

    // Showcase scroll section
    const showcaseSection = document.querySelector('.showcase-scroll-section');
    if (showcaseSection) {
        showcaseSection.querySelector('.showcase-scroll-eyebrow')?.classList.add('reveal-on-scroll');
        showcaseSection.querySelector('.showcase-scroll-title')?.classList.add('reveal-on-scroll');
        const wrap = showcaseSection.querySelector('.scroll-canvas-container');
        if (wrap) { wrap.classList.add('reveal-on-scroll'); wrap.style.transitionDelay = '0.2s'; }
    }

    // Review cards staggered
    document.querySelectorAll('.review-card').forEach((el, i) => {
        el.classList.add('reveal-on-scroll');
        el.style.transitionDelay = `${i * 0.1}s`;
    });

    // Footer columns
    document.querySelectorAll('.footer-brand, .footer-col').forEach((el, i) => {
        el.classList.add('reveal-on-scroll');
        el.style.transitionDelay = `${i * 0.1}s`;
    });

    // Exploded section
    const explodedHeader = document.querySelector('.exploded-header');
    if (explodedHeader) explodedHeader.classList.add('reveal-on-scroll');
    const explodedStage = document.querySelector('.exploded-stage');
    if (explodedStage) { explodedStage.classList.add('reveal-on-scroll'); explodedStage.style.transitionDelay = '0.2s'; }
}

/* ==========================================================================
   NAVBAR SCROLL EFFECT — adds shadow + blur on scroll
   ========================================================================== */
function initNavbarScroll() {
    const navbar = document.querySelector('.navbar');
    if (!navbar) return;

    let lastScrollTop = 0;

    window.addEventListener('scroll', () => {
        const scrollY = window.scrollY;

        // Add styling on scroll (shadow, blur)
        if (scrollY > 30) {
            navbar.style.boxShadow = '0 4px 30px rgba(15, 23, 42, 0.08)';
            navbar.style.backdropFilter = 'blur(20px)';
            navbar.style.background = 'rgba(255,255,255,0.95)';
        } else {
            navbar.style.boxShadow = 'none';
            navbar.style.backdropFilter = 'none';
            navbar.style.background = '#ffffff';
        }

        // Smart Hide/Show navbar based on scroll direction
        if (scrollY > 150) {
            if (scrollY > lastScrollTop) {
                // Scrolling down - hide navbar
                navbar.classList.add('nav-hidden');
            } else {
                // Scrolling up - show navbar
                navbar.classList.remove('nav-hidden');
            }
        } else {
            // Always show at top of page
            navbar.classList.remove('nav-hidden');
        }

        lastScrollTop = scrollY <= 0 ? 0 : scrollY;
    }, { passive: true });
}

/* ==========================================================================
   HERO TOONHUB MOUSE PARALLAX (subtle depth effect on ghost text / vehicles)
   ========================================================================== */
function initHeroParallax() {
    const hero = document.getElementById('toonhubHero');
    const ghost = document.getElementById('ghostText');
    if (!hero || !ghost) return;

    hero.addEventListener('mousemove', (e) => {
        const { width, height } = hero.getBoundingClientRect();
        const mx = (e.clientX / width - 0.5);
        const my = (e.clientY / height - 0.5);

        ghost.style.transform = `translate(${mx * 30}px, ${my * 20}px)`;
        ghost.style.transition = 'transform 0.15s ease';
    });

    hero.addEventListener('mouseleave', () => {
        ghost.style.transform = 'translate(0, 0)';
        ghost.style.transition = 'transform 0.6s cubic-bezier(0.4, 0, 0.2, 1)';
    });
}

/* ==========================================================================
   FLOATING PARTICLE SYSTEM (Subtle Light Green Particles)
   ========================================================================== */
function initParticleSystem() {
    const canvas = document.getElementById('heroParticlesCanvas');
    const hero = document.getElementById('toonhubHero');
    if (!canvas || !hero) return;

    const width = hero.offsetWidth;
    const height = hero.offsetHeight;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(60, width / height, 0.1, 100);
    camera.position.z = 8;

    const renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, alpha: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

    // Particle Texture Generator (radial gradient circle)
    function createCircleTexture() {
        const c = document.createElement('canvas');
        c.width = 16;
        c.height = 16;
        const ctx = c.getContext('2d');
        const grad = ctx.createRadialGradient(8, 8, 0, 8, 8, 8);
        grad.addColorStop(0, 'rgba(16, 185, 129, 1)'); // emerald green
        grad.addColorStop(0.3, 'rgba(16, 185, 129, 0.8)');
        grad.addColorStop(0.6, 'rgba(16, 185, 129, 0.2)');
        grad.addColorStop(1, 'rgba(16, 185, 129, 0)');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, 16, 16);
        return new THREE.CanvasTexture(c);
    }

    // Geometry
    const particleCount = 250;
    const geometry = new THREE.BufferGeometry();
    const positions = new Float32Array(particleCount * 3);
    const speeds = [];

    for (let i = 0; i < particleCount; i++) {
        positions[i * 3] = (Math.random() - 0.5) * 15;      // X
        positions[i * 3 + 1] = (Math.random() - 0.5) * 10;  // Y
        positions[i * 3 + 2] = (Math.random() - 0.5) * 10;  // Z

        speeds.push({
            x: (Math.random() - 0.5) * 0.005,
            y: (Math.random() * 0.008) + 0.003, // always float up
            z: (Math.random() - 0.5) * 0.005
        });
    }

    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));

    // Material
    const material = new THREE.PointsMaterial({
        size: 0.16,
        map: createCircleTexture(),
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false
    });

    const particles = new THREE.Points(geometry, material);
    scene.add(particles);

    // Scroll Interaction: warp speed multiplier
    let targetSpeedMultiplier = 1;
    let currentSpeedMultiplier = 1;
    let scrollTimeout;

    window.addEventListener('scroll', () => {
        targetSpeedMultiplier = 8.0; // speed warp!
        clearTimeout(scrollTimeout);
        scrollTimeout = setTimeout(() => {
            targetSpeedMultiplier = 1.0;
        }, 150);
    });

    // Mouse Interaction: attract particles slightly
    let mouseX = 0, mouseY = 0;
    hero.addEventListener('mousemove', (e) => {
        mouseX = (e.clientX / width - 0.5) * 2;
        mouseY = -(e.clientY / height - 0.5) * 2;
    });

    // Animation Loop
    function animate() {
        requestAnimationFrame(animate);

        // Smooth speed multiplier transition
        currentSpeedMultiplier += (targetSpeedMultiplier - currentSpeedMultiplier) * 0.1;

        const positionsArr = geometry.attributes.position.array;
        for (let i = 0; i < particleCount; i++) {
            // Update positions
            positionsArr[i * 3 + 1] += speeds[i].y * currentSpeedMultiplier; // Y
            positionsArr[i * 3] += speeds[i].x;                              // X
            positionsArr[i * 3 + 2] += speeds[i].z;                          // Z

            // Wrap around Y boundary
            if (positionsArr[i * 3 + 1] > 6) {
                positionsArr[i * 3 + 1] = -6;
                positionsArr[i * 3] = (Math.random() - 0.5) * 15;
                positionsArr[i * 3 + 2] = (Math.random() - 0.5) * 10;
            }
        }
        geometry.attributes.position.needsUpdate = true;

        // Slow rotation and mouse drag follow
        particles.rotation.y += 0.001;
        particles.rotation.x += (mouseY * 0.1 - particles.rotation.x) * 0.05;
        particles.rotation.y += (mouseX * 0.1 - particles.rotation.y) * 0.05;

        renderer.render(scene, camera);
    }

    animate();

    // Resize
    window.addEventListener('resize', () => {
        const w = hero.offsetWidth;
        const h = hero.offsetHeight;
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
    });
}

/* ==========================================================================
   ODOMETER COUNT UP ANIMATION
   ========================================================================== */
function initOdometerAnimation() {
    const odometerSection = document.querySelector('.odometer-section');
    if (!odometerSection) return;

    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                animateOdometer();
                observer.unobserve(entry.target);
            }
        });
    }, { threshold: 0.1 });

    observer.observe(odometerSection);

    function animateOdometer() {
        const cells = document.querySelectorAll('.odometer-cell');
        cells.forEach(cell => {
            const digits = cell.querySelectorAll('.odometer-digit');
            let finalValue = "";
            digits.forEach(d => finalValue += d.textContent.trim());

            // Parse numerical value (handle floats too)
            const targetNum = parseFloat(finalValue);
            if (isNaN(targetNum)) return;

            const duration = 1500; // ms
            const startTime = performance.now();

            function update(timestamp) {
                const elapsed = timestamp - startTime;
                const progress = Math.min(elapsed / duration, 1);

                // Ease out cubic
                const easeProgress = 1 - Math.pow(1 - progress, 3);
                const currentVal = (targetNum * easeProgress).toFixed(finalValue.includes('.') ? 1 : 0);

                let valStr = String(currentVal);
                digits.forEach((d, i) => {
                    if (valStr[i] !== undefined) d.textContent = valStr[i];
                });

                if (progress < 1) {
                    requestAnimationFrame(update);
                }
            }

            requestAnimationFrame(update);
        });
    }
}

/* ==========================================================================
   BOOT ALL ENGINES
   ========================================================================== */
document.addEventListener('DOMContentLoaded', () => {
    initToonhubCarousel();
    initExplodedSection();
    applyRevealClasses();
    initScrollReveal();
    init3DCardTilt();
    initNavbarScroll();
    initHeroParallax();
    initParticleSystem();
    initOdometerAnimation();
    initMobileCardHighlight();
});

/* ==========================================================================
   MOBILE SPEC CARD HIGHLIGHT + 3D MODEL GLOW
   Tapping a card: blue highlight on card + emissive blue glow on 3D model part
   ========================================================================== */
function initMobileCardHighlight() {
    const cards = document.querySelectorAll('.mobile-pin-card');

    function clearAll3DGlow() {
        const matsMap = window._bikeMatsMap;
        if (!matsMap) return;
        Object.values(matsMap).forEach(mat => {
            if (mat && mat.emissive) mat.emissive.setHex(0x000000);
        });
    }

    cards.forEach(card => {
        // touchstart — immediate 3D glow feedback on finger press
        card.addEventListener('touchstart', function () {
            const matsMap = window._bikeMatsMap;
            if (!matsMap) return;
            const partKey = this.getAttribute('data-part');
            clearAll3DGlow();
            if (partKey && matsMap[partKey]) {
                matsMap[partKey].emissive.setHex(0x3366ff); // blue glow on 3D
            }
        }, { passive: true });

        // touchend — clear 3D glow 600ms after finger lifts
        card.addEventListener('touchend', function () {
            setTimeout(() => clearAll3DGlow(), 600);
        }, { passive: true });

        // click — toggle blue card highlight + flash 3D glow
        card.addEventListener('click', function () {
            const isSelected = this.classList.contains('selected');
            // Deselect all cards
            cards.forEach(c => c.classList.remove('selected'));
            clearAll3DGlow();

            if (!isSelected) {
                this.classList.add('selected');
                // Flash 3D glow for mouse/desktop click too
                const matsMap = window._bikeMatsMap;
                const partKey = this.getAttribute('data-part');
                if (matsMap && partKey && matsMap[partKey]) {
                    matsMap[partKey].emissive.setHex(0x3366ff);
                    setTimeout(() => {
                        if (matsMap[partKey]) matsMap[partKey].emissive.setHex(0x000000);
                    }, 600);
                }
            }
        });
    });
}
