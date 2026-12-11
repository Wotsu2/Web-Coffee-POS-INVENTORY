const express = require('express');
const cors = require('cors');
const Database = require('better-sqlite3');
const nodemailer = require('nodemailer');
const jwt = require('jsonwebtoken');
require('dotenv').config();

const app = express();
app.use(cors());
app.use(express.json());

const db = new Database('database.sqlite');

// --- DATABASE SETUP ---
db.exec(`
  CREATE TABLE IF NOT EXISTS orders (
    id INTEGER PRIMARY KEY AUTOINCREMENT, customer_name TEXT, email TEXT, total_amount REAL, items TEXT, payment_status TEXT, order_status TEXT DEFAULT 'Pending', created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );
  CREATE TABLE IF NOT EXISTS subscribers (
    id INTEGER PRIMARY KEY AUTOINCREMENT, email TEXT UNIQUE, discount_code TEXT, created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );
  CREATE TABLE IF NOT EXISTS menu (
    id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT, price REAL, category TEXT, stock INTEGER DEFAULT 50, img TEXT
  );
  CREATE TABLE IF NOT EXISTS settings (
    id INTEGER PRIMARY KEY AUTOINCREMENT, store_status TEXT DEFAULT 'Open'
  );
`);

const checkSettings = db.prepare('SELECT * FROM settings').get();
if (!checkSettings) db.prepare('INSERT INTO settings (store_status) VALUES (?)').run('Open');

const checkMenu = db.prepare('SELECT * FROM menu').get();
if (!checkMenu) {
  const defaultMenu = [
    { id: 1, name: 'Espresso', price: 120, category: 'hot', stock: 50, img: 'https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?q=80&w=600&auto=format&fit=crop' },
    { id: 2, name: 'Americano', price: 150, category: 'hot', stock: 50, img: 'https://images.unsplash.com/photo-1551030173-122aabc4489c?q=80&w=600&auto=format&fit=crop' },
    { id: 3, name: 'Cappuccino', price: 180, category: 'hot', stock: 50, img: 'https://images.unsplash.com/photo-1572442388796-11668a67e53d?q=80&w=600&auto=format&fit=crop' },
    { id: 4, name: 'Latte', price: 180, category: 'hot', stock: 50, img: 'https://images.unsplash.com/photo-1497935586351-b67a49e012bf?q=80&w=600&auto=format&fit=crop' },
  ];
  const insertMenu = db.prepare('INSERT INTO menu (id, name, price, category, stock, img) VALUES (?, ?, ?, ?, ?, ?)');
  defaultMenu.forEach(item => insertMenu.run(item.id, item.name, item.price, item.category, item.stock, item.img));
}

const ADMIN_SECRET = process.env.ADMIN_SECRET || 'super_secret_admin_key_123';
const transporter = nodemailer.createTransport({ service: 'gmail', auth: { user: process.env.EMAIL_USER, pass: process.env.EMAIL_PASS } });

app.post('/api/admin/login', (req, res) => {
  const { username, password } = req.body;
  if (username === 'admin' && password === 'admin123') {
    res.json({ success: true, token: jwt.sign({ role: 'admin' }, ADMIN_SECRET, { expiresIn: '1d' }) });
  } else {
    res.status(401).json({ success: false, message: "Invalid credentials" });
  }
});

const authenticateAdmin = (req, res, next) => {
  const token = req.headers.authorization?.split(' ')[1];
  if (!token) return res.status(401).json({ error: "Unauthorized" });
  try { jwt.verify(token, ADMIN_SECRET); next(); } catch (err) { res.status(401).json({ error: "Invalid token" }); }
};

// --- NEW: SSE STREAM FOR LIVE ORDERS ---
app.get('/api/admin/stream', (req, res) => {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');

  const interval = setInterval(() => { res.write(': keep-alive\n\n'); }, 20000);

  app.on('newOrder', () => { res.write(`data: new_order\n\n`); });

  req.on('close', () => clearInterval(interval));
});

app.get('/api/admin/sales', authenticateAdmin, (req, res) => {
  const { period } = req.query;
  let dateFilter = "WHERE order_status != 'Refunded'";
  if (period === 'day') dateFilter += " AND date(created_at) = date('now')";
  else if (period === 'week') dateFilter += " AND created_at >= date('now', '-7 days')";
  else if (period === 'month') dateFilter += " AND created_at >= date('now', '-30 days')";
  else if (period === 'year') dateFilter += " AND created_at >= date('now', '-1 year')";
  
  const sales = db.prepare(`SELECT * FROM orders ${dateFilter} ORDER BY created_at DESC`).all();
  res.json({ sales, totalRevenue: sales.reduce((sum, order) => sum + order.total_amount, 0), orderCount: sales.length });
});

app.get('/api/admin/top-items', authenticateAdmin, (req, res) => {
  try {
    const orders = db.prepare("SELECT items FROM orders WHERE order_status != 'Refunded'").all();
    const itemCounts = {};
    orders.forEach(order => {
      const parsedItems = JSON.parse(order.items);
      parsedItems.forEach(item => {
        if (!itemCounts[item.id]) itemCounts[item.id] = 0;
        itemCounts[item.id] += item.qty;
      });
    });
    const sortedItems = Object.keys(itemCounts).map(id => ({ id: Number(id), qty: itemCounts[id] })).sort((a, b) => b.qty - a.qty);
    res.json(sortedItems);
  } catch (error) { res.status(500).json({ error: "Database error" }); }
});

