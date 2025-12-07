// Backend Server for Earning Platform
// This server handles all data storage and syncs across devices
// Run with: node server.js

const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const cors = require('cors');
const bodyParser = require('body-parser');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname)));

// Database setup
const dbPath = path.join(__dirname, 'database.sqlite');
const db = new sqlite3.Database(dbPath, (err) => {
    if (err) {
        console.error('Error opening database:', err);
    } else {
        console.log('✅ Connected to SQLite database');
        initializeDatabase();
    }
});

// Initialize database tables
function initializeDatabase() {
    // Users table
    db.run(`CREATE TABLE IF NOT EXISTS users (
        id TEXT PRIMARY KEY,
        username TEXT UNIQUE NOT NULL,
        email TEXT UNIQUE NOT NULL,
        password TEXT NOT NULL,
        coins INTEGER DEFAULT 0,
        status TEXT DEFAULT 'pending',
        isAdmin INTEGER DEFAULT 0,
        registeredAt TEXT,
        lastActive TEXT,
        signupBonusReceived INTEGER DEFAULT 0
    )`, (err) => {
        if (err) console.error('Error creating users table:', err);
    });

    // Withdrawal requests
    db.run(`CREATE TABLE IF NOT EXISTS withdrawalRequests (
        id TEXT PRIMARY KEY,
        userId TEXT NOT NULL,
        amount INTEGER NOT NULL,
        method TEXT NOT NULL,
        account TEXT NOT NULL,
        status TEXT DEFAULT 'pending',
        createdAt TEXT,
        FOREIGN KEY (userId) REFERENCES users(id)
    )`, (err) => {
        if (err) console.error('Error creating withdrawalRequests table:', err);
    });

    // Payment requests
    db.run(`CREATE TABLE IF NOT EXISTS paymentRequests (
        id TEXT PRIMARY KEY,
        userId TEXT NOT NULL,
        amount INTEGER NOT NULL,
        method TEXT NOT NULL,
        account TEXT NOT NULL,
        status TEXT DEFAULT 'pending',
        createdAt TEXT,
        FOREIGN KEY (userId) REFERENCES users(id)
    )`, (err) => {
        if (err) console.error('Error creating paymentRequests table:', err);
    });

    // Tournament registrations
    db.run(`CREATE TABLE IF NOT EXISTS tournamentRegistrations (
        id TEXT PRIMARY KEY,
        userId TEXT NOT NULL,
        tournamentId TEXT NOT NULL,
        tournamentName TEXT NOT NULL,
        entryFee INTEGER NOT NULL,
        registeredAt TEXT,
        FOREIGN KEY (userId) REFERENCES users(id)
    )`, (err) => {
        if (err) console.error('Error creating tournamentRegistrations table:', err);
    });

    // Custom pages
    db.run(`CREATE TABLE IF NOT EXISTS customPages (
        id TEXT PRIMARY KEY,
        userId TEXT NOT NULL,
        pages TEXT NOT NULL,
        lastUpdated TEXT,
        FOREIGN KEY (userId) REFERENCES users(id)
    )`, (err) => {
        if (err) console.error('Error creating customPages table:', err);
    });

    // Payment QR codes
    db.run(`CREATE TABLE IF NOT EXISTS paymentQRCodes (
        userId TEXT PRIMARY KEY,
        qrCode TEXT,
        lastUpdated TEXT,
        FOREIGN KEY (userId) REFERENCES users(id)
    )`, (err) => {
        if (err) console.error('Error creating paymentQRCodes table:', err);
    });

    // App settings (admin password, etc.)
    db.run(`CREATE TABLE IF NOT EXISTS appSettings (
        key TEXT PRIMARY KEY,
        value TEXT NOT NULL
    )`, (err) => {
        if (err) console.error('Error creating appSettings table:', err);
        else {
            // Set default admin password
            db.run(`INSERT OR IGNORE INTO appSettings (key, value) VALUES ('adminPassword', 'admin123')`);
        }
    });

    console.log('✅ Database tables initialized');
}

// ========== USER AUTHENTICATION ==========

