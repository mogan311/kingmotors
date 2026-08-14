// ─── SUPABASE CONNECTION ───
// (supabaseClient is already created in script.js, which loads before this file)

let currentVehicle = null;

// ─── FETCH VEHICLE FROM SUPABASE ───
async function fetchVehicleFromDB(id) {
    const { data, error } = await supabaseClient
        .from('vehicles')
        .select('*')
        .eq('id', id)
        .single();

    if (error || !data) {
        console.error('Error fetching vehicle:', error);
        return null;
    }

    // Collect up to 5 images, filtering out any that are null/empty
    const images = [data.image, data.image2, data.image3, data.image4, data.image5]
        .filter(img => img && img.trim() !== '');

    return {
        id: data.id,
        name: data.name,
        price: data.price,
        rawPrice: parseInt((data.price || '').replace(/[^0-9]/g, '')) || 250000,
        images: images.length > 0 ? images : ['images/himalayan.jpeg'],
        fuelTypes: data.fuel_type ? data.fuel_type.split(',').map(f => f.trim()) : ['Petrol'],
        selectedFuel: data.fuel_type ? data.fuel_type.split(',')[0].trim() : 'Petrol',
        years: data.year ? [data.year] : ['2024'],
        selectedYear: data.year || '2024',
        mileage: data.mileage || '—',
        abs: data.abs || data.abs_status || 'Dual-Channel ABS',
        bsNorm: data.bs_norm || data.bs || data.bs_standard || 'BS6',
        ownership: data.ownership || '1st Owner',
        kmDriven: data.km_driven || '—',
        category: data.category || ''
    };
}

// ─── FETCH SUGGESTED / SIMILAR VEHICLES (same category from DB) ───
async function fetchRecommendedVehicles(currentId, category) {
    try {
        // Step 1: Try to get vehicles from the SAME category, excluding current
        if (category) {
            const { data: sameCat, error: catErr } = await supabaseClient
                .from('vehicles')
                .select('*')
                .eq('category', category)
                .neq('id', currentId)
                .limit(3);

            if (!catErr && sameCat && sameCat.length > 0) {
                return mapRecommendations(sameCat);
            }
        }

        // Step 2: Fallback — any 3 vehicles that aren't the current one
        const { data: fallback, error: fallErr } = await supabaseClient
            .from('vehicles')
            .select('*')
            .neq('id', currentId)
            .limit(3);

        if (!fallErr && fallback && fallback.length > 0) {
            return mapRecommendations(fallback);
        }

        return getFallbackRecommendations();
    } catch (e) {
        return getFallbackRecommendations();
    }
}

// Map raw Supabase rows → rec card objects
function mapRecommendations(rows) {
    return rows.map(r => ({
        id:       r.id,
        name:     r.name       || 'Vehicle',
        price:    r.price      || '—',
        image:    r.image      || 'images/himalayan.png',
        year:     r.year       || '—',
        mileage:  r.mileage    || '—',
        kmDriven: r.km_driven  || '—',
        ownership:r.ownership  || '—',
        category: r.category   || ''
    }));
}

function getFallbackRecommendations() {
    return [
        { id: 'ktm-duke-390', name: 'KTM Duke 390', price: '₹3,10,000', image: 'images/ktm.avif', mileage: '28 km/l', year: '2024', kmDriven: '—', ownership: '1st Owner' },
        { id: 'defender-v8', name: 'Land Rover Defender', price: '₹95,00,000', image: 'images/defender.png', mileage: '11.5 km/l', year: '2024', kmDriven: '—', ownership: '1st Owner' },
        { id: 'mg-zs-ev', name: 'MG ZS EV Executive', price: '₹18,98,000', image: 'images/mg.jpeg', mileage: '461 km Range', year: '2024', kmDriven: '—', ownership: '1st Owner' }
    ];
}

