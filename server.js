import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { CATEGORIES, INITIAL_MENU } from './src/menuData.js';

const PORT = Number(process.env.PORT || 3001);
const STORE_FILE = path.join(os.tmpdir(), 'jayshree-sandwich-store.json');

const VALID_ORDER_STATUSES = new Set(['new', 'preparing', 'served', 'completed', 'cancelled']);
const ALLOWED_TRANSITIONS = {
  new: new Set(['preparing', 'cancelled']),
  preparing: new Set(['served', 'cancelled']),
  served: new Set(['completed', 'cancelled']),
  completed: new Set(),
  cancelled: new Set()
};
const VALID_CUSTOMIZABLE = new Set(['none', 'sandwich', 'vadapav', 'burger', 'pizza', 'puff']);
const VALID_CATEGORIES = new Set(CATEGORIES.filter((c) => c !== 'All'));

function getIstDateKey(ts = Date.now()) {
  // IST is UTC+05:30
  const ist = new Date(ts + 5.5 * 60 * 60 * 1000);
  return ist.toISOString().slice(0, 10);
}

function loadStore() {
  const today = getIstDateKey();
  try {
    if (fs.existsSync(STORE_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(STORE_FILE, 'utf8'));
      const orders = Array.isArray(parsed.orders) ? parsed.orders : [];
      const menuItems =
        Array.isArray(parsed.menuItems) && parsed.menuItems.length > 0 ? parsed.menuItems : [...INITIAL_MENU];
      const tokenSeq =
        parsed.tokenSeq && parsed.tokenSeq.date === today && Number.isInteger(parsed.tokenSeq.seq)
          ? parsed.tokenSeq
          : { date: today, seq: 100 };
      return { orders, menuItems, tokenSeq };
    }
  } catch (err) {
    console.error('Failed to load store:', err);
  }
  return { orders: [], menuItems: [...INITIAL_MENU], tokenSeq: { date: today, seq: 100 } };
}

const state = loadStore();
const sseClients = new Set();

function nextSequentialToken() {
  const today = getIstDateKey();
  if (!state.tokenSeq || state.tokenSeq.date !== today) {
    state.tokenSeq = { date: today, seq: 100 };
  }
  state.tokenSeq.seq += 1;
  return state.tokenSeq.seq;
}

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
    sendJson(res, 200, {
      ok: true,
      orders: state.orders.length,
      menuItems: state.menuItems.length,
      tokenSeq: state.tokenSeq
    });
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

      const customerName = String(body.customerName || '').trim().slice(0, 40);
      if (customerName.length < 2) {
        sendJson(res, 400, { error: 'Customer name must be at least 2 characters.' });
        return;
      }

      const tableNumber = Number(body.tableNumber);
      if (!Number.isInteger(tableNumber) || tableNumber < 1 || tableNumber > 50) {
        sendJson(res, 400, { error: 'Table number must be an integer between 1 and 50.' });
        return;
      }

      if (!Array.isArray(body.items) || body.items.length === 0) {
        sendJson(res, 400, { error: 'Order must contain at least one item.' });
        return;
      }

      const sanitizedItems = [];
      let computedTotal = 0;
      for (const rawItem of body.items) {
        const name = String(rawItem?.name || '').trim();
        const qty = Number(rawItem?.qty);
        const unitPrice = Number(rawItem?.unitPrice);
        const itemId = rawItem?.itemId ? String(rawItem.itemId) : null;
        const mods = Array.isArray(rawItem?.mods)
          ? rawItem.mods.map((m) => String(m).trim()).filter(Boolean).slice(0, 10)
          : [];

        if (!name || !Number.isInteger(qty) || qty < 1 || qty > 50 || !Number.isFinite(unitPrice) || unitPrice <= 0) {
          sendJson(res, 400, { error: 'Order contains an invalid item quantity or price.' });
          return;
        }

        const matchedMenu = state.menuItems.find((m) => (itemId && m.id === itemId) || m.name === name);
        if (matchedMenu && matchedMenu.available === false) {
          sendJson(res, 409, { error: `${matchedMenu.name} is currently Sold Out.` });
          return;
        }

        computedTotal += unitPrice * qty;
        sanitizedItems.push({ itemId, name, qty, unitPrice, mods });
      }

      const orderId = body.id ? String(body.id) : `ord-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      const existing = state.orders.find((o) => o.id === orderId);
      if (existing) {
        sendJson(res, 200, existing);
        return;
      }

      const tokenNumber = nextSequentialToken();
      const order = {
        id: orderId,
        tableNumber,
        tokenNumber,
        customerName,
        kitchenNotes: String(body.kitchenNotes || '').trim().slice(0, 200),
        items: sanitizedItems,
        totalAmount: computedTotal,
        status: 'new',
        createdAt: Number(body.createdAt) || Date.now()
      };

      state.orders = [order, ...state.orders].slice(0, 500);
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
      if (!body.status || !VALID_ORDER_STATUSES.has(body.status)) {
        sendJson(res, 400, { error: 'Invalid order status' });
        return;
      }
      const currentOrder = state.orders[idx];
      if (currentOrder.status === body.status) {
        sendJson(res, 200, currentOrder);
        return;
      }
      const allowedNext = ALLOWED_TRANSITIONS[currentOrder.status];
      if (!allowedNext || !allowedNext.has(body.status)) {
        sendJson(res, 409, {
          error: `Order is already "${currentOrder.status}" and cannot be changed to "${body.status}".`
        });
        return;
      }
      const updatedOrder = { ...currentOrder, status: body.status };
      if (body.status === 'cancelled') {
        updatedOrder.cancelReason = String(body.cancelReason || 'Cancelled by staff').trim().slice(0, 120) || 'Cancelled by staff';
        updatedOrder.cancelledAt = Date.now();
      }
      state.orders[idx] = updatedOrder;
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
      const name = String(body.name || '').trim().slice(0, 60);
      const category = String(body.category || 'Special Sandwiches');
      const price = Number(body.price);
      const customizable = VALID_CUSTOMIZABLE.has(body.customizable) ? body.customizable : 'none';

      if (name.length < 2) {
        sendJson(res, 400, { error: 'Item name must be at least 2 characters.' });
        return;
      }
      if (!VALID_CATEGORIES.has(category)) {
        sendJson(res, 400, { error: 'Invalid menu category.' });
        return;
      }
      if (!Number.isInteger(price) || price < 1 || price > 10000) {
        sendJson(res, 400, { error: 'Price must be a whole number between ₹1 and ₹10,000.' });
        return;
      }
      if (state.menuItems.some((m) => m.name.toLowerCase() === name.toLowerCase())) {
        sendJson(res, 409, { error: `"${name}" already exists in the menu.` });
        return;
      }

      const item = {
        id: body.id ? String(body.id) : `custom-${Date.now()}`,
        name,
        category,
        price,
        desc: String(body.desc || '').trim().slice(0, 160) || 'Freshly prepared at Jayshree Sandwich, Kadi.',
        bestseller: Boolean(body.bestseller),
        customizable,
        available: body.available !== false
      };

      state.menuItems = sortMenu([item, ...state.menuItems]);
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
      if (body.price !== undefined) {
        const parsedPrice = Number(body.price);
        if (!Number.isInteger(parsedPrice) || parsedPrice < 1 || parsedPrice > 10000) {
          sendJson(res, 400, { error: 'Price must be a whole number between ₹1 and ₹10,000.' });
          return;
        }
        next.price = parsedPrice;
      }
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