// Register new user
app.post('/api/register', (req, res) => {
    const { username, email, password } = req.body;
    
    if (!username || !email || !password) {
        return res.status(400).json({ error: 'All fields are required' });
    }

    const userId = 'user_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
    const registeredAt = new Date().toISOString();

    db.run(
        `INSERT INTO users (id, username, email, password, coins, registeredAt, signupBonusReceived)
         VALUES (?, ?, ?, ?, 10, ?, 1)`,
        [userId, username, email, password, registeredAt],
        function(err) {
            if (err) {
                if (err.message.includes('UNIQUE constraint')) {
                    return res.status(400).json({ error: 'Username or email already exists' });
                }
                return res.status(500).json({ error: 'Registration failed' });
            }
            
            res.json({
                success: true,
                user: {
                    id: userId,
                    username,
                    email,
                    coins: 10,
                    status: 'pending',
                    registeredAt,
                    signupBonusReceived: true
                }
            });
        }
    );
});

// Login
app.post('/api/login', (req, res) => {
    const { emailOrUsername, password } = req.body;

    if (!emailOrUsername || !password) {
        return res.status(400).json({ error: 'Email/username and password are required' });
    }

    // Check for admin login
    db.get('SELECT value FROM appSettings WHERE key = ?', ['adminPassword'], (err, row) => {
        const adminPassword = row ? row.value : 'admin123';
        
        if (emailOrUsername === 'admin' && password === adminPassword) {
            return res.json({
                success: true,
                user: {
                    id: 'admin',
                    username: 'admin',
                    email: 'admin@gamehub.com',
                    coins: 999999,
                    status: 'approved',
                    isAdmin: true
                }
            });
        }

        // Regular user login
        db.get(
            `SELECT * FROM users WHERE (email = ? OR username = ?) AND password = ?`,
            [emailOrUsername, emailOrUsername, password],
            (err, user) => {
                if (err) {
                    return res.status(500).json({ error: 'Login failed' });
                }
                
                if (!user) {
                    return res.status(401).json({ error: 'Invalid credentials' });
                }

                // Update last active
                db.run('UPDATE users SET lastActive = ? WHERE id = ?', 
                    [new Date().toISOString(), user.id]);

                res.json({
                    success: true,
                    user: {
                        id: user.id,
                        username: user.username,
                        email: user.email,
                        coins: user.coins,
                        status: user.status,
                        isAdmin: user.isAdmin === 1,
                        registeredAt: user.registeredAt,
                        signupBonusReceived: user.signupBonusReceived === 1
                    }
                });
            }
        );
    });
});

// Get user by ID
app.get('/api/user/:userId', (req, res) => {
    const { userId } = req.params;

    if (userId === 'admin') {
        return res.json({
            id: 'admin',
            username: 'admin',
            email: 'admin@gamehub.com',
            coins: 999999,
            status: 'approved',
            isAdmin: true
        });
    }

    db.get('SELECT * FROM users WHERE id = ?', [userId], (err, user) => {
        if (err) {
            return res.status(500).json({ error: 'Error fetching user' });
        }
        
        if (!user) {
            return res.status(404).json({ error: 'User not found' });
        }

        res.json({
            id: user.id,
            username: user.username,
            email: user.email,
            coins: user.coins,
            status: user.status,
            isAdmin: user.isAdmin === 1,
            registeredAt: user.registeredAt,
            signupBonusReceived: user.signupBonusReceived === 1
        });
    });
});

// Get all users (admin only)
app.get('/api/users', (req, res) => {
    db.all('SELECT id, username, email, coins, status, registeredAt, lastActive FROM users ORDER BY registeredAt DESC', 
        [], (err, users) => {
        if (err) {
            return res.status(500).json({ error: 'Error fetching users' });
        }
        res.json(users);
    });
});

// Update user coins
app.put('/api/user/:userId/coins', (req, res) => {
    const { userId } = req.params;
    const { coins } = req.body;

    if (userId === 'admin') {
        return res.json({ success: true });
    }

    db.run('UPDATE users SET coins = ?, lastActive = ? WHERE id = ?',
        [coins, new Date().toISOString(), userId],
        function(err) {
            if (err) {
                return res.status(500).json({ error: 'Error updating coins' });
            }
            res.json({ success: true, coins });
        }
    );
});

