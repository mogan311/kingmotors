// ── Admin check — clears on tab/browser close ────────────────────
const isAdmin = sessionStorage.getItem('isAdmin') === 'true';
if (isAdmin) document.body.classList.add('admin-mode');

// ── Navigate to details ──────────────────────────────────────────
function goToDetails(event, card) {
    if (event.target.closest('.delete-btn')) return;
    const id = card.getAttribute('data-id');
    window.location.href = 'details.html?id=' + id;
}

// ── Delete card ──────────────────────────────────────────────────
function deleteCard(event, btn) {
    event.stopPropagation();
    const card = btn.closest('.carryweb');
    card.remove();
}

// ── Add modal ────────────────────────────────────────────────────
function openAddModal() {
    document.getElementById('addOverlay').classList.add('active');
    document.body.style.overflow = 'hidden';
}

function closeAddModal() {
    document.getElementById('addOverlay').classList.remove('active');
    document.body.style.overflow = '';
}

function closeOnOverlay(event) {
    if (event.target === document.getElementById('addOverlay')) closeAddModal();
}

// ── Preview uploaded files ───────────────────────────────────────
function previewFiles(event) {
    const files = Array.from(event.target.files).slice(0, 10);
    const strip = document.getElementById('previewStrip');
    strip.innerHTML = '';

    files.forEach(file => {
        const url = URL.createObjectURL(file);
        if (file.type.startsWith('video/')) {
            const vid = document.createElement('video');
            vid.src = url;
            strip.appendChild(vid);
        } else {
            const img = document.createElement('img');
            img.src = url;
            strip.appendChild(img);
        }
    });
}

// ── Submit new vehicle card ──────────────────────────────────────
function submitVehicle() {
    const name      = document.getElementById('f-name').value.trim();
    const price     = document.getElementById('f-price').value.trim();
    const type      = document.getElementById('f-type').value;
    const model     = document.getElementById('f-model').value.trim();
    const year      = document.getElementById('f-year').value.trim();
    const condition = document.getElementById('f-condition').value.trim();
    const files     = document.getElementById('fileInput').files;

    if (!name || !price || !type || !model || !year || !condition) {
        alert('Please fill in all fields.');
        return;
    }

    const firstImage = files.length > 0
        ? URL.createObjectURL(files[0])
        : 'bikeimage.jpeg';

    const container = document.getElementById('carrywebcontainer');
    const id        = 'vehicle_' + Date.now();

    const card = document.createElement('div');
    card.className = 'carryweb';
    card.setAttribute('data-id', id);
    card.onclick = (e) => goToDetails(e, card);
    card.innerHTML = `
        <button class="delete-btn" onclick="deleteCard(event, this)" title="Remove">
            <span class="material-icons-outlined">delete</span>
        </button>
        <div class="imagecontainer">
            <img src="${firstImage}" alt="${name}">
        </div>
        <div class="card-info">
            <p class="card-name">${name}</p>
            <p class="card-price">₹${Number(price).toLocaleString('en-IN')}</p>
            <p class="card-type">${type}</p>
            <p class="card-brand">King Motors</p>
        </div>
    `;

    container.appendChild(card);
    closeAddModal();

    document.getElementById('f-name').value      = '';
    document.getElementById('f-price').value     = '';
    document.getElementById('f-type').value      = '';
    document.getElementById('f-model').value     = '';
    document.getElementById('f-year').value      = '';
    document.getElementById('f-condition').value = '';
    document.getElementById('f-contact').value   = '';
    document.getElementById('fileInput').value   = '';
    document.getElementById('previewStrip').innerHTML = '';
}

// ── Sidebar (mobile) ─────────────────────────────────────────────
function openSidebar() {
    document.getElementById('sidebar').classList.add('open');
    document.getElementById('sidebarOverlay').classList.add('open');
    document.body.style.overflow = 'hidden';
}

function closeSidebar() {
    document.getElementById('sidebar').classList.remove('open');
    document.getElementById('sidebarOverlay').classList.remove('open');
    document.body.style.overflow = '';
}