async function renderVehicleDetail() {
    const wrap = document.getElementById('detailWrap');
    if (!wrap) return;

    const params = new URLSearchParams(window.location.search);
    const id = params.get('id') || 'honda-city';

    wrap.innerHTML = `
        <div class="skeleton-wrap">
            <div class="skeleton-img"></div>
            <div class="skeleton-info">
                <div class="skeleton-box" style="width: 70%; height: 42px;"></div>
                <div class="skeleton-box" style="width: 40%; height: 38px;"></div>
                <div class="skeleton-box" style="width: 90%; height: 75px; margin-top: 20px;"></div>
                <div class="skeleton-box" style="width: 100%; height: 54px; margin-top: auto;"></div>
            </div>
        </div>
    `;

    let vehicle;
    try {
        vehicle = await fetchVehicleFromDB(id);
    } catch (err) {
        console.error('Unexpected error:', err);
        wrap.innerHTML = `<p style="padding:60px;font-family:'Jost',sans-serif;color:#e74c3c;text-align:center;">Something went wrong loading this vehicle. Please check your connection or try again later.</p>`;
        return;
    }

    if (!vehicle) {
        wrap.innerHTML = `<p style="padding:60px;font-family:'Jost',sans-serif;color:#888;text-align:center;">Vehicle not found.</p>`;
        return;
    }

    currentVehicle = vehicle;
    injectVehicleSchema(vehicle);
    const recommendations = await fetchRecommendedVehicles(vehicle.id, vehicle.category);

    // Build the master layout
    wrap.innerHTML = `
        <!-- Top Breadcrumb Navigation -->
        <div class="detail-breadcrumb-bar">
            <div class="breadcrumb-links">
                <a href="index.html">Home</a>
                <span class="crumb-sep">/</span>
                <a href="list.html">Inventory</a>
                <span class="crumb-sep">/</span>
                <span class="crumb-current">${vehicle.name}</span>
            </div>
            <div class="breadcrumb-actions">
                <button class="share-btn" onclick="shareVehiclePage()" title="Share Page">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.59" y1="13.51" x2="15.42" y2="17.49"/><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"/></svg>
                    Share
                </button>
            </div>
        </div>

        <!-- Master Hero Display Grid -->
        <div class="detail-master-grid">
            
            <!-- ULTRA-OPTIMIZED GALLERY CONTAINER -->
            <div class="detail-gallery-container">
                <!-- Column of thumbnails stacked vertically one by one -->
                <div class="detail-thumbs-col" id="detailThumbs">
                    ${vehicle.images.map((img, i) => `
                        <div class="detail-thumb ${i === 0 ? 'active' : ''}" onclick="switchDetailImg(${i})">
                            <img src="${img}" alt="thumb-${i}">
                        </div>
                    `).join('')}
                </div>

                <!-- Main Image Wrap with Full HD Frame & Lightbox Trigger -->
                <div class="detail-main-img-wrap">
                    <img id="mainDetailImg" src="${vehicle.images[0]}" alt="${vehicle.name}">
                    <button class="zoom-trigger-btn" onclick="toggleImageZoom()" title="Click for Full Screen Lightbox">
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2"><polyline points="15 3 21 3 21 9"/><polyline points="9 21 3 21 3 15"/><line x1="21" y1="3" x2="14" y2="10"/><line x1="3" y1="21" x2="10" y2="14"/></svg>
                    </button>
                </div>
            </div>

            <!-- RIGHT INFO CARD -->
            <div class="detail-info">
                <div class="detail-header-group">
                    <span class="detail-brand-badge">VERIFIED LISTING</span>
                    <h1 class="detail-name">${vehicle.name}</h1>
                    <div class="detail-price-row">
                        <span class="detail-price">${vehicle.price}</span>
                        <span class="detail-emi-badge">Est. EMI: ₹${Math.round(vehicle.rawPrice * 0.021).toLocaleString('en-IN')}/mo</span>
                    </div>
                </div>

                <div class="detail-group">
                    <span class="detail-group-label">Fuel Option</span>
                    <div class="detail-pills" id="fuelPills">
                        ${vehicle.fuelTypes.map(f => `
                            <div class="detail-pill ${f === vehicle.selectedFuel ? 'selected' : ''}" onclick="selectPill('fuelPills', this)">${f}</div>
                        `).join('')}
                    </div>
                </div>

                <div class="detail-group">
                    <span class="detail-group-label">Registration Year</span>
                    <div class="detail-pills" id="yearPills">
                        ${vehicle.years.map(y => `
                            <div class="detail-pill ${y === vehicle.selectedYear ? 'selected' : ''}" onclick="selectPill('yearPills', this)">${y}</div>
                        `).join('')}
                    </div>
                </div>

                <!-- Action CTA Cluster -->
                <div class="detail-actions">
                    <button class="detail-book-btn" onclick="toggleTestDriveModal()">
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
                        Schedule VIP Test Drive
                    </button>
                    <div class="secondary-btn-row">
                        <button class="detail-wishlist-btn" id="detailWishBtn" onclick="toggleDetailWishlist()">
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/>
                            </svg>
                            Wishlist
                        </button>
                        <a href="https://wa.me/919095417471?text=Hi,%20I'm%20interested%20in%20the%20${encodeURIComponent(vehicle.name)}" target="_blank" class="detail-whatsapp-btn" rel="noopener noreferrer">
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/></svg>
                            WhatsApp
                        </a>
                    </div>
                </div>
            </div>

        </div>

        <!-- ═══ KEY PERFORMANCE HIGHLIGHTS ═══ -->
        <div class="detail-section-block spec-dashboard-block">
            <h3 class="block-title">Key Performance Highlights</h3>
            <div class="spec-dashboard-grid">
                <div class="spec-card">
                    <div class="spec-card-icon">⛽</div>
                    <div class="spec-card-body">
                        <span class="spec-card-val">${vehicle.mileage}</span>
                        <span class="spec-card-lbl">Fuel Efficiency / Mileage</span>
                    </div>
                </div>

                <div class="spec-card">
                    <div class="spec-card-icon">🛡️</div>
                    <div class="spec-card-body">
                        <span class="spec-card-val">${vehicle.abs}</span>
                        <span class="spec-card-lbl">ABS Safety System</span>
                    </div>
                </div>

                <div class="spec-card">
                    <div class="spec-card-icon">🌿</div>
                    <div class="spec-card-body">
                        <span class="spec-card-val">${vehicle.bsNorm}</span>
                        <span class="spec-card-lbl">Emission Norm (BS Standard)</span>
                    </div>
                </div>

                <div class="spec-card">
                    <div class="spec-card-icon">🛣️</div>
                    <div class="spec-card-body">
                        <span class="spec-card-val">${vehicle.kmDriven}</span>
                        <span class="spec-card-lbl">Kilometers Driven</span>
                    </div>
                </div>
            </div>
        </div>

        <!-- ═══ INTERACTIVE EMI & FINANCE CALCULATOR ═══ -->
        <div class="detail-section-block emi-calculator-block">
            <div class="emi-header">
                <div>
                    <span class="block-eyebrow">FINANCE CALCULATOR</span>
                    <h3 class="block-title">Customized Monthly EMI Calculator</h3>
                </div>
                <div class="emi-live-output">
                    <span class="emi-title-lbl">MONTHLY INSTALLMENT</span>
                    <span class="emi-amount" id="emiCalcDisplay">₹0</span>
                </div>
            </div>
            <div class="emi-body-grid">
                <div class="emi-sliders">
                    <div class="slider-group">
                        <div class="slider-info">
                            <label>Down Payment (₹)</label>
                            <span class="slider-val-disp" id="dpValDisp">₹50,000</span>
                        </div>
                        <input type="range" id="dpSlider" min="10000" max="${Math.round(vehicle.rawPrice * 0.6)}" step="5000" value="${Math.round(vehicle.rawPrice * 0.2)}" oninput="updateEmiCalculation()">
                    </div>

                    <div class="slider-group">
                        <div class="slider-info">
                            <label>Loan Duration (Months)</label>
                            <span class="slider-val-disp" id="tenureValDisp">36 Months</span>
                        </div>
                        <input type="range" id="tenureSlider" min="12" max="60" step="6" value="36" oninput="updateEmiCalculation()">
                    </div>

                    <div class="slider-group">
                        <div class="slider-info">
                            <label>Interest Rate (% P.A.)</label>
                            <span class="slider-val-disp" id="rateValDisp">9.5%</span>
                        </div>
                        <input type="range" id="rateSlider" min="7" max="15" step="0.5" value="9.5" oninput="updateEmiCalculation()">
                    </div>
                </div>

                <div class="emi-summary-card">
                    <h4>Loan Summary</h4>
                    <div class="summary-line"><span>Vehicle Price:</span><strong>${vehicle.price}</strong></div>
                    <div class="summary-line"><span>Principal Loan Amount:</span><strong id="principalLoanDisp">₹0</strong></div>
                    <div class="summary-line"><span>Total Interest Payable:</span><strong id="interestPayableDisp">₹0</strong></div>
                    <div class="summary-line total"><span>Total Amount Payable:</span><strong id="totalPayableDisp">₹0</strong></div>
                    <button class="apply-loan-btn" onclick="toggleTestDriveModal()">Apply For Instant Finance</button>
                </div>
            </div>
        </div>

        <!-- ═══ RECOMMENDED VEHICLES CAROUSEL ═══ -->
        <div class="detail-section-block recommendations-block">
            <div class="recs-header">
                <h3 class="block-title">You May Also Like</h3>
                <a href="list.html" class="view-all-link">Explore All Vehicles →</a>
            </div>
            <div class="recs-grid">
                ${recommendations.map(rec => `
                    <div class="rec-card" onclick="window.location.href='vehicle-detail.html?id=${rec.id}'">
                        <div class="rec-img-wrap">
                            <img src="${rec.image}" alt="${rec.name}">
                            <span class="rec-year">${rec.year || '2024'}</span>
                        </div>
                        <div class="rec-info">
                            <h4 class="rec-name">${rec.name}</h4>
                            <div class="rec-price">${rec.price}</div>
                            <div class="rec-meta-row">
                                <span class="rec-meta-item">
                                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 12h18M3 6l9-3 9 3M3 18l9 3 9-3"/></svg>
                                    ${rec.kmDriven}
                                </span>
                                <span class="rec-meta-dot">·</span>
                                <span class="rec-meta-item">
                                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/></svg>
                                    ${rec.ownership}
                                </span>
                                <span class="rec-meta-dot">·</span>
                                <span class="rec-meta-item">⛽ ${rec.mileage}</span>
                            </div>
                        </div>
                    </div>
                `).join('')}
            </div>
        </div>
    `;

    // Populate modal name
    const modalName = document.getElementById('modalVehicleName');
    if (modalName) modalName.textContent = vehicle.name;

    // Set minimum date for date picker
    const dateInput = document.getElementById('testDriveDate');
    if (dateInput) {
        const today = new Date().toISOString().split('T')[0];
        dateInput.min = today;
    }

    syncWishlistButtonState();
    updateEmiCalculation();
}

