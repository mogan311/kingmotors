require('dotenv').config();
const express = require('express');
const mysql   = require('mysql2');
const multer  = require('multer');
const cors    = require('cors');
const path    = require('path');

const app = express();
app.use(cors());
app.use(express.json());
app.use('/uploads', express.static('uploads'));
app.use(express.static('public'));

const db = mysql.createConnection({
    host:     process.env.DB_HOST,
    user:     process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME
});

db.connect(err => {
    if (err) { console.log('DB Error:', err.message); return; }
    console.log('MySQL connected successfully');
});

const storage = multer.diskStorage({
    destination: './uploads/',
    filename: (req, file, cb) => {
        cb(null, Date.now() + '_' + Math.random().toString(36).slice(2) + path.extname(file.originalname));
    }
});
const upload = multer({ storage, limits: { files: 10 } });

// ── GET all vehicles ─────────────────────────────────────────────
app.get('/api/vehicles', (req, res) => {
    const sql = `
        SELECT v.*, 
               (SELECT file_path FROM vehicle_media 
                WHERE vehicle_id = v.id AND is_main = 1 LIMIT 1) AS main_image
        FROM vehicles v 
        ORDER BY v.created_at DESC
    `;
    db.query(sql, (err, results) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(results);
    });
});

// ── GET single vehicle with all media ────────────────────────────
app.get('/api/vehicles/:id', (req, res) => {
    db.query('SELECT * FROM vehicles WHERE id = ?', [req.params.id], (err, results) => {
        if (err) return res.status(500).json({ error: err.message });
        if (results.length === 0) return res.status(404).json({ error: 'Not found' });

        const vehicle = results[0];

        db.query('SELECT * FROM vehicle_media WHERE vehicle_id = ? ORDER BY is_main DESC', 
            [req.params.id], (err2, media) => {
                if (err2) return res.status(500).json({ error: err2.message });
                vehicle.media = media;
                res.json(vehicle);
            }
        );
    });
});

// ── POST add vehicle with multiple files ─────────────────────────
app.post('/api/vehicles', upload.array('media', 10), (req, res) => {
    const { name, price, type, model, year, condition_status, contact } = req.body;

    const sql = `INSERT INTO vehicles 
        (name, price, type, model, year, condition_status, contact) 
        VALUES (?, ?, ?, ?, ?, ?, ?)`;

    db.query(sql, [name, price, type, model, year, condition_status, contact], (err, result) => {
        if (err) return res.status(500).json({ error: err.message });

        const vehicleId = result.insertId;
        const files = req.files;

        if (!files || files.length === 0) {
            return res.json({ success: true, id: vehicleId, main_image: null });
        }

        const mediaValues = files.map((file, index) => {
            const fileType = file.mimetype.startsWith('video') ? 'video' : 'image';
            const isMain   = index === 0 ? 1 : 0;
            return [vehicleId, '/uploads/' + file.filename, fileType, isMain];
        });

        const mediaSql = 'INSERT INTO vehicle_media (vehicle_id, file_path, file_type, is_main) VALUES ?';
        db.query(mediaSql, [mediaValues], (err2) => {
            if (err2) return res.status(500).json({ error: err2.message });
            res.json({ 
                success: true, 
                id: vehicleId, 
                main_image: '/uploads/' + files[0].filename 
            });
        });
    });
});

// ── DELETE vehicle ───────────────────────────────────────────────
app.delete('/api/vehicles/:id', (req, res) => {
    db.query('DELETE FROM vehicles WHERE id = ?', [req.params.id], (err) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ success: true });
    });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`));