app.get('/api/admin/orders', authenticateAdmin, (req, res) => {
  res.json(db.prepare("SELECT * FROM orders WHERE order_status NOT IN ('Completed', 'Refunded') ORDER BY created_at ASC").all());
});

app.patch('/api/admin/orders/:id', authenticateAdmin, (req, res) => {
  const { status } = req.body;
  const orderId = req.params.id;
  try {
    db.prepare('UPDATE orders SET order_status = ? WHERE id = ?').run(status, orderId);
    if (status === 'Completed') {
      const order = db.prepare('SELECT items FROM orders WHERE id = ?').get(orderId);
      if (order) {
        const items = JSON.parse(order.items);
        items.forEach((item) => {
          db.prepare('UPDATE menu SET stock = MAX(0, stock - ?) WHERE id = ?').run(item.qty, item.id);
        });
      }
    }
    res.json({ success: true });
  } catch (error) { res.status(500).json({ error: "Database error" }); }
});

app.get('/api/admin/subscribers', authenticateAdmin, (req, res) => {
  res.json(db.prepare('SELECT * FROM subscribers ORDER BY created_at DESC').all());
});

app.get('/api/admin/settings', authenticateAdmin, (req, res) => res.json(db.prepare('SELECT * FROM settings WHERE id = 1').get()));
app.patch('/api/admin/settings', authenticateAdmin, (req, res) => { db.prepare('UPDATE settings SET store_status = ? WHERE id = 1').run(req.body.status); res.json({ success: true }); });

app.get('/api/admin/menu', authenticateAdmin, (req, res) => res.json(db.prepare('SELECT * FROM menu').all()));
app.post('/api/admin/menu', authenticateAdmin, (req, res) => {
  const { name, price, category, stock, img } = req.body;
  const info = db.prepare('INSERT INTO menu (name, price, category, stock, img) VALUES (?, ?, ?, ?, ?)').run(name, price, category, stock, img);
  res.json({ success: true, id: info.lastInsertRowid });
});
app.patch('/api/admin/menu/:id', authenticateAdmin, (req, res) => { db.prepare('UPDATE menu SET stock = ? WHERE id = ?').run(req.body.stock, req.params.id); res.json({ success: true }); });
app.delete('/api/admin/menu/:id', authenticateAdmin, (req, res) => { db.prepare('DELETE FROM menu WHERE id = ?').run(req.params.id); res.json({ success: true }); });

app.get('/api/admin/backup', authenticateAdmin, (req, res) => {
  res.download('./database.sqlite', 'immortal_blend_backup.sqlite');
});

app.get('/api/public/menu', (req, res) => res.json(db.prepare('SELECT * FROM menu').all()));
app.get('/api/public/status', (req, res) => res.json(db.prepare('SELECT store_status FROM settings WHERE id = 1').get()));

app.post('/api/checkout', (req, res) => {
  const { name, email, cart, total, discountCode } = req.body;
  if (!name || !cart || cart.length === 0) return res.status(400).json({ error: "Missing fields" });
  let finalTotal = total;
  let discountApplied = false;
  if (discountCode) {
    const subscriber = db.prepare('SELECT * FROM subscribers WHERE discount_code = ?').get(discountCode.trim().toUpperCase());
    if (subscriber) { finalTotal = total * 0.9; discountApplied = true; }
  }
  try {
    const info = db.prepare(`INSERT INTO orders (customer_name, email, total_amount, items, payment_status) VALUES (?, ?, ?, ?, ?)`).run(name, email || "N/A", finalTotal.toFixed(2), JSON.stringify(cart), "Paid");
    
    // BROADCAST TO ADMIN DASHBOARD
    app.emit('newOrder'); 
    
    res.json({ success: true, orderId: info.lastInsertRowid, finalTotal: finalTotal.toFixed(2), discountApplied });
  } catch (error) { res.status(500).json({ error: "Database error" }); }
});

app.post('/api/subscribe', (req, res) => {
  const { email } = req.body;
  if (!email) return res.status(400).json({ error: "Email required" });
  try {
    const existing = db.prepare('SELECT * FROM subscribers WHERE email = ?').get(email);
    if (existing) return res.status(400).json({ success: false, message: "Already subscribed." });
    const code = 'BLEND10-' + Math.random().toString(36).substring(2, 8).toUpperCase();
    db.prepare('INSERT INTO subscribers (email, discount_code) VALUES (?, ?)').run(email, code);
    res.json({ success: true, discountCode: code });
  } catch (error) { res.status(500).json({ error: "Database error" }); }
});

app.post('/api/contact', async (req, res) => {
  const { name, email, message } = req.body;
  if (!name || !email || !message) return res.status(400).json({ error: "All fields required" });
  try {
    await transporter.sendMail({ from: process.env.EMAIL_USER, to: 'mjnaofumi@gmail.com', replyTo: email, subject: `New Message from ${name}`, html: `<p><strong>Name:</strong> ${name}</p><p><strong>Email:</strong> ${email}</p><p><strong>Message:</strong> ${message}</p>` });
    res.json({ success: true });
  } catch (error) { res.status(500).json({ error: "Email failed" }); }
});

app.listen(5000, () => console.log('Backend running on http://localhost:5000'));