// Image switching with smooth crossfade & scale
function switchDetailImg(index) {
    if (!currentVehicle) return;
    const mainImg = document.getElementById('mainDetailImg');
    if (mainImg) {
        mainImg.classList.add('img-switching');
        setTimeout(() => {
            mainImg.src = currentVehicle.images[index];
            mainImg.classList.remove('img-switching');
        }, 150);
    }
    document.querySelectorAll('#detailThumbs .detail-thumb').forEach((t, i) => {
        t.classList.toggle('active', i === index);
    });
}

function selectPill(groupId, el) {
    const group = document.getElementById(groupId);
    if (!group) return;
    group.querySelectorAll('.detail-pill').forEach(p => p.classList.remove('selected'));
    el.classList.add('selected');
}

// EMI Calculation Math
function updateEmiCalculation() {
    if (!currentVehicle) return;
    const rawPrice = currentVehicle.rawPrice || 250000;
    
    const dpSlider = document.getElementById('dpSlider');
    const tenureSlider = document.getElementById('tenureSlider');
    const rateSlider = document.getElementById('rateSlider');

    if (!dpSlider || !tenureSlider || !rateSlider) return;

    const dp = parseFloat(dpSlider.value);
    const tenureMonths = parseFloat(tenureSlider.value);
    const annualRate = parseFloat(rateSlider.value);

    document.getElementById('dpValDisp').textContent = `₹${dp.toLocaleString('en-IN')}`;
    document.getElementById('tenureValDisp').textContent = `${tenureMonths} Months`;
    document.getElementById('rateValDisp').textContent = `${annualRate}%`;

    const principal = Math.max(0, rawPrice - dp);
    const monthlyRate = annualRate / (12 * 100);
    
    let emi = 0;
    if (monthlyRate > 0 && principal > 0) {
        emi = Math.round((principal * monthlyRate * Math.pow(1 + monthlyRate, tenureMonths)) / (Math.pow(1 + monthlyRate, tenureMonths) - 1));
    } else {
        emi = Math.round(principal / tenureMonths);
    }

    const totalPayable = (emi * tenureMonths) + dp;
    const totalInterest = Math.max(0, (emi * tenureMonths) - principal);

    document.getElementById('emiCalcDisplay').textContent = `₹${emi.toLocaleString('en-IN')}/mo`;
    document.getElementById('principalLoanDisp').textContent = `₹${principal.toLocaleString('en-IN')}`;
    document.getElementById('interestPayableDisp').textContent = `₹${totalInterest.toLocaleString('en-IN')}`;
    document.getElementById('totalPayableDisp').textContent = `₹${totalPayable.toLocaleString('en-IN')}`;
}

