// ─── SUPABASE CONNECTION ───
const SUPABASE_URL = "https://pesqwpvwvfqxwfrzktfb.supabase.co";
const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InBlc3F3cHZ3dmZxeHdmcnprdGZiIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODI2Mzk0OTQsImV4cCI6MjA5ODIxNTQ5NH0.OSSO6kiUNdMGrrq-dzVa_mNofkmkLe9NYmeztLB2euU";
const supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// ─── XSS PROTECTION: HTML escape helper ───
// Use this whenever inserting data from Supabase or URL params into innerHTML.
function escHTML(str) {
    if (str === null || str === undefined) return '';
    return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

const PAGE_SIZE = 12;          // 3 columns x 4 rows on desktop
const MOBILE_GROUP_SIZE = 4;   // each mobile carousel row cycles through 4 vehicles, 2 visible at a time
const AUTOPLAY_MS = 4000;

// Shown whenever a category filter is active but Supabase returns zero rows for it.
const EMPTY_CATEGORY_MSG = "There is no data about this category, stay tuned for updates.";
// Shown when there is no category filter at all and the whole inventory is empty.
const EMPTY_ALL_MSG = "No vehicles found yet. Stay tuned for updates.";

let allVehicles = [];      // everything from Supabase (already filtered by category/search, if any)
let currentCategory = null;
let currentSearch = null;
let currentPage = 1;
let carouselTimers = [];   // keep track of intervals so we can clear them on re-render

// ─── FETCH ───
async function fetchVehicles(category, search) {
    let query = supabaseClient.from('vehicles').select('*');

    // If a category filter came in through the URL, try to apply it.
    // NOTE: the "category" column in Supabase is a Postgres ENUM type
    // (named "vehicle_category"), not plain text — enums don't support
    // pattern-matching operators like ilike (~~*), only exact equality (=).
    // The values we send here must match the enum's values exactly:
    // "Cars", "Bikes", "Scooters", "E-Cars", "E-Bikes", "E-Scooters".
    if (category) {
        query = query.eq('category', category);
    }

    // If a search term came in through the URL, match it against the vehicle
    // name. "name" is a plain text column, so ilike (case-insensitive,
    // partial match) works fine here — unlike "category".
    if (search) {
        query = query.ilike('name', `%${search}%`);
    }

    const { data, error } = await query;

    if (error) {
        if (category) {
            // IMPORTANT: do NOT fall back to "show everything" here — that's what
            // was causing bikes/scooters to appear under a "Cars" heading. If the
            // filtered query fails, show nothing (the empty-state message) rather
            // than the wrong data under the wrong label.
            console.error(
                `Category filter failed for "${category}". Check that your Supabase "vehicles" table ` +
                `has a "category" column, and that its stored values exactly match one of: ` +
                `"Cars", "Bikes", "Scooters", "E-Cars", "E-Bikes", "E-Scooters" (exact case, no typos, ` +
                `no extra spaces). If "category" is an enum type, its allowed values must include ` +
                `exactly these strings. Original Supabase error:`,
                error.message
            );
            return [];
        }
        if (search) {
            console.error(`Search failed for "${search}". Original Supabase error:`, error.message);
            return [];
        }
        console.error('Error loading vehicles:', error.message);
        return [];
    }

    const list = data || [];
    // Sort newest vehicles first (order 3, 2, 1) matching Trending Inventory
    list.sort((a, b) => {
        const timeA = a.created_at ? new Date(a.created_at).getTime() : (a.date_added ? new Date(a.date_added).getTime() : (a.id || 0));
        const timeB = b.created_at ? new Date(b.created_at).getTime() : (b.date_added ? new Date(b.date_added).getTime() : (b.id || 0));
        return timeB - timeA;
    });

    return list;
}

function mapVehicle(v) {
    return {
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
    };
}

// ─── CARD MARKUP (shared by desktop grid + mobile carousels) ───
function vehicleCardHTML(v) {
    return `
        <div class="vehicle-card">
            <div class="vehicle-img-wrap" onclick="window.location.href='vehicle-detail.html?id=${v.id}'" style="cursor:pointer;">
                <img src="${v.image}" alt="${v.name}">
                <button class="wish-btn" id="wish-${v.id}" onclick="event.stopPropagation(); toggleListWish('${v.id}')">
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
}

// ─── EMPTY STATE MARKUP ───
function emptyStateHTML() {
    let msg = EMPTY_ALL_MSG;
    if (currentSearch) {
        msg = `No vehicles found matching “${currentSearch}”. Try a different search or browse by category.`;
    } else if (currentCategory) {
        msg = EMPTY_CATEGORY_MSG;
    }
    return `
        <div class="list-empty">
            <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="#ccc" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" style="margin-bottom:14px;">
                <circle cx="11" cy="11" r="8"/>
                <line x1="21" y1="21" x2="16.65" y2="16.65"/>
            </svg>
            <p>${msg}</p>
        </div>
    `;
}

// ─── WISHLIST ───
function toggleListWish(id) {
    const vehicle = allVehicles.find(v => String(v.id) === String(id));
    if (!vehicle) return;

    let wishlist = JSON.parse(localStorage.getItem('kmWishlist') || '[]');
    const exists = wishlist.findIndex(v => v.name === vehicle.name);

    if (exists === -1) {
        wishlist.push(vehicle);
    } else {
        wishlist.splice(exists, 1);
    }
    localStorage.setItem('kmWishlist', JSON.stringify(wishlist));
    syncWishButtons();
}

function syncWishButtons() {
    const wishlist = JSON.parse(localStorage.getItem('kmWishlist') || '[]');
    document.querySelectorAll('.wish-btn').forEach(btn => {
        const id = btn.id.replace('wish-', '');
        const vehicle = allVehicles.find(v => String(v.id) === String(id));
        if (vehicle && wishlist.findIndex(w => w.name === vehicle.name) !== -1) {
            btn.classList.add('active');
        } else {
            btn.classList.remove('active');
        }
    });
}

// ─── RENDER: DESKTOP GRID ───
function renderDesktopGrid(pageVehicles) {
    const grid = document.getElementById('listGrid');
    if (!pageVehicles.length) {
        grid.innerHTML = emptyStateHTML();
        return;
    }
    grid.innerHTML = pageVehicles.map(vehicleCardHTML).join('');
}

// ─── RENDER: MOBILE AUTO-SCROLL CAROUSELS (groups of 4, 2 visible, cycles right-to-left) ───
function renderMobileCarousels(pageVehicles) {
    const wrap = document.getElementById('listMobileCarousels');
    carouselTimers.forEach(t => clearInterval(t));
    carouselTimers = [];

    if (!pageVehicles.length) {
        wrap.innerHTML = emptyStateHTML();
        return;
    }

    // Split into groups of 4
    const groups = [];
    for (let i = 0; i < pageVehicles.length; i += MOBILE_GROUP_SIZE) {
        groups.push(pageVehicles.slice(i, i + MOBILE_GROUP_SIZE));
    }

    wrap.innerHTML = groups.map((group, gi) => {
        // Duplicate the first card at the end so the loop back to the start is seamless
        const loopCards = group.length > 2 ? [...group, group[0]] : group;
        return `
            <div class="carousel-row" data-group="${gi}">
                <div class="carousel-track" id="track-${gi}" style="width:${loopCards.length * 50}%;">
                    ${loopCards.map(v => `<div class="carousel-slide" style="width:${100 / loopCards.length}%;">${vehicleCardHTML(v)}</div>`).join('')}
                </div>
            </div>
        `;
    }).join('');

    // Autoplay each row independently
    groups.forEach((group, gi) => {
        if (group.length <= 2) return; // nothing to scroll
        const track = document.getElementById(`track-${gi}`);
        const totalSlides = group.length + 1; // includes the cloned first card
        const slideWidthPct = 100 / totalSlides;
        let index = 0;

        const timer = setInterval(() => {
            index++;
            track.style.transition = 'transform 0.6s ease';
            track.style.transform = `translateX(-${index * slideWidthPct}%)`;

            // Once we've scrolled onto the cloned card, snap back to the real first card instantly
            if (index === group.length) {
                setTimeout(() => {
                    track.style.transition = 'none';
                    index = 0;
                    track.style.transform = `translateX(0%)`;
                }, 620);
            }
        }, AUTOPLAY_MS);

        carouselTimers.push(timer);
    });

    syncWishButtons();
}

// ─── PAGINATION ───
function renderPagination(totalCount) {
    const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));
    const el = document.getElementById('listPagination');

    if (totalPages <= 1) {
        el.innerHTML = '';
        return;
    }

    let buttons = `<button class="page-btn" onclick="goToPage(${currentPage - 1})" ${currentPage === 1 ? 'disabled' : ''}>‹</button>`;

    const addBtn = (p) => `<button class="page-btn ${p === currentPage ? 'active' : ''}" onclick="goToPage(${p})">${p}</button>`;
    const addEllipsis = () => `<span class="page-ellipsis">…</span>`;

    if (totalPages <= 7) {
        for (let p = 1; p <= totalPages; p++) buttons += addBtn(p);
    } else {
        buttons += addBtn(1);
        if (currentPage > 3) buttons += addEllipsis();
        const start = Math.max(2, currentPage - 1);
        const end = Math.min(totalPages - 1, currentPage + 1);
        for (let p = start; p <= end; p++) buttons += addBtn(p);
        if (currentPage < totalPages - 2) buttons += addEllipsis();
        buttons += addBtn(totalPages);
    }

    buttons += `<button class="page-btn" onclick="goToPage(${currentPage + 1})" ${currentPage === totalPages ? 'disabled' : ''}>›</button>`;
    el.innerHTML = buttons;
}

function goToPage(page) {
    const totalPages = Math.max(1, Math.ceil(allVehicles.length / PAGE_SIZE));
    if (page < 1 || page > totalPages) return;
    currentPage = page;
    renderCurrentPage();
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

function renderCurrentPage() {
    const start = (currentPage - 1) * PAGE_SIZE;
    const pageVehicles = allVehicles.slice(start, start + PAGE_SIZE);
    renderDesktopGrid(pageVehicles);
    renderMobileCarousels(pageVehicles);
    renderPagination(allVehicles.length);
}

// ─── HEADER (title / count / clear-filter) ───
function renderHeader(category, search) {
    const titleEl = document.getElementById('listTitle');
    const countEl = document.getElementById('listCount');
    const clearEl = document.getElementById('listClearFilter');

    if (search) {
        titleEl.textContent = `Search results for “${search}”`;
        clearEl.textContent = '✕ Clear search';
        clearEl.href = 'list.html';
        clearEl.style.display = 'inline-block';
    } else if (category) {
        titleEl.textContent = category.replace(/-/g, ' ');
        clearEl.textContent = '✕ Clear category filter';
        clearEl.href = 'list.html';
        clearEl.style.display = 'inline-block';
    } else {
        titleEl.textContent = 'Full Inventory';
        clearEl.style.display = 'none';
    }

    if (allVehicles.length === 0) {
        if (search) {
            const sp = document.createElement('span'); sp.textContent = '0';
            countEl.textContent = '';
            countEl.appendChild(sp);
            countEl.appendChild(document.createTextNode(` vehicles found for "${search}"` ));
        } else if (category) {
            const sp = document.createElement('span'); sp.textContent = '0';
            countEl.textContent = '';
            countEl.appendChild(sp);
            countEl.appendChild(document.createTextNode(` vehicles found in "${category.replace(/-/g, ' ')}"` ));
        } else {
            countEl.innerHTML = `<span>0</span> vehicles found`;
        }
    } else {
        countEl.innerHTML = `<span>${allVehicles.length}</span> vehicle${allVehicles.length !== 1 ? 's' : ''} found`;
    }
}

// ─── INIT ───
async function initListPage() {
    const params = new URLSearchParams(window.location.search);
    const category = params.get('category');
    const search = params.get('search');
    currentCategory = category || null;
    currentSearch = search || null;

    // Reflect the active search term back into the search boxes so the page
    // makes sense if the person reloads or shares the URL.
    if (search) {
        const desktopBox = document.getElementById('searchBox');
        const mobileBox = document.getElementById('mobileSearchInput');
        if (desktopBox) desktopBox.value = search;
        if (mobileBox) mobileBox.value = search;
    }

    const grid = document.getElementById('listGrid');
    grid.innerHTML = `<div class="list-empty"><p>Loading vehicles...</p></div>`;

    const rawVehicles = await fetchVehicles(category, search);
    allVehicles = rawVehicles.map(mapVehicle);

    renderHeader(category, search);
    currentPage = 1;
    renderCurrentPage();
}

document.addEventListener('DOMContentLoaded', initListPage);

// ─── NAV HELPERS (menu / search / newsletter — shared with rest of site) ───
function toggleMenu() {
    const menu = document.getElementById('mobileMenu');
    const overlay = document.getElementById('mobileOverlay');
    menu.classList.toggle('open');
    overlay.classList.toggle('open');
    document.body.style.overflow = menu.classList.contains('open') ? 'hidden' : '';
}

function toggleFab() {
    document.getElementById('fabContainer').classList.toggle('open');
}

function toggleMobileCategory() {
    const dropdown = document.getElementById('mobileCatDropdown');
    const chevron = document.getElementById('mobileCat');
    dropdown.classList.toggle('open');
    chevron.classList.toggle('rotated');
}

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
    if (inputId === 'mobileSearchInput') document.getElementById('mobileSearchBar').classList.remove('open');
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