const isAdmin = sessionStorage.getItem('isAdmin') === 'true';
if (isAdmin) document.body.classList.add('admin-mode');

const API = 'http://localhost:3000';

async function loadVehicles() {
    const container = document.getElementById('carrywebcontainer');
    container.innerHTML = '';

    try {
        const res      = await fetch(`${API}/api/vehicles`);
        const vehicles = await res.json();

        vehicles.forEach(v => {
            const mainImage = v.main_image
                ? `${API}${v.main_image}`
                : 'bikeimage.jpeg';

            const card = document.createElement('div');
            card.className = 'carryweb';
            card.setAttribute('data-id', v.id);
            card.onclick = (e) => goToDetails(e, card);
            card.innerHTML = `
                <button class="delete-btn" onclick="deleteCard(event, this, ${v.id})" title="Remove">
                    <span class="material-icons-outlined">delete</span>
                </button>
                <div class="imagecontainer">
                    <img src="${mainImage}" alt="${v.name}">
                </div>
                <div class="card-info">
                    <p class="card-name">${v.name}</p>
                    <p class="card-price">₹${Number(v.price).toLocaleString('en-IN')}</p>
                    <p class="card-type">${v.type}</p>
                    <p class="card-brand">King Motors</p>
                </div>
            `;
            container.appendChild(card);
        });
    } catch (err) {
        console.log('Could not load vehicles:', err.message);
    }
}

loadVehicles();

function goToDetails(event, card) {
    if (event.target.closest('.delete-btn')) return;
    const id = card.getAttribute('data-id');
    window.location.href = 'details.html?id=' + id;
}

async function deleteCard(event, btn, dbId) {
    event.stopPropagation();
    const card = btn.closest('.carryweb');
    try {
        await fetch(`${API}/api/vehicles/${dbId}`, { method: 'DELETE' });
    } catch (err) {
        console.log('Delete error:', err.message);
    }
    card.remove();
}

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

function previewFiles(event) {
    const files = Array.from(event.target.files).slice(0, 10);
    const strip = document.getElementById('previewStrip');
    strip.innerHTML = '';

    files.forEach(file => {
        const url = URL.createObjectURL(file);
        if (file.type.startsWith('video/')) {
            const vid = document.createElement('video');
            vid.src = url;
            vid.controls = true;
            vid.style.cssText = 'width:70px;height:55px;object-fit:cover;border-radius:8px;border:2px solid #058d5d;';
            strip.appendChild(vid);
        } else {
            const img = document.createElement('img');
            img.src = url;
            strip.appendChild(img);
        }
    });
}

async function submitVehicle() {
    const name      = document.getElementById('f-name').value.trim();
    const price     = document.getElementById('f-price').value.trim();
    const type      = document.getElementById('f-type').value;
    const model     = document.getElementById('f-model').value.trim();
    const year      = document.getElementById('f-year').value.trim();
    const condition = document.getElementById('f-condition').value.trim();
    const contact   = document.getElementById('f-contact').value.trim();
    const files     = document.getElementById('fileInput').files;

    if (!name || !price || !type || !model || !year || !condition) {
        alert('Please fill in all fields.');
        return;
    }

    const formData = new FormData();
    formData.append('name',             name);
    formData.append('price',            price);
    formData.append('type',             type);
    formData.append('model',            model);
    formData.append('year',             year);
    formData.append('condition_status', condition);
    formData.append('contact',          contact);

    // append ALL files under key 'media'
    Array.from(files).forEach(file => {
        formData.append('media', file);
    });

    try {
        const res  = await fetch(`${API}/api/vehicles`, {
            method: 'POST',
            body:   formData
        });
        const data = await res.json();

        if (data.success) {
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
            loadVehicles();
        } else {
            alert('Error: ' + (data.error || 'Could not save vehicle.'));
        }
    } catch (err) {
        alert('Server not reachable. Make sure node index.js is running.');
    }
}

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