// Test Drive Modal Handlers
function toggleTestDriveModal() {
    const modal = document.getElementById('testDriveModal');
    if (!modal) return;
    modal.classList.toggle('open');
}

function closeTestDriveModal(e) {
    if (e.target.id === 'testDriveModal') {
        e.target.classList.remove('open');
    }
}

function handleTestDriveSubmit(e) {
    e.preventDefault();
    const form = e.target;
    form.style.display = 'none';
    const msg = document.getElementById('modalSuccessMsg');
    if (msg) msg.style.display = 'block';

    setTimeout(() => {
        toggleTestDriveModal();
        form.reset();
        form.style.display = 'flex';
        if (msg) msg.style.display = 'none';
    }, 2500);
}

function toggleImageZoom() {
    const img = document.getElementById('mainDetailImg');
    if (img) img.classList.toggle('zoomed-full');
}

function shareVehiclePage() {
    if (navigator.share) {
        navigator.share({
            title: currentVehicle ? currentVehicle.name : 'King Motors',
            url: window.location.href
        }).catch(() => {});
    } else {
        navigator.clipboard.writeText(window.location.href);
        alert('Vehicle page link copied to clipboard!');
    }
}

function toggleDetailWishlist() {
    if (!currentVehicle) return;
    let wishlist = JSON.parse(localStorage.getItem('kmWishlist') || '[]');
    const exists = wishlist.findIndex(v => v.name === currentVehicle.name);
    const btn = document.getElementById('detailWishBtn');

    if (exists === -1) {
        wishlist.push({
            name: currentVehicle.name,
            price: currentVehicle.price,
            image: currentVehicle.images[0],
            year: currentVehicle.selectedYear,
            kmDriven: "—",
            ownership: "—"
        });
        btn.classList.add('active');
    } else {
        wishlist.splice(exists, 1);
        btn.classList.remove('active');
    }
    localStorage.setItem('kmWishlist', JSON.stringify(wishlist));
}

