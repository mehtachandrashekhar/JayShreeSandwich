import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { CATEGORIES, INITIAL_MENU } from './src/menuData.js';

const PORT = Number(process.env.PORT || 3001);
const STORE_FILE = path.join(os.tmpdir(), 'jayshree-sandwich-store.json');

function loadStore() {
  try {
    if (fs.existsSync(STORE_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(STORE_FILE, 'utf8'));
      return {
        orders: Array.isArray(parsed.orders) ? parsed.orders : [],
        menuItems: Array.isArray(parsed.menuItems) && parsed.menuItems.length > 0 ? parsed.menuItems : [...INITIAL_MENU]
      };
    }
  } catch (err) {
    console.error('Failed to load store:', err);
  }
  return { orders: [], menuItems: [...INITIAL_MENU] };
}

const state = loadStore();
const sseClients = new Set();

function persistStore() {
  try {
    fs.writeFileSync(STORE_FILE, JSON.stringify(state), 'utf8');
  } catch (err) {
    console.error('Failed to persist store:', err);
  }
}

function sortMenu(items) {
  return [...items].sort((a, b) => {
    const catDiff = CATEGORIES.indexOf(a.category) - CATEGORIES.indexOf(b.category);
    if (catDiff !== 0) return catDiff;
    return a.name.localeCompare(b.name);
  });
}

function broadcast(eventName, payload) {
  const frame = `event: ${eventName}\ndata: ${JSON.stringify(payload)}\n\n`;
  for (const res of sseClients) {
    try {
      res.write(frame);
    } catch {
      sseClients.delete(res);
    }
  }
}

function setCors(res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PATCH, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
}

function sendJson(res, status, data) {
  setCors(res);
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(data));
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
      if (raw.length > 1e6) reject(new Error('Body too large'));
    });
    req.on('end', () => {
      try {
        resolve(raw ? JSON.parse(raw) : {});
      } catch (err) {
        reject(err);
      }
    });
    req.on('error', reject);
  });
}

const server = http.createServer(async (req, res) => {
  setCors(res);
  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }

  const url = new URL(req.url || '/', `http://localhost:${PORT}`);
  const pathname = url.pathname;

  if (req.method === 'GET' && pathname === '/health') {
    sendJson(res, 200, { ok: true, orders: state.orders.length, menuItems: state.menuItems.length });
    return;
  }

  if (req.method === 'GET' && pathname === '/api/state') {
    sendJson(res, 200, {
      orders: [...state.orders].sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0)),
      menuItems: sortMenu(state.menuItems)
    });
    return;
  }

  if (req.method === 'GET' && pathname === '/api/orders') {
    sendJson(res, 200, [...state.orders].sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0)));
    return;
  }

  if (req.method === 'POST' && pathname === '/api/orders') {
    try {
      const body = await readBody(req);
      const customerName = String(body.customerName || '').trim();
      if (!customerName) {
        sendJson(res, 400, { error: 'Customer name is required' });
        return;
      }
      const order = {
        id: body.id || `ord-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        tableNumber: Number(body.tableNumber) || 1,
        tokenNumber: Number(body.tokenNumber) || Math.floor(100 + Math.random() * 900),
        customerName,
        kitchenNotes: String(body.kitchenNotes || ''),
        items: Array.isArray(body.items) ? body.items : [],
        totalAmount: Number(body.totalAmount) || 0,
        status: body.status || 'new',
        createdAt: Number(body.createdAt) || Date.now()
      };
      state.orders = [order, ...state.orders.filter((o) => o.id !== order.id)].slice(0, 500);
      persistStore();
      broadcast('orders', state.orders);
      sendJson(res, 201, order);
    } catch {
      sendJson(res, 400, { error: 'Invalid JSON payload' });
    }
    return;
  }

  if (req.method === 'PATCH' && pathname.startsWith('/api/orders/')) {
    const orderId = decodeURIComponent(pathname.slice('/api/orders/'.length));
    try {
      const body = await readBody(req);
      const idx = state.orders.findIndex((o) => o.id === orderId);
      if (idx === -1) {
        sendJson(res, 404, { error: 'Order not found' });
        return;
      }
      if (body.status) {
        state.orders[idx] = { ...state.orders[idx], status: body.status };
      }
      persistStore();
      broadcast('orders', state.orders);
      sendJson(res, 200, state.orders[idx]);
    } catch {
      sendJson(res, 400, { error: 'Invalid JSON payload' });
    }
    return;
  }

  if (req.method === 'GET' && pathname === '/api/menu') {
    sendJson(res, 200, sortMenu(state.menuItems));
    return;
  }

  if (req.method === 'POST' && pathname === '/api/menu') {
    try {
      const body = await readBody(req);
      const item = {
        id: body.id || `custom-${Date.now()}`,
        name: String(body.name || '').trim(),
        category: String(body.category || 'Special Sandwiches'),
        price: Number(body.price) || 0,
        desc: String(body.desc || 'Freshly prepared at Jayshree Sandwich, Kadi.'),
        bestseller: Boolean(body.bestseller),
        customizable: body.customizable || 'sandwich',
        available: body.available !== false
      };
      if (!item.name || item.price <= 0) {
        sendJson(res, 400, { error: 'Name and positive price required' });
        return;
      }
      state.menuItems = sortMenu([item, ...state.menuItems.filter((m) => m.id !== item.id)]);
      persistStore();
      broadcast('menu', state.menuItems);
      sendJson(res, 201, item);
    } catch {
      sendJson(res, 400, { error: 'Invalid JSON payload' });
    }
    return;
  }

  if (req.method === 'PATCH' && pathname.startsWith('/api/menu/')) {
    const itemId = decodeURIComponent(pathname.slice('/api/menu/'.length));
    try {
      const body = await readBody(req);
      const idx = state.menuItems.findIndex((m) => m.id === itemId);
      if (idx === -1) {
        sendJson(res, 404, { error: 'Menu item not found' });
        return;
      }
      const next = { ...state.menuItems[idx] };
      if (typeof body.available === 'boolean') next.available = body.available;
      if (typeof body.price === 'number' && body.price > 0) next.price = body.price;
      state.menuItems[idx] = next;
      persistStore();
      broadcast('menu', state.menuItems);
      sendJson(res, 200, next);
    } catch {
      sendJson(res, 400, { error: 'Invalid JSON payload' });
    }
    return;
  }

  if (req.method === 'GET' && pathname === '/api/events') {
    res.writeHead(200, {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      Connection: 'keep-alive',
      'Access-Control-Allow-Origin': '*'
    });
    res.write(`event: state\ndata: ${JSON.stringify({
      orders: [...state.orders].sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0)),
      menuItems: sortMenu(state.menuItems)
    })}\n\n`);
    sseClients.add(res);
    req.on('close', () => {
      sseClients.delete(res);
    });
    return;
  }

  sendJson(res, 404, { error: 'Not found' });
});

setInterval(() => {
  for (const res of sseClients) {
    try {
      res.write(': keepalive\n\n');
    } catch {
      sseClients.delete(res);
    }
  }
}, 20000);

server.listen(PORT, '0.0.0.0', () => {
  console.log(`Jayshree Sandwich API running on port ${PORT}`);
});