// Update user status (admin only)
app.put('/api/user/:userId/status', (req, res) => {
    const { userId } = req.params;
    const { status } = req.body;

    db.run('UPDATE users SET status = ? WHERE id = ?', [status, userId], (err) => {
        if (err) {
            return res.status(500).json({ error: 'Error updating status' });
        }
        res.json({ success: true });
    });
});

// ========== WITHDRAWAL REQUESTS ==========

app.get('/api/user/:userId/withdrawals', (req, res) => {
    const { userId } = req.params;
    
    db.all('SELECT * FROM withdrawalRequests WHERE userId = ? ORDER BY createdAt DESC',
        [userId], (err, requests) => {
        if (err) {
            return res.status(500).json({ error: 'Error fetching withdrawals' });
        }
        res.json(requests);
    });
});

app.post('/api/user/:userId/withdrawals', (req, res) => {
    const { userId } = req.params;
    const { amount, method, account } = req.body;

    const id = 'withdrawal_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
    const createdAt = new Date().toISOString();

    db.run(
        `INSERT INTO withdrawalRequests (id, userId, amount, method, account, status, createdAt)
         VALUES (?, ?, ?, ?, ?, 'pending', ?)`,
        [id, userId, amount, method, account, createdAt],
        function(err) {
            if (err) {
                return res.status(500).json({ error: 'Error creating withdrawal request' });
            }
            res.json({ success: true, id });
        }
    );
});

app.get('/api/withdrawals', (req, res) => {
    db.all(`SELECT wr.*, u.username, u.email 
            FROM withdrawalRequests wr 
            JOIN users u ON wr.userId = u.id 
            ORDER BY wr.createdAt DESC`,
        [], (err, requests) => {
        if (err) {
            return res.status(500).json({ error: 'Error fetching withdrawals' });
        }
        res.json(requests);
    });
});

app.put('/api/withdrawals/:id/status', (req, res) => {
    const { id } = req.params;
    const { status } = req.body;

    db.run('UPDATE withdrawalRequests SET status = ? WHERE id = ?', [status, id], (err) => {
        if (err) {
            return res.status(500).json({ error: 'Error updating withdrawal status' });
        }
        res.json({ success: true });
    });
});

// ========== PAYMENT REQUESTS ==========

app.get('/api/user/:userId/payments', (req, res) => {
    const { userId } = req.params;
    
    db.all('SELECT * FROM paymentRequests WHERE userId = ? ORDER BY createdAt DESC',
        [userId], (err, requests) => {
        if (err) {
            return res.status(500).json({ error: 'Error fetching payments' });
        }
        res.json(requests);
    });
});

app.post('/api/user/:userId/payments', (req, res) => {
    const { userId } = req.params;
    const { amount, method, account } = req.body;

    const id = 'payment_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
    const createdAt = new Date().toISOString();

    db.run(
        `INSERT INTO paymentRequests (id, userId, amount, method, account, status, createdAt)
         VALUES (?, ?, ?, ?, ?, 'pending', ?)`,
        [id, userId, amount, method, account, createdAt],
        function(err) {
            if (err) {
                return res.status(500).json({ error: 'Error creating payment request' });
            }
            res.json({ success: true, id });
        }
    );
});

app.get('/api/payments', (req, res) => {
    db.all(`SELECT pr.*, u.username, u.email 
            FROM paymentRequests pr 
            JOIN users u ON pr.userId = u.id 
            ORDER BY pr.createdAt DESC`,
        [], (err, requests) => {
        if (err) {
            return res.status(500).json({ error: 'Error fetching payments' });
        }
        res.json(requests);
    });
});

app.put('/api/payments/:id/status', (req, res) => {
    const { id } = req.params;
    const { status } = req.body;

    db.run('UPDATE paymentRequests SET status = ? WHERE id = ?', [status, id], (err) => {
        if (err) {
            return res.status(500).json({ error: 'Error updating payment status' });
        }
        res.json({ success: true });
    });
});

// ========== PAYMENT QR CODE ==========