function injectVehicleSchema(vehicle) {
    if (!vehicle) return;
    document.title = `${vehicle.name} – Pre-Owned Vehicle in Trichy | King Motors`;

    // Remove existing dynamic schema if present
    const existing = document.getElementById('vehicle-schema');
    if (existing) existing.remove();

    const script = document.createElement('script');
    script.id = 'vehicle-schema';
    script.type = 'application/ld+json';
    const schema = {
        "@context": "https://schema.org/",
        "@type": ["Product", "Vehicle"],
        "name": vehicle.name,
        "image": vehicle.images && vehicle.images.length ? vehicle.images.map(img => img.startsWith('http') ? img : `https://kingmotors.shop/${img}`) : ["https://kingmotors.shop/images/kmlogo.png"],
        "description": `${vehicle.name} available for sale at King Motors Trichy. Fuel: ${vehicle.selectedFuel || 'Petrol'}, Mileage: ${vehicle.mileage || '—'}, Year: ${vehicle.selectedYear || '—'}.`,
        "offers": {
            "@type": "Offer",
            "url": window.location.href,
            "priceCurrency": "INR",
            "price": vehicle.rawPrice || 0,
            "priceValidUntil": "2027-12-31",
            "itemCondition": "https://schema.org/UsedCondition",
            "availability": "https://schema.org/InStock",
            "seller": {
                "@type": "AutoDealer",
                "name": "King Motors",
                "telephone": "+919095417471",
                "address": {
                    "@type": "PostalAddress",
                    "streetAddress": "33, 17, Pattabiraman Salai, Anna Nagar, Tennur",
                    "addressLocality": "Tiruchirappalli",
                    "postalCode": "620017",
                    "addressRegion": "Tamil Nadu",
                    "addressCountry": "IN"
                }
            }
        }
    };
    script.textContent = JSON.stringify(schema);
    document.head.appendChild(script);
}

function syncWishlistButtonState() {
    if (!currentVehicle) return;
    let wishlist = JSON.parse(localStorage.getItem('kmWishlist') || '[]');
    const exists = wishlist.findIndex(v => v.name === currentVehicle.name);
    const btn = document.getElementById('detailWishBtn');
    if (exists !== -1 && btn) btn.classList.add('active');
}

document.addEventListener('DOMContentLoaded', renderVehicleDetail);