app.get('/api/user/:userId/payment-qr', (req, res) => {
    const { userId } = req.params;
    
    db.get('SELECT qrCode FROM paymentQRCodes WHERE userId = ?', [userId], (err, row) => {
        if (err) {
            return res.status(500).json({ error: 'Error fetching QR code' });
        }
        res.json({ qrCode: row ? row.qrCode : null });
    });
});

app.post('/api/user/:userId/payment-qr', (req, res) => {
    const { userId } = req.params;
    const { qrCode } = req.body;

    db.run(
        `INSERT OR REPLACE INTO paymentQRCodes (userId, qrCode, lastUpdated)
         VALUES (?, ?, ?)`,
        [userId, qrCode, new Date().toISOString()],
        function(err) {
            if (err) {
                return res.status(500).json({ error: 'Error saving QR code' });
            }
            res.json({ success: true });
        }
    );
});

// ========== TOURNAMENT REGISTRATIONS ==========

app.get('/api/user/:userId/tournaments', (req, res) => {
    const { userId } = req.params;
    
    db.all('SELECT * FROM tournamentRegistrations WHERE userId = ? ORDER BY registeredAt DESC',
        [userId], (err, registrations) => {
        if (err) {
            return res.status(500).json({ error: 'Error fetching tournaments' });
        }
        res.json(registrations);
    });
});

app.post('/api/user/:userId/tournaments', (req, res) => {
    const { userId } = req.params;
    const { tournamentId, tournamentName, entryFee } = req.body;

    const id = 'tournament_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
    const registeredAt = new Date().toISOString();

    db.run(
        `INSERT INTO tournamentRegistrations (id, userId, tournamentId, tournamentName, entryFee, registeredAt)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [id, userId, tournamentId, tournamentName, entryFee, registeredAt],
        function(err) {
            if (err) {
                return res.status(500).json({ error: 'Error registering for tournament' });
            }
            res.json({ success: true, id });
        }
    );
});

// ========== CUSTOM PAGES ==========

app.get('/api/user/:userId/custom-pages', (req, res) => {
    const { userId } = req.params;
    
    db.get('SELECT pages FROM customPages WHERE userId = ?', [userId], (err, row) => {
        if (err) {
            return res.status(500).json({ error: 'Error fetching custom pages' });
        }
        res.json({ pages: row ? JSON.parse(row.pages) : [] });
    });
});

app.post('/api/user/:userId/custom-pages', (req, res) => {
    const { userId } = req.params;
    const { pages } = req.body;

    db.run(
        `INSERT OR REPLACE INTO customPages (userId, pages, lastUpdated)
         VALUES (?, ?, ?)`,
        [userId, JSON.stringify(pages), new Date().toISOString()],
        function(err) {
            if (err) {
                return res.status(500).json({ error: 'Error saving custom pages' });
            }
            res.json({ success: true });
        }
    );
});

// ========== ADMIN SETTINGS ==========

app.get('/api/admin/password', (req, res) => {
    db.get('SELECT value FROM appSettings WHERE key = ?', ['adminPassword'], (err, row) => {
        if (err) {
            return res.status(500).json({ error: 'Error fetching admin password' });
        }
        res.json({ password: row ? row.value : 'admin123' });
    });
});

app.put('/api/admin/password', (req, res) => {
    const { password } = req.body;

    db.run(
        `INSERT OR REPLACE INTO appSettings (key, value) VALUES ('adminPassword', ?)`,
        [password],
        function(err) {
            if (err) {
                return res.status(500).json({ error: 'Error updating admin password' });
            }
            res.json({ success: true });
        }
    );
});

// ========== MAIN ROUTE ==========

app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'index.html'));
});

// Start server
app.listen(PORT, () => {
    console.log(`🚀 Server running on http://localhost:${PORT}`);
    console.log(`📊 Database: ${dbPath}`);
    console.log(`✅ Backend API ready! Data will sync across all devices.`);
});

// Graceful shutdown
process.on('SIGINT', () => {
    db.close((err) => {
        if (err) {
            console.error(err.message);
        }
        console.log('Database connection closed.');
        process.exit(0);
    });
});
