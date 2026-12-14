import React, { useState, useEffect, useMemo } from 'react';
import {
  Search,
  ShoppingBag,
  Plus,
  Minus,
  X,
  ChefHat,
  QrCode,
  Printer,
  CheckCircle2,
  Clock,
  UtensilsCrossed,
  Sparkles,
  Lock,
  LogOut,
  Edit3,
  Check,
  Receipt,
  Store,
  Flame,
  Leaf,
  ExternalLink,
  AlertCircle,
  Bell,
  SlidersHorizontal
} from 'lucide-react';
import { initializeApp } from 'firebase/app';
import { getAuth, signInAnonymously, signInWithCustomToken, onAuthStateChanged } from 'firebase/auth';
import {
  getFirestore,
  collection,
  doc,
  setDoc,
  addDoc,
  updateDoc,
  onSnapshot
} from 'firebase/firestore';
import { CATEGORIES, INITIAL_MENU } from './menuData.js';

// ============================================================================
// FIREBASE & BACKEND SYNC CONFIGURATION
// ============================================================================
const firebaseConfig = typeof __firebase_config !== 'undefined' ? JSON.parse(__firebase_config) : null;
const app = firebaseConfig ? initializeApp(firebaseConfig) : null;
const auth = app ? getAuth(app) : null;
const db = app ? getFirestore(app) : null;
const appId = typeof __app_id !== 'undefined' ? __app_id : 'jayshree-sandwich-kadi';

const API_BASE =
  typeof window !== 'undefined' &&
  window.location.hostname !== 'localhost' &&
  window.location.hostname !== '127.0.0.1'
    ? 'https://jayshree-sandwich-api.onrender.com'
    : '';

const ORDERS_STORAGE_KEY = 'jayshree_orders_v1';
const MENU_STORAGE_KEY = 'jayshree_menu_v1';
const TOKEN_SEQ_STORAGE_KEY = 'jayshree_token_seq_v1';
const SYNC_CHANNEL_NAME = 'jayshree_sync_v1';

const getIstDateKey = (ts = Date.now()) => {
  const ist = new Date(ts + 5.5 * 60 * 60 * 1000);
  return ist.toISOString().slice(0, 10);
};

const getNextLocalToken = () => {
  const today = getIstDateKey();
  try {
    const raw = window.localStorage.getItem(TOKEN_SEQ_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : null;
    const prevSeq = parsed && parsed.date === today && Number.isInteger(parsed.seq) ? parsed.seq : 100;
    const nextSeq = prevSeq + 1;
    window.localStorage.setItem(TOKEN_SEQ_STORAGE_KEY, JSON.stringify({ date: today, seq: nextSeq }));
    return nextSeq;
  } catch {
    return 101;
  }
};

const readStoredJson = (key, fallback) => {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : fallback;
  } catch {
    return fallback;
  }
};

const writeStoredJson = (key, value) => {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore storage quota errors
  }
};

const sortMenuItems = (items) => {
  return [...items].sort((a, b) => {
    const catDiff = CATEGORIES.indexOf(a.category) - CATEGORIES.indexOf(b.category);
    if (catDiff !== 0) return catDiff;
    return a.name.localeCompare(b.name);
  });
};

// ============================================================================
// HELPER COMPONENTS
// ============================================================================

// Pure Veg Green Square-Dot Icon (FSSAI India standard)
const PureVegIcon = ({ size = 16 }) => (
  <span
    className="inline-flex items-center justify-center border-2 border-green-700 rounded-[3px] bg-white shrink-0"
    style={{ width: size, height: size }}
    title="100% Pure Veg"
  >
    <span
      className="rounded-full bg-green-700"
      style={{ width: size * 0.48, height: size * 0.48 }}
    />
  </span>
);

// Status Badge for Orders
const OrderStatusBadge = ({ status }) => {
  const styles = {
    new: { bg: 'bg-amber-100 text-amber-800 border-amber-300', label: 'Order Received', dot: 'bg-amber-500' },
    preparing: { bg: 'bg-blue-100 text-blue-800 border-blue-300', label: 'Preparing', dot: 'bg-blue-500 animate-pulse' },
    served: { bg: 'bg-emerald-100 text-emerald-800 border-emerald-300', label: 'Served', dot: 'bg-emerald-500' },
    completed: { bg: 'bg-stone-200 text-stone-700 border-stone-300', label: 'Bill Settled', dot: 'bg-stone-500' },
    cancelled: { bg: 'bg-red-100 text-red-800 border-red-300', label: 'Cancelled', dot: 'bg-red-500' }
  };
  const s = styles[status] || styles.new;
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold border ${s.bg}`}>
      <span className={`w-2 h-2 rounded-full ${s.dot}`} />
      {s.label}
    </span>
  );
};

// QR Code Component (Uses QRCode CDN if loaded, with reliable fallback image)
const QRCodeDisplay = ({ value, size = 180 }) => {
  const [dataUrl, setDataUrl] = useState('');

  useEffect(() => {
    let active = true;
    const generate = async () => {
      if (window.QRCode && typeof window.QRCode.toDataURL === 'function') {
        try {
          const url = await window.QRCode.toDataURL(value, {
            width: size * 2,
            margin: 1,
            color: { dark: '#1C1917', light: '#FFFFFF' }
          });
          if (active) setDataUrl(url);
          return;
        } catch (err) {
          // fallback below
        }
      }
      if (active) {
        setDataUrl(
          `https://api.qrserver.com/v1/create-qr-code/?size=${size * 2}x${size * 2}&margin=6&data=${encodeURIComponent(value)}`
        );
      }
    };
    generate();
    return () => {
      active = false;
    };
  }, [value, size]);

  return (
    <div
      className="bg-white p-2 rounded-xl border-2 border-stone-200 inline-flex items-center justify-center shadow-sm"
      style={{ width: size + 16, height: size + 16 }}
    >
      {dataUrl ? (
        <img
          src={dataUrl}
          alt={`QR Code for ${value}`}
          width={size}
          height={size}
          className="rounded-md object-contain"
        />
      ) : (
        <div className="animate-pulse bg-stone-100 rounded-md" style={{ width: size, height: size }} />
      )}
      {/* 7. CANCEL ORDER CONFIRMATION MODAL (STAFF) */}
      {cancellingOrder && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <form onSubmit={confirmCancelOrder} className="bg-white w-full max-w-sm rounded-3xl p-5 shadow-2xl space-y-4">
            <div className="flex items-start justify-between gap-2 pb-2 border-b border-stone-100">
              <div>
                <h3 className="font-extrabold text-base text-stone-900">
                  Cancel Table #{cancellingOrder.tableNumber} Order?
                </h3>
                <p className="text-xs text-stone-500 mt-0.5">
                  Token #{cancellingOrder.tokenNumber} • {cancellingOrder.customerName} • ₹{cancellingOrder.totalAmount}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCancellingOrder(null)}
                className="p-1 bg-stone-100 rounded-full"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div>
              <p className="text-xs font-bold text-stone-600 mb-2">Select Reason</p>
              <div className="flex flex-wrap gap-1.5 mb-2.5">
                {['Customer requested', 'Item out of stock', 'Duplicate order', 'Kitchen busy'].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setCancelReason(preset)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition ${
                      cancelReason === preset
                        ? 'bg-red-50 border-red-400 text-red-700'
                        : 'bg-white border-stone-200 text-stone-600 hover:bg-stone-50'
                    }`}
                  >
                    {preset}
                  </button>
                ))}
              </div>
              <input
                type="text"
                maxLength={120}
                required
                value={cancelReason}
                onChange={(e) => setCancelReason(e.target.value)}
                placeholder="Reason shown to customer..."
                className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm focus:outline-none focus:border-red-500"
              />
            </div>

            <div className="flex gap-2 pt-1">
              <button
                type="button"
                onClick={() => setCancellingOrder(null)}
                className="flex-1 py-2.5 rounded-xl bg-stone-100 text-stone-700 text-xs font-bold"
              >
                Keep Order
              </button>
              <button
                type="submit"
                className="flex-1 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-extrabold"
              >
                Confirm Cancel
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

// ============================================================================
// MAIN APPLICATION
// ============================================================================
export default function App() {
  // Auth & Firebase State
  const [user, setUser] = useState(null);
  const [dbError, setDbError] = useState(null);

  // Mode & Navigation State
  const [mode, setMode] = useState('customer'); // 'customer' | 'staff'
  const [staffTab, setStaffTab] = useState('orders'); // 'orders' | 'menu' | 'qr'
  const [showPinModal, setShowPinModal] = useState(false);
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState('');

  // Table Number from URL (?table=X)
  const [tableNumber, setTableNumber] = useState(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const t = parseInt(params.get('table'), 10);
      return !isNaN(t) && t >= 1 && t <= 50 ? t : 1;
    } catch {
      return 1;
    }
  });
  const [showTablePicker, setShowTablePicker] = useState(false);

  // Menu & Orders Data (Synced with Firestore, Render API, or cross-tab localStorage)
  const [menuItems, setMenuItems] = useState(() => readStoredJson(MENU_STORAGE_KEY, INITIAL_MENU));
  const [orders, setOrders] = useState(() =>
    readStoredJson(ORDERS_STORAGE_KEY, []).sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0))
  );

  // Customer UI State
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState('All');
  const [cart, setCart] = useState([]);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isMyOrdersOpen, setIsMyOrdersOpen] = useState(false);
  const [customerName, setCustomerName] = useState('');
  const [nameError, setNameError] = useState('');
  const [kitchenNotes, setKitchenNotes] = useState('');
  const [isPlacingOrder, setIsPlacingOrder] = useState(false);
  const [orderSuccessModal, setOrderSuccessModal] = useState(null);
  const [dismissedCancelledIds, setDismissedCancelledIds] = useState(() =>
    readStoredJson('jayshree_dismissed_cancelled_v1', [])
  );

  // Customization Modal State
  const [customizingItem, setCustomizingItem] = useState(null);
  const [customPrep, setCustomPrep] = useState('Regular');
  const [customExtraCheese, setCustomExtraCheese] = useState(false);
  const [customJain, setCustomJain] = useState(false);
  const [customSpice, setCustomSpice] = useState('Regular');

  // Staff UI State
  const [orderStatusFilter, setOrderStatusFilter] = useState('new');
  const [cancellingOrder, setCancellingOrder] = useState(null);
  const [cancelReason, setCancelReason] = useState('Customer requested');
  const [editingMenuId, setEditingMenuId] = useState(null);
  const [editPriceValue, setEditPriceValue] = useState('');
  const [showAddMenuModal, setShowAddMenuModal] = useState(false);
  const [newItemForm, setNewItemForm] = useState({
    name: '',
    category: 'Special Sandwiches',
    price: '',
    desc: '',
    customizable: 'sandwich'
  });

  // QR Studio State
  const [tableCount, setTableCount] = useState(10);
  const [baseUrl, setBaseUrl] = useState(() => {
    try {
      return `${window.location.origin}${window.location.pathname}`;
    } catch {
      return 'https://jayshreesandwich.kadi';
    }
  });

  // Toast Notification
  const [toast, setToast] = useState(null);
  const showToast = (msg, type = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  };

  // Load QRCode CDN script for crisp offline-capable QR generation
  useEffect(() => {
    if (!window.QRCode) {
      const script = document.createElement('script');
      script.src = 'https://cdn.jsdelivr.net/npm/qrcode@1.5.3/build/qrcode.min.js';
      script.async = true;
      document.head.appendChild(script);
    }
  }, []);

  // ============================================================================
  // FIREBASE AUTH & REAL-TIME LISTENERS
  // ============================================================================
  useEffect(() => {
    if (!auth) return;
    const initAuth = async () => {
      try {
        if (typeof __initial_auth_token !== 'undefined' && __initial_auth_token) {
          await signInWithCustomToken(auth, __initial_auth_token);
        } else {
          await signInAnonymously(auth);
        }
      } catch (err) {
        console.error('Auth error:', err);
        setDbError('Working in offline demo mode.');
      }
    };
    initAuth();
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
    });
    return () => unsubscribe();
  }, []);

  // Sync Menu & Orders from Firestore once authenticated
  useEffect(() => {
    if (!user || !db) return;

    // 1. Listen to Menu Items
    const menuRef = collection(db, 'artifacts', appId, 'public', 'data', 'menu_items');
    const unsubMenu = onSnapshot(
      menuRef,
      (snapshot) => {
        if (snapshot.empty) {
          // Seed initial menu to Firestore
          INITIAL_MENU.forEach(async (item) => {
            try {
              await setDoc(doc(db, 'artifacts', appId, 'public', 'data', 'menu_items', item.id), item);
            } catch (e) {
              console.error('Seed menu error:', e);
            }
          });
        } else {
          const fetchedMenu = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
          // Keep consistent category ordering
          fetchedMenu.sort((a, b) => {
            const catDiff = CATEGORIES.indexOf(a.category) - CATEGORIES.indexOf(b.category);
            if (catDiff !== 0) return catDiff;
            return a.name.localeCompare(b.name);
          });
          setMenuItems(fetchedMenu);
        }
      },
      (err) => {
        console.error('Menu snapshot error:', err);
      }
    );

    // 2. Listen to Orders
    const ordersRef = collection(db, 'artifacts', appId, 'public', 'data', 'orders');
    const unsubOrders = onSnapshot(
      ordersRef,
      (snapshot) => {
        const fetchedOrders = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
        fetchedOrders.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
        setOrders(fetchedOrders);
      },
      (err) => {
        console.error('Orders snapshot error:', err);
      }
    );

    return () => {
      unsubMenu();
      unsubOrders();
    };
  }, [user]);

  // Cross-tab (localStorage + BroadcastChannel) & Backend API real-time sync when Firestore is not configured
  useEffect(() => {
    if (db) return;

    const applyOrders = (nextOrders) => {
      const sorted = [...nextOrders].sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
      writeStoredJson(ORDERS_STORAGE_KEY, sorted);
      setOrders(sorted);
    };

    const applyMenu = (nextMenu) => {
      const sorted = sortMenuItems(nextMenu);
      writeStoredJson(MENU_STORAGE_KEY, sorted);
      setMenuItems(sorted);
    };

    let channel = null;
    try {
      if (typeof BroadcastChannel !== 'undefined') {
        channel = new BroadcastChannel(SYNC_CHANNEL_NAME);
        channel.onmessage = (event) => {
          const msg = event.data;
          if (!msg) return;
          if (msg.type === 'orders' && Array.isArray(msg.payload)) {
            applyOrders(msg.payload);
          } else if (msg.type === 'menu' && Array.isArray(msg.payload)) {
            applyMenu(msg.payload);
          }
        };
      }
    } catch {
      // ignore BroadcastChannel errors
    }

    const handleStorage = (event) => {
      if (event.key === ORDERS_STORAGE_KEY && event.newValue) {
        try {
          const parsed = JSON.parse(event.newValue);
          if (Array.isArray(parsed)) {
            setOrders([...parsed].sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0)));
          }
        } catch {
          // ignore
        }
      } else if (event.key === MENU_STORAGE_KEY && event.newValue) {
        try {
          const parsed = JSON.parse(event.newValue);
          if (Array.isArray(parsed)) {
            setMenuItems(sortMenuItems(parsed));
          }
        } catch {
          // ignore
        }
      }
    };
    window.addEventListener('storage', handleStorage);

    let es = null;
    let pollTimer = null;
    const fetchRemoteState = async () => {
      if (!API_BASE) return;
      try {
        const res = await fetch(`${API_BASE}/api/state`);
        if (!res.ok) return;
        const data = await res.json();
        if (Array.isArray(data.orders)) applyOrders(data.orders);
        if (Array.isArray(data.menuItems) && data.menuItems.length > 0) applyMenu(data.menuItems);
      } catch {
        // API may be waking up
      }
    };

    if (API_BASE) {
      fetchRemoteState();
      if (typeof EventSource !== 'undefined') {
        es = new EventSource(`${API_BASE}/api/events`);
        es.addEventListener('state', (e) => {
          try {
            const data = JSON.parse(e.data);
            if (Array.isArray(data.orders)) applyOrders(data.orders);
            if (Array.isArray(data.menuItems) && data.menuItems.length > 0) applyMenu(data.menuItems);
          } catch {
            // ignore
          }
        });
        es.addEventListener('orders', (e) => {
          try {
            const data = JSON.parse(e.data);
            if (Array.isArray(data)) applyOrders(data);
          } catch {
            // ignore
          }
        });
        es.addEventListener('menu', (e) => {
          try {
            const data = JSON.parse(e.data);
            if (Array.isArray(data) && data.length > 0) applyMenu(data);
          } catch {
            // ignore
          }
        });
      }
      pollTimer = setInterval(fetchRemoteState, 6000);
    }

    return () => {
      window.removeEventListener('storage', handleStorage);
      if (channel) channel.close();
      if (es) es.close();
      if (pollTimer) clearInterval(pollTimer);
    };
  }, []);

  const broadcastLocalSync = (type, payload) => {
    if (type === 'orders') writeStoredJson(ORDERS_STORAGE_KEY, payload);
    if (type === 'menu') writeStoredJson(MENU_STORAGE_KEY, payload);
    try {
      if (typeof BroadcastChannel !== 'undefined') {
        const ch = new BroadcastChannel(SYNC_CHANNEL_NAME);
        ch.postMessage({ type, payload });
        ch.close();
      }
    } catch {
      // ignore
    }
  };

  // ============================================================================
  // DERIVED DATA
  // ============================================================================
  const filteredMenu = useMemo(() => {
    return menuItems.filter((item) => {
      const matchesCat = activeCategory === 'All' || item.category === activeCategory;
      const matchesSearch =
        !searchQuery.trim() ||
        item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (item.desc && item.desc.toLowerCase().includes(searchQuery.toLowerCase()));
      return matchesCat && matchesSearch;
    });
  }, [menuItems, activeCategory, searchQuery]);

  const cartItemCount = useMemo(() => cart.reduce((sum, item) => sum + item.qty, 0), [cart]);
  const cartTotal = useMemo(() => cart.reduce((sum, item) => sum + item.unitPrice * item.qty, 0), [cart]);

  // Active & un-dismissed cancelled orders for current table
  const myTableOrders = useMemo(() => {
    return orders.filter(
      (o) =>
        Number(o.tableNumber) === Number(tableNumber) &&
        o.status !== 'completed' &&
        !(o.status === 'cancelled' && dismissedCancelledIds.includes(o.id))
    );
  }, [orders, tableNumber, dismissedCancelledIds]);

  const activeTableBillTotal = useMemo(() => {
    return myTableOrders
      .filter((o) => o.status !== 'cancelled')
      .reduce((sum, o) => sum + (Number(o.totalAmount) || 0), 0);
  }, [myTableOrders]);

  const orderCounts = useMemo(() => {
    return {
      new: orders.filter((o) => o.status === 'new').length,
      preparing: orders.filter((o) => o.status === 'preparing').length,
      served: orders.filter((o) => o.status === 'served').length,
      completed: orders.filter((o) => o.status === 'completed').length,
      cancelled: orders.filter((o) => o.status === 'cancelled').length,
      settledTotal: orders
        .filter((o) => o.status === 'completed')
        .reduce((sum, o) => sum + (Number(o.totalAmount) || 0), 0)
    };
  }, [orders]);

  // ============================================================================
  // CUSTOMER HANDLERS
  // ============================================================================
  const handleAddClick = (item) => {
    if (!item.available) return;
    if (item.customizable && item.customizable !== 'none') {
      setCustomizingItem(item);
      setCustomPrep(item.customizable === 'vadapav' ? 'Oil' : 'Regular');
      setCustomExtraCheese(false);
      setCustomJain(false);
      setCustomSpice('Regular');
    } else {
      addToCart(item, [], item.price);
    }
  };

  const confirmCustomization = () => {
    if (!customizingItem) return;
    const mods = [];
    let extraCost = 0;

    if (customizingItem.customizable === 'sandwich') {
      mods.push(customPrep); // Regular or Grilled
    } else if (customizingItem.customizable === 'vadapav') {
      mods.push(customPrep); // Oil or Amul Butter
      if (customPrep === 'Amul Butter (+₹15)') extraCost += 15;
    }

    if (customExtraCheese) {
      mods.push('Extra Cheese (+₹25)');
      extraCost += 25;
    }
    if (customJain) {
      mods.push('JAIN (No Onion-Garlic)');
    }
    if (customSpice !== 'Regular') {
      mods.push(customSpice);
    }

    addToCart(customizingItem, mods, customizingItem.price + extraCost);
    setCustomizingItem(null);
  };

  const addToCart = (item, mods, unitPrice) => {
    const cartKey = `${item.id}__${mods.join('|')}`;
    setCart((prev) => {
      const existing = prev.find((c) => c.cartKey === cartKey);
      if (existing) {
        return prev.map((c) => (c.cartKey === cartKey ? { ...c, qty: c.qty + 1 } : c));
      }
      return [
        ...prev,
        {
          cartKey,
          itemId: item.id,
          name: item.name,
          unitPrice,
          mods,
          qty: 1
        }
      ];
    });
    showToast(`Added ${item.name} to tray`);
  };

  const updateCartQty = (cartKey, delta) => {
    setCart((prev) => {
      const next = prev
        .map((c) => (c.cartKey === cartKey ? { ...c, qty: Math.min(50, c.qty + delta) } : c))
        .filter((c) => c.qty > 0);
      if (next.length === 0) setIsCartOpen(false);
      return next;
    });
  };

  const placeOrder = async () => {
    if (cart.length === 0 || isPlacingOrder) return;
    const trimmedName = customerName.trim();
    if (trimmedName.length < 2) {
      setNameError('Please enter your name (at least 2 characters).');
      showToast('Please enter your name before placing the order', 'error');
      return;
    }

    const parsedTable = Number(tableNumber);
    if (!Number.isInteger(parsedTable) || parsedTable < 1 || parsedTable > 50) {
      showToast('Invalid table number (must be 1–50).', 'error');
      return;
    }

    const soldOutItem = cart.find((c) => {
      const menuMatch = menuItems.find((m) => m.id === c.itemId || m.name === c.name);
      return menuMatch && menuMatch.available === false;
    });
    if (soldOutItem) {
      showToast(`${soldOutItem.name} is currently Sold Out. Please remove it from your tray.`, 'error');
      return;
    }

    setNameError('');
    setIsPlacingOrder(true);

    const baseOrderPayload = {
      tableNumber: parsedTable,
      customerName: trimmedName.slice(0, 40),
      kitchenNotes: kitchenNotes.trim().slice(0, 200),
      items: cart.map(({ itemId, name, qty, unitPrice, mods }) => ({ itemId, name, qty, unitPrice, mods })),
      totalAmount: cartTotal,
      status: 'new',
      createdAt: Date.now()
    };

    try {
      let confirmedOrder = null;

      if (db && user) {
        const tokenNumber = getNextLocalToken();
        confirmedOrder = { ...baseOrderPayload, tokenNumber };
        await addDoc(collection(db, 'artifacts', appId, 'public', 'data', 'orders'), confirmedOrder);
      } else if (API_BASE) {
        const clientOrderId = `ord-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
        const res = await fetch(`${API_BASE}/api/orders`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ id: clientOrderId, ...baseOrderPayload })
        });
        const resData = await res.json().catch(() => ({}));
        if (!res.ok) {
          throw new Error(resData.error || `API ${res.status}`);
        }
        confirmedOrder = resData;
        const nextOrders = [confirmedOrder, ...readStoredJson(ORDERS_STORAGE_KEY, orders).filter((o) => o.id !== confirmedOrder.id)].sort(
          (a, b) => (b.createdAt || 0) - (a.createdAt || 0)
        );
        setOrders(nextOrders);
        broadcastLocalSync('orders', nextOrders);
      } else {
        const tokenNumber = getNextLocalToken();
        confirmedOrder = {
          id: `ord-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          ...baseOrderPayload,
          tokenNumber
        };
        const nextOrders = [confirmedOrder, ...readStoredJson(ORDERS_STORAGE_KEY, orders)].sort(
          (a, b) => (b.createdAt || 0) - (a.createdAt || 0)
        );
        setOrders(nextOrders);
        broadcastLocalSync('orders', nextOrders);
      }

      setCart([]);
      setKitchenNotes('');
      setIsCartOpen(false);
      setOrderSuccessModal(confirmedOrder);
    } catch (err) {
      console.error('Place order error:', err);
      showToast(err.message && err.message !== 'Failed to fetch' ? err.message : 'Could not place order. Please try again.', 'error');
    } finally {
      setIsPlacingOrder(false);
    }
  };

  // ============================================================================
  // STAFF HANDLERS
  // ============================================================================
  const handlePinSubmit = (e) => {
    e.preventDefault();
    if (pinInput === '1234') {
      setShowPinModal(false);
      setPinInput('');
      setPinError('');
      setMode('staff');
    } else {
      setPinError('Incorrect PIN. Use 1234 for demo.');
    }
  };

  const dismissCancelledOrder = (orderId) => {
    setDismissedCancelledIds((prev) => {
      const next = prev.includes(orderId) ? prev : [...prev, orderId];
      writeStoredJson('jayshree_dismissed_cancelled_v1', next);
      return next;
    });
  };

  const updateOrderStatus = async (orderId, nextStatus, extra = {}) => {
    const cleanCancelReason =
      nextStatus === 'cancelled'
        ? String(extra.cancelReason || 'Cancelled by staff').trim().slice(0, 120) || 'Cancelled by staff'
        : undefined;

    try {
      if (db && user && !orderId.startsWith('local-') && !orderId.startsWith('ord-')) {
        const patch = { status: nextStatus };
        if (nextStatus === 'cancelled') {
          patch.cancelReason = cleanCancelReason;
          patch.cancelledAt = Date.now();
        }
        await updateDoc(doc(db, 'artifacts', appId, 'public', 'data', 'orders', orderId), patch);
      } else {
        if (API_BASE) {
          const res = await fetch(`${API_BASE}/api/orders/${encodeURIComponent(orderId)}`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              status: nextStatus,
              ...(nextStatus === 'cancelled' ? { cancelReason: cleanCancelReason } : {})
            })
          });
          const data = await res.json().catch(() => ({}));
          if (!res.ok) {
            throw new Error(data.error || `API ${res.status}`);
          }
        }
        const nextOrders = orders.map((o) =>
          o.id === orderId
            ? {
                ...o,
                status: nextStatus,
                ...(nextStatus === 'cancelled'
                  ? { cancelReason: cleanCancelReason, cancelledAt: Date.now() }
                  : {})
              }
            : o
        );
        setOrders(nextOrders);
        broadcastLocalSync('orders', nextOrders);
      }
      const labels = {
        preparing: 'Order moved to Preparing',
        served: 'Order marked as Served',
        completed: 'Bill settled & order cleared',
        cancelled: 'Order cancelled'
      };
      showToast(labels[nextStatus] || 'Order updated', nextStatus === 'cancelled' ? 'error' : 'success');
    } catch (err) {
      console.error('Status update error:', err);
      showToast(err.message || 'Failed to update order status', 'error');
    }
  };

  const confirmCancelOrder = async (e) => {
    e.preventDefault();
    if (!cancellingOrder) return;
    const target = cancellingOrder;
    setCancellingOrder(null);
    await updateOrderStatus(target.id, 'cancelled', { cancelReason });
  };

  const toggleItemAvailability = async (item) => {
    const nextAvail = !item.available;
    try {
      if (db && user) {
        await updateDoc(doc(db, 'artifacts', appId, 'public', 'data', 'menu_items', item.id), {
          available: nextAvail
        });
      } else {
        const nextMenu = menuItems.map((m) => (m.id === item.id ? { ...m, available: nextAvail } : m));
        setMenuItems(nextMenu);
        broadcastLocalSync('menu', nextMenu);
        if (API_BASE) {
          await fetch(`${API_BASE}/api/menu/${encodeURIComponent(item.id)}`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ available: nextAvail })
          });
        }
      }
      showToast(`${item.name} marked ${nextAvail ? 'Available' : 'Sold Out'}`);
    } catch (err) {
      console.error('Toggle availability error:', err);
    }
  };

  const saveItemPrice = async (item) => {
    const trimmed = String(editPriceValue).trim();
    const parsed = Number(trimmed);
    if (!trimmed || !Number.isInteger(parsed) || parsed < 1 || parsed > 10000) {
      showToast('Enter a valid whole-number price (₹1–₹10,000)', 'error');
      return;
    }
    try {
      if (db && user) {
        await updateDoc(doc(db, 'artifacts', appId, 'public', 'data', 'menu_items', item.id), {
          price: parsed
        });
      } else {
        const nextMenu = menuItems.map((m) => (m.id === item.id ? { ...m, price: parsed } : m));
        setMenuItems(nextMenu);
        broadcastLocalSync('menu', nextMenu);
        if (API_BASE) {
          const res = await fetch(`${API_BASE}/api/menu/${encodeURIComponent(item.id)}`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ price: parsed })
          });
          if (!res.ok) throw new Error(`API ${res.status}`);
        }
      }
      setEditingMenuId(null);
      showToast(`Updated ${item.name} price to ₹${parsed}`);
    } catch (err) {
      console.error('Save price error:', err);
      showToast('Failed to update price', 'error');
    }
  };

  const handleAddNewMenuItem = async (e) => {
    e.preventDefault();
    const trimmedName = newItemForm.name.trim();
    const parsedPrice = Number(String(newItemForm.price).trim());
    if (trimmedName.length < 2) {
      showToast('Item name must be at least 2 characters', 'error');
      return;
    }
    if (!Number.isInteger(parsedPrice) || parsedPrice < 1 || parsedPrice > 10000) {
      showToast('Price must be a whole number between ₹1 and ₹10,000', 'error');
      return;
    }
    if (menuItems.some((m) => m.name.toLowerCase() === trimmedName.toLowerCase())) {
      showToast(`"${trimmedName}" already exists in the menu`, 'error');
      return;
    }

    const id = `custom-${Date.now()}`;
    const itemObj = {
      id,
      name: trimmedName.slice(0, 60),
      category: newItemForm.category,
      price: parsedPrice,
      desc: newItemForm.desc.trim().slice(0, 160) || 'Freshly prepared at Jayshree Sandwich, Kadi.',
      bestseller: false,
      customizable: newItemForm.customizable,
      available: true
    };

    try {
      if (db && user) {
        await setDoc(doc(db, 'artifacts', appId, 'public', 'data', 'menu_items', id), itemObj);
      } else {
        if (API_BASE) {
          const res = await fetch(`${API_BASE}/api/menu`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(itemObj)
          });
          const data = await res.json().catch(() => ({}));
          if (!res.ok) throw new Error(data.error || `API ${res.status}`);
        }
        const nextMenu = sortMenuItems([itemObj, ...menuItems]);
        setMenuItems(nextMenu);
        broadcastLocalSync('menu', nextMenu);
      }
      setShowAddMenuModal(false);
      setNewItemForm({ name: '', category: 'Special Sandwiches', price: '', desc: '', customizable: 'sandwich' });
      showToast(`Added ${itemObj.name} to menu`);
    } catch (err) {
      console.error('Add item error:', err);
      showToast(err.message || 'Failed to add menu item', 'error');
    }
  };

  const formatTime = (ts) => {
    if (!ts) return '';
    return new Date(ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  // ============================================================================
  // RENDER
  // ============================================================================
  return (
    <div className="min-h-screen bg-[#FFFBF7] text-stone-900 font-sans selection:bg-orange-200">
      {/* Print Styles for QR Tent Cards */}
      <style>{`
        @media print {
          body * { visibility: hidden; }
          #qr-print-area, #qr-print-area * { visibility: visible; }
          #qr-print-area {
            position: absolute;
            left: 0;
            top: 0;
            width: 100%;
            display: grid !important;
            grid-template-columns: repeat(2, 1fr) !important;
            gap: 16px !important;
            padding: 12px !important;
          }
          .no-print { display: none !important; }
          .qr-card-print {
            break-inside: avoid;
            page-break-inside: avoid;
            border: 2px solid #1C1917 !important;
            box-shadow: none !important;
          }
        }
        .scrollbar-hide::-webkit-scrollbar { display: none; }
        .scrollbar-hide { -ms-overflow-style: none; scrollbar-width: none; }
      `}</style>

      {/* Toast Notification */}
      {toast && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 no-print animate-bounce">
          <div
            className={`px-4 py-2.5 rounded-full shadow-lg text-sm font-semibold flex items-center gap-2 ${
              toast.type === 'error' ? 'bg-red-600 text-white' : 'bg-stone-900 text-white'
            }`}
          >
            <CheckCircle2 className="w-4 h-4 text-orange-400" />
            {toast.msg}
          </div>
        </div>
      )}

      {/* ==================================================================== */}
      {/* MODE 1: CUSTOMER TABLE MENU VIEW                                     */}
      {/* ==================================================================== */}
      {mode === 'customer' && (
        <div className="pb-28 max-w-2xl mx-auto min-h-screen flex flex-col">
          {/* Top Brand Header */}
          <header className="bg-stone-900 text-white px-4 pt-4 pb-5 rounded-b-3xl shadow-md">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="inline-flex items-center bg-white rounded-2xl px-2.5 py-1.5 shadow-sm max-w-full">
                  <img
                    src="/logo.jpg"
                    alt="Jayshree Sandwich"
                    className="h-10 sm:h-12 w-auto object-contain"
                  />
                </div>
                <p className="text-xs text-stone-300 mt-1.5">Ganesh Plaza, Balapir Road, Kadi • Gujarat</p>
                <div className="flex items-center gap-2 mt-2">
                  <span className="inline-flex items-center gap-1.5 bg-green-950/80 border border-green-700/60 text-green-300 text-[11px] font-bold px-2 py-0.5 rounded-full">
                    <PureVegIcon size={12} />
                    100% Pure Veg
                  </span>
                  <span className="inline-flex items-center gap-1 bg-stone-800 text-amber-300 text-[11px] font-semibold px-2 py-0.5 rounded-full">
                    <Receipt className="w-3 h-3" />
                    Pay at Counter
                  </span>
                </div>
              </div>

              {/* Table Badge + Subtle Switcher */}
              <div className="flex flex-col items-end gap-1.5">
                <button
                  onClick={() => setShowTablePicker(!showTablePicker)}
                  className="bg-[#E85D04] hover:bg-orange-600 text-white px-3.5 py-2 rounded-2xl shadow-md flex items-center gap-1.5 transition active:scale-95"
                  title="Tap to switch table (for testing)"
                >
                  <span className="text-[11px] uppercase tracking-wider font-semibold opacity-90">Table</span>
                  <span className="text-lg font-black leading-none">#{tableNumber}</span>
                </button>
                <button
                  onClick={() => setShowPinModal(true)}
                  className="text-[11px] text-stone-400 hover:text-white flex items-center gap-1 px-2 py-0.5 rounded-md"
                >
                  <ChefHat className="w-3 h-3" />
                  Staff / Owner
                </button>
              </div>
            </div>

            {/* Subtle Table Switcher Pill Drawer */}
            {showTablePicker && (
              <div className="mt-3 p-3 bg-stone-800 rounded-2xl border border-stone-700">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-semibold text-stone-300">Switch Table (Demo Preview):</span>
                  <button onClick={() => setShowTablePicker(false)} className="text-stone-400 hover:text-white">
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {Array.from({ length: 12 }, (_, i) => i + 1).map((num) => (
                    <button
                      key={num}
                      onClick={() => {
                        setTableNumber(num);
                        setShowTablePicker(false);
                        showToast(`Switched to Table #${num}`);
                      }}
                      className={`px-3 py-1 rounded-lg text-xs font-bold transition ${
                        tableNumber === num
                          ? 'bg-[#E85D04] text-white'
                          : 'bg-stone-700 text-stone-200 hover:bg-stone-600'
                      }`}
                    >
                      T-{num}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Search Bar */}
            <div className="mt-4 relative">
              <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search Ghughra, Vadapav, 7 Cheese, Cold Coco..."
                className="w-full bg-stone-800/90 text-white placeholder-stone-400 text-sm pl-10 pr-9 py-2.5 rounded-2xl border border-stone-700 focus:outline-none focus:border-[#E85D04]"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 hover:text-white"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          </header>

          {/* Active Table Orders Banner */}
          {myTableOrders.length > 0 && (
            <div className="px-4 mt-3">
              <button
                onClick={() => setIsMyOrdersOpen(true)}
                className={`w-full border rounded-2xl p-3 flex items-center justify-between shadow-sm transition ${
                  myTableOrders[0].status === 'cancelled'
                    ? 'bg-red-50 border-red-300 hover:bg-red-100/70'
                    : 'bg-amber-50 border-amber-300 hover:bg-amber-100/70'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <span
                    className={`text-white p-2 rounded-xl ${
                      myTableOrders[0].status === 'cancelled' ? 'bg-red-500' : 'bg-amber-500 animate-pulse'
                    }`}
                  >
                    {myTableOrders[0].status === 'cancelled' ? (
                      <AlertCircle className="w-4 h-4" />
                    ) : (
                      <Bell className="w-4 h-4" />
                    )}
                  </span>
                  <div className="text-left">
                    <p
                      className={`text-xs font-extrabold ${
                        myTableOrders[0].status === 'cancelled' ? 'text-red-950' : 'text-amber-950'
                      }`}
                    >
                      {myTableOrders.length} {myTableOrders.length === 1 ? 'Order' : 'Orders'} on Table #{tableNumber}
                    </p>
                    <p
                      className={`text-[11px] ${
                        myTableOrders[0].status === 'cancelled' ? 'text-red-800' : 'text-amber-800'
                      }`}
                    >
                      Latest: Token #{myTableOrders[0].tokenNumber} •{' '}
                      <span className="font-bold uppercase">{myTableOrders[0].status}</span>
                    </p>
                  </div>
                </div>
                <span
                  className={`text-xs font-bold bg-white px-3 py-1.5 rounded-xl border ${
                    myTableOrders[0].status === 'cancelled'
                      ? 'text-red-600 border-red-200'
                      : 'text-[#E85D04] border-amber-200'
                  }`}
                >
                  {myTableOrders[0].status === 'cancelled' ? 'View Details' : 'Track Live'}
                </span>
              </button>
            </div>
          )}

          {/* Sticky Category Filter Tabs */}
          <div className="sticky top-0 z-20 bg-[#FFFBF7]/95 backdrop-blur-md border-b border-stone-200/80 py-3 px-4 mt-2">
            <div className="flex gap-2 overflow-x-auto scrollbar-hide">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  onClick={() => setActiveCategory(cat)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition ${
                    activeCategory === cat
                      ? 'bg-[#E85D04] text-white shadow-sm'
                      : 'bg-white text-stone-700 border border-stone-200 hover:border-orange-300'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          {/* Menu Items List */}
          <main className="px-4 py-4 space-y-3 flex-1">
            {filteredMenu.length === 0 ? (
              <div className="text-center py-16 text-stone-500">
                <UtensilsCrossed className="w-10 h-10 mx-auto mb-2 opacity-30" />
                <p className="font-semibold">No items found for "{searchQuery}"</p>
                <button
                  onClick={() => {
                    setSearchQuery('');
                    setActiveCategory('All');
                  }}
                  className="mt-2 text-xs font-bold text-[#E85D04] underline"
                >
                  Reset filters
                </button>
              </div>
            ) : (
              filteredMenu.map((item) => {
                const inCartQty = cart
                  .filter((c) => c.itemId === item.id)
                  .reduce((sum, c) => sum + c.qty, 0);

                return (
                  <div
                    key={item.id}
                    className={`bg-white rounded-2xl p-4 border border-stone-200/80 shadow-sm flex justify-between gap-3 transition ${
                      !item.available ? 'opacity-60 grayscale' : 'hover:border-orange-200'
                    }`}
                  >
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <PureVegIcon size={14} />
                        {item.bestseller && (
                          <span className="inline-flex items-center gap-0.5 text-[10px] font-extrabold uppercase tracking-wide bg-amber-100 text-amber-800 px-1.5 py-0.5 rounded">
                            <Sparkles className="w-2.5 h-2.5" /> Bestseller
                          </span>
                        )}
                        {!item.available && (
                          <span className="text-[10px] font-bold uppercase bg-red-100 text-red-700 px-1.5 py-0.5 rounded">
                            Sold Out
                          </span>
                        )}
                      </div>
                      <h3 className="font-bold text-stone-900 text-base mt-1 leading-snug">{item.name}</h3>
                      <p className="text-xs text-stone-500 mt-0.5 line-clamp-2">{item.desc}</p>
                      <div className="mt-2 flex items-center gap-2">
                        <span className="text-base font-extrabold text-stone-900">₹{item.price}</span>
                        {item.customizable && item.customizable !== 'none' && (
                          <span className="text-[10px] text-stone-400 font-medium">• Customizable</span>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-col items-end justify-center shrink-0">
                      {!item.available ? (
                        <span className="px-3 py-2 rounded-xl bg-stone-100 text-stone-400 text-xs font-bold">
                          Unavailable
                        </span>
                      ) : (
                        <button
                          onClick={() => handleAddClick(item)}
                          className={`px-4 py-2 rounded-xl text-sm font-extrabold flex items-center gap-1.5 shadow-sm transition active:scale-95 ${
                            inCartQty > 0
                              ? 'bg-[#E85D04] text-white'
                              : 'bg-orange-50 text-[#E85D04] border border-orange-200 hover:bg-[#E85D04] hover:text-white'
                          }`}
                        >
                          <Plus className="w-4 h-4" />
                          {inCartQty > 0 ? `Add (${inCartQty})` : 'ADD'}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </main>

          {/* Floating Bottom Cart Bar */}
          {cartItemCount > 0 && (
            <div className="fixed bottom-4 left-1/2 -translate-x-1/2 w-[calc(100%-2rem)] max-w-xl z-30">
              <button
                onClick={() => setIsCartOpen(true)}
                className="w-full bg-[#E85D04] hover:bg-orange-600 text-white px-5 py-3.5 rounded-2xl shadow-xl flex items-center justify-between transition active:scale-[0.99]"
              >
                <div className="flex items-center gap-3">
                  <span className="bg-white/20 px-2.5 py-1 rounded-xl text-sm font-black">
                    {cartItemCount} {cartItemCount === 1 ? 'Item' : 'Items'}
                  </span>
                  <div className="text-left">
                    <p className="text-sm font-extrabold leading-tight">₹{cartTotal}</p>
                    <p className="text-[10px] text-orange-100">Pay at counter • Table #{tableNumber}</p>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 font-extrabold text-sm">
                  View Tray
                  <ShoppingBag className="w-4 h-4" />
                </div>
              </button>
            </div>
          )}
        </div>
      )}

      {/* ==================================================================== */}
      {/* MODE 2 & 3: STAFF / OWNER DASHBOARD (ORDERS + MENU + QR STUDIO)      */}
      {/* ==================================================================== */}
      {mode === 'staff' && (
        <div className="min-h-screen bg-stone-100 flex flex-col">
          {/* Staff Header */}
          <header className="bg-stone-900 text-white px-4 py-3.5 shadow-md sticky top-0 z-30 no-print">
            <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="bg-white rounded-xl px-2 py-1 shadow-sm shrink-0">
                  <img
                    src="/logo.jpg"
                    alt="Jayshree Sandwich"
                    className="h-8 w-auto object-contain"
                  />
                </div>
                <div>
                  <h1 className="font-extrabold text-base leading-tight">Staff Console</h1>
                  <p className="text-[11px] text-stone-400">Live Kitchen Board, Menu Manager & QR Studio</p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <div className="flex bg-stone-800 p-1 rounded-xl">
                  <button
                    onClick={() => setStaffTab('orders')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition ${
                      staffTab === 'orders' ? 'bg-[#E85D04] text-white' : 'text-stone-300 hover:text-white'
                    }`}
                  >
                    <Receipt className="w-3.5 h-3.5" />
                    Orders
                    {orderCounts.new > 0 && (
                      <span className="bg-white text-[#E85D04] px-1.5 py-0.2 rounded-full text-[10px] font-black">
                        {orderCounts.new}
                      </span>
                    )}
                  </button>
                  <button
                    onClick={() => setStaffTab('menu')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition ${
                      staffTab === 'menu' ? 'bg-[#E85D04] text-white' : 'text-stone-300 hover:text-white'
                    }`}
                  >
                    <SlidersHorizontal className="w-3.5 h-3.5" />
                    Menu
                  </button>
                  <button
                    onClick={() => setStaffTab('qr')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition ${
                      staffTab === 'qr' ? 'bg-[#E85D04] text-white' : 'text-stone-300 hover:text-white'
                    }`}
                  >
                    <QrCode className="w-3.5 h-3.5" />
                    Table QRs
                  </button>
                </div>

                <button
                  onClick={() => setMode('customer')}
                  className="bg-stone-800 hover:bg-stone-700 text-stone-200 px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  Exit
                </button>
              </div>
            </div>
          </header>

          {/* STAFF SUB-TAB 1: LIVE KITCHEN / COUNTER ORDERS */}
          {staffTab === 'orders' && (
            <div className="max-w-6xl w-full mx-auto p-4 flex-1">
              {/* Quick Operational Summary */}
              <div className="grid grid-cols-3 gap-3 mb-4">
                <div className="bg-white rounded-2xl p-3 border border-stone-200 shadow-sm">
                  <p className="text-[11px] font-bold text-stone-500 uppercase">Active Kitchen</p>
                  <p className="text-xl font-black text-stone-900 mt-0.5">
                    {orderCounts.new + orderCounts.preparing + orderCounts.served}
                  </p>
                </div>
                <div className="bg-white rounded-2xl p-3 border border-stone-200 shadow-sm">
                  <p className="text-[11px] font-bold text-stone-500 uppercase">Settled Sales</p>
                  <p className="text-xl font-black text-emerald-700 mt-0.5">₹{orderCounts.settledTotal}</p>
                </div>
                <div className="bg-white rounded-2xl p-3 border border-stone-200 shadow-sm">
                  <p className="text-[11px] font-bold text-stone-500 uppercase">Cancelled</p>
                  <p className="text-xl font-black text-red-600 mt-0.5">{orderCounts.cancelled}</p>
                </div>
              </div>

              {/* Status Filter Tabs */}
              <div className="flex gap-2 overflow-x-auto pb-3 mb-4">
                {[
                  { id: 'new', label: 'New Orders', count: orderCounts.new, color: 'bg-amber-500' },
                  { id: 'preparing', label: 'Preparing', count: orderCounts.preparing, color: 'bg-blue-500' },
                  { id: 'served', label: 'Served (Unpaid)', count: orderCounts.served, color: 'bg-emerald-500' },
                  { id: 'completed', label: 'Bill Settled', count: orderCounts.completed, color: 'bg-stone-500' },
                  { id: 'cancelled', label: 'Cancelled', count: orderCounts.cancelled, color: 'bg-red-500' }
                ].map((tab) => (
                  <button
                    key={tab.id}
                    onClick={() => setOrderStatusFilter(tab.id)}
                    className={`px-4 py-2.5 rounded-2xl text-xs font-extrabold flex items-center gap-2 whitespace-nowrap transition shadow-sm ${
                      orderStatusFilter === tab.id
                        ? 'bg-stone-900 text-white'
                        : 'bg-white text-stone-700 border border-stone-200 hover:bg-stone-50'
                    }`}
                  >
                    <span className={`w-2.5 h-2.5 rounded-full ${tab.color}`} />
                    {tab.label}
                    <span className="bg-stone-200/20 px-2 py-0.5 rounded-full text-[11px]">{tab.count}</span>
                  </button>
                ))}
              </div>

              {/* Orders Grid */}
              {orders.filter((o) => o.status === orderStatusFilter).length === 0 ? (
                <div className="bg-white rounded-3xl p-12 text-center border border-stone-200">
                  <ChefHat className="w-12 h-12 text-stone-300 mx-auto mb-3" />
                  <h3 className="font-bold text-stone-700">No orders in "{orderStatusFilter}"</h3>
                  <p className="text-xs text-stone-500 mt-1">
                    New table orders placed via QR will appear here automatically in real time.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {orders
                    .filter((o) => o.status === orderStatusFilter)
                    .map((order) => (
                      <div
                        key={order.id}
                        className="bg-white rounded-2xl border border-stone-200 shadow-sm overflow-hidden flex flex-col"
                      >
                        {/* Ticket Header */}
                        <div className="bg-stone-900 text-white px-4 py-3 flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <span className="bg-[#E85D04] text-white font-black text-sm px-2.5 py-1 rounded-lg">
                              TABLE #{order.tableNumber}
                            </span>
                            <span className="text-xs font-bold text-stone-300">Token #{order.tokenNumber}</span>
                          </div>
                          <span className="text-[11px] text-stone-400 flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            {formatTime(order.createdAt)}
                          </span>
                        </div>

                        {/* Ticket Body */}
                        <div className="p-4 flex-1 space-y-3">
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-bold text-stone-700">{order.customerName}</span>
                            <OrderStatusBadge status={order.status} />
                          </div>

                          <div className="divide-y divide-stone-100 border-t border-b border-stone-100 py-1">
                            {order.items?.map((item, idx) => (
                              <div key={idx} className="py-2">
                                <div className="flex justify-between items-start gap-2">
                                  <span className="font-bold text-sm text-stone-900">
                                    {item.qty} × {item.name}
                                  </span>
                                  <span className="text-xs font-bold text-stone-600 shrink-0">
                                    ₹{item.unitPrice * item.qty}
                                  </span>
                                </div>
                                {item.mods && item.mods.length > 0 && (
                                  <div className="flex flex-wrap gap-1 mt-1">
                                    {item.mods.map((m, mi) => (
                                      <span
                                        key={mi}
                                        className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                                          m.includes('JAIN')
                                            ? 'bg-green-100 text-green-800 border border-green-300'
                                            : 'bg-orange-50 text-orange-800 border border-orange-200'
                                        }`}
                                      >
                                        {m}
                                      </span>
                                    ))}
                                  </div>
                                )}
                              </div>
                            ))}
                          </div>

                          {order.kitchenNotes && (
                            <div className="bg-amber-50 border border-amber-200 rounded-xl p-2.5 text-xs text-amber-900">
                              <span className="font-extrabold">Note: </span>
                              {order.kitchenNotes}
                            </div>
                          )}

                          {order.status === 'cancelled' && order.cancelReason && (
                            <div className="bg-red-50 border border-red-200 rounded-xl p-2.5 text-xs text-red-900">
                              <span className="font-extrabold">Cancelled: </span>
                              {order.cancelReason}
                              {order.cancelledAt ? ` (${formatTime(order.cancelledAt)})` : ''}
                            </div>
                          )}
                        </div>

                        {/* Ticket Footer & Action */}
                        <div className="bg-stone-50 px-4 py-3 border-t border-stone-200 flex items-center justify-between gap-2">
                          <div>
                            <p className="text-[10px] uppercase font-bold text-stone-500">
                              {order.status === 'cancelled' ? 'Voided Bill' : 'Counter Bill'}
                            </p>
                            <p
                              className={`text-lg font-black ${
                                order.status === 'cancelled' ? 'line-through text-stone-400' : 'text-stone-900'
                              }`}
                            >
                              ₹{order.totalAmount}
                            </p>
                          </div>

                          <div className="flex items-center gap-1.5">
                            {(order.status === 'new' || order.status === 'preparing' || order.status === 'served') && (
                              <button
                                onClick={() => {
                                  setCancellingOrder(order);
                                  setCancelReason('Customer requested');
                                }}
                                className="bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 px-3 py-2 rounded-xl text-xs font-extrabold transition"
                              >
                                Cancel
                              </button>
                            )}
                            {order.status === 'new' && (
                              <button
                                onClick={() => updateOrderStatus(order.id, 'preparing')}
                                className="bg-[#E85D04] hover:bg-orange-600 text-white px-3.5 py-2 rounded-xl text-xs font-extrabold shadow-sm transition"
                              >
                                Accept & Prepare
                              </button>
                            )}
                            {order.status === 'preparing' && (
                              <button
                                onClick={() => updateOrderStatus(order.id, 'served')}
                                className="bg-blue-600 hover:bg-blue-700 text-white px-3.5 py-2 rounded-xl text-xs font-extrabold shadow-sm transition"
                              >
                                Mark Served
                              </button>
                            )}
                            {order.status === 'served' && (
                              <button
                                onClick={() => updateOrderStatus(order.id, 'completed')}
                                className="bg-emerald-600 hover:bg-emerald-700 text-white px-3.5 py-2 rounded-xl text-xs font-extrabold shadow-sm transition"
                              >
                                Bill Settled (Clear)
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                </div>
              )}
            </div>
          )}

          {/* STAFF SUB-TAB 2: MENU MANAGER */}
          {staffTab === 'menu' && (
            <div className="max-w-5xl w-full mx-auto p-4 flex-1">
              <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                <div>
                  <h2 className="text-lg font-extrabold text-stone-900">Menu Manager ({menuItems.length} Items)</h2>
                  <p className="text-xs text-stone-500">Toggle Sold Out status or edit prices in real time.</p>
                </div>
                <button
                  onClick={() => setShowAddMenuModal(true)}
                  className="bg-[#E85D04] hover:bg-orange-600 text-white px-4 py-2.5 rounded-xl text-xs font-extrabold flex items-center gap-1.5 shadow-sm"
                >
                  <Plus className="w-4 h-4" />
                  Add New Item
                </button>
              </div>

              <div className="bg-white rounded-2xl border border-stone-200 overflow-hidden shadow-sm">
                <div className="divide-y divide-stone-100">
                  {menuItems.map((item) => (
                    <div key={item.id} className="p-3.5 flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0 flex-1">
                        <PureVegIcon size={14} />
                        <div className="min-w-0">
                          <p className={`font-bold text-sm truncate ${!item.available ? 'line-through text-stone-400' : 'text-stone-900'}`}>
                            {item.name}
                          </p>
                          <p className="text-[11px] text-stone-500">{item.category}</p>
                        </div>
                      </div>

                      <div className="flex items-center gap-3">
                        {/* Inline Price Editor */}
                        {editingMenuId === item.id ? (
                          <div className="flex items-center gap-1">
                            <input
                              type="number"
                              value={editPriceValue}
                              onChange={(e) => setEditPriceValue(e.target.value)}
                              className="w-20 px-2 py-1 text-xs font-bold border border-orange-400 rounded-lg"
                              autoFocus
                            />
                            <button
                              onClick={() => saveItemPrice(item)}
                              className="p-1.5 bg-emerald-600 text-white rounded-lg"
                            >
                              <Check className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => setEditingMenuId(null)}
                              className="p-1.5 bg-stone-200 text-stone-700 rounded-lg"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ) : (
                          <button
                            onClick={() => {
                              setEditingMenuId(item.id);
                              setEditPriceValue(String(item.price));
                            }}
                            className="flex items-center gap-1 text-sm font-extrabold text-stone-800 hover:text-[#E85D04] px-2 py-1 rounded-lg hover:bg-orange-50"
                            title="Edit Price"
                          >
                            ₹{item.price}
                            <Edit3 className="w-3 h-3 text-stone-400" />
                          </button>
                        )}

                        {/* Availability Toggle */}
                        <button
                          onClick={() => toggleItemAvailability(item)}
                          className={`px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                            item.available
                              ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200'
                              : 'bg-red-100 text-red-700 hover:bg-red-200'
                          }`}
                        >
                          {item.available ? 'Available' : 'Sold Out'}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* STAFF SUB-TAB 3: TABLE QR CODE STUDIO */}
          {staffTab === 'qr' && (
            <div className="max-w-6xl w-full mx-auto p-4 flex-1">
              {/* Studio Controls */}
              <div className="bg-white rounded-2xl p-4 border border-stone-200 shadow-sm mb-6 no-print">
                <div className="flex flex-wrap items-end justify-between gap-4">
                  <div className="flex flex-wrap items-end gap-4 flex-1">
                    <div>
                      <label className="block text-xs font-bold text-stone-600 mb-1">Number of Tables</label>
                      <input
                        type="number"
                        min={1}
                        max={20}
                        value={tableCount}
                        onChange={(e) => setTableCount(Math.min(20, Math.max(1, parseInt(e.target.value, 10) || 1)))}
                        className="w-28 px-3 py-2 rounded-xl border border-stone-300 text-sm font-bold"
                      />
                    </div>
                    <div className="flex-1 min-w-[220px]">
                      <label className="block text-xs font-bold text-stone-600 mb-1">Store Menu Base URL</label>
                      <input
                        type="text"
                        value={baseUrl}
                        onChange={(e) => setBaseUrl(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-stone-300 text-xs font-mono"
                      />
                    </div>
                  </div>
                  <button
                    onClick={() => window.print()}
                    className="bg-stone-900 hover:bg-stone-800 text-white px-5 py-2.5 rounded-xl text-xs font-extrabold flex items-center gap-2 shadow-md"
                  >
                    <Printer className="w-4 h-4" />
                    Print All QR Cards
                  </button>
                </div>
              </div>

              {/* Printable Burger King-Style Table Tent Cards */}
              <div id="qr-print-area" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {Array.from({ length: tableCount }, (_, i) => i + 1).map((tNum) => {
                  const cleanBase = baseUrl.trim().split('?')[0] || 'https://jayshree-sandwich-kadi.onrender.com';
                  const qrUrl = `${cleanBase}?table=${tNum}`;
                  return (
                    <div
                      key={tNum}
                      className="qr-card-print bg-white rounded-3xl border-2 border-stone-900 overflow-hidden shadow-md flex flex-col items-center text-center"
                    >
                      {/* Card Top Banner */}
                      <div className="w-full bg-stone-900 text-white py-3.5 px-4 flex flex-col items-center">
                        <div className="bg-white rounded-xl px-2.5 py-1.5 shadow-sm mb-2">
                          <img
                            src="/logo.jpg"
                            alt="Jayshree Sandwich"
                            className="h-10 w-auto object-contain"
                          />
                        </div>
                        <p className="text-[10px] uppercase tracking-widest text-amber-400 font-bold">
                          100% Pure Veg • Kadi
                        </p>
                        <p className="text-[10px] text-stone-300 mt-0.5">Ganesh Plaza, Balapir Road</p>
                      </div>

                      {/* QR Body */}
                      <div className="p-5 flex flex-col items-center flex-1 justify-center">
                        <span className="bg-[#E85D04] text-white text-xs font-black uppercase tracking-wider px-4 py-1 rounded-full mb-3">
                          Scan to Order
                        </span>

                        <QRCodeDisplay value={qrUrl} size={170} />

                        <div className="mt-4 bg-stone-100 border border-stone-300 rounded-2xl px-6 py-2">
                          <span className="text-xs font-bold text-stone-500 uppercase tracking-wider">Table</span>
                          <p className="text-3xl font-black text-stone-900 leading-none mt-0.5">#{tNum}</p>
                        </div>

                        <p className="text-[11px] font-bold text-stone-600 mt-3">
                          No Online Payment • Pay at Counter
                        </p>
                      </div>

                      {/* Preview Button (Hidden when printing) */}
                      <div className="w-full px-4 pb-4 no-print">
                        <button
                          onClick={() => {
                            setTableNumber(tNum);
                            setMode('customer');
                            showToast(`Previewing Table #${tNum} Menu`);
                          }}
                          className="w-full py-2 rounded-xl bg-orange-50 hover:bg-orange-100 text-[#E85D04] text-xs font-extrabold flex items-center justify-center gap-1.5 border border-orange-200"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                          Preview Table #{tNum}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ==================================================================== */}
      {/* MODALS & DRAWERS                                                     */}
      {/* ==================================================================== */}

      {/* 1. CUSTOMIZATION MODAL */}
      {customizingItem && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="bg-white w-full max-w-md rounded-t-3xl sm:rounded-3xl p-5 shadow-2xl animate-in slide-in-from-bottom">
            <div className="flex items-start justify-between gap-2 pb-3 border-b border-stone-100">
              <div>
                <div className="flex items-center gap-1.5">
                  <PureVegIcon size={14} />
                  <h3 className="font-extrabold text-lg text-stone-900">{customizingItem.name}</h3>
                </div>
                <p className="text-xs text-stone-500 mt-0.5">Base price: ₹{customizingItem.price}</p>
              </div>
              <button onClick={() => setCustomizingItem(null)} className="p-1.5 bg-stone-100 rounded-full">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="py-4 space-y-4">
              {/* Prep Style */}
              {customizingItem.customizable === 'sandwich' && (
                <div>
                  <p className="text-xs font-extrabold uppercase text-stone-500 mb-2">Preparation Style</p>
                  <div className="grid grid-cols-2 gap-2">
                    {['Regular', 'Grilled'].map((opt) => (
                      <button
                        key={opt}
                        onClick={() => setCustomPrep(opt)}
                        className={`py-2.5 rounded-xl text-xs font-bold border transition ${
                          customPrep === opt
                            ? 'bg-orange-50 border-[#E85D04] text-[#E85D04]'
                            : 'bg-white border-stone-200 text-stone-700'
                        }`}
                      >
                        {opt}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {customizingItem.customizable === 'vadapav' && (
                <div>
                  <p className="text-xs font-extrabold uppercase text-stone-500 mb-2">Butter / Oil Style</p>
                  <div className="grid grid-cols-2 gap-2">
                    {['Oil', 'Amul Butter (+₹15)'].map((opt) => (
                      <button
                        key={opt}
                        onClick={() => setCustomPrep(opt)}
                        className={`py-2.5 rounded-xl text-xs font-bold border transition ${
                          customPrep === opt
                            ? 'bg-orange-50 border-[#E85D04] text-[#E85D04]'
                            : 'bg-white border-stone-200 text-stone-700'
                        }`}
                      >
                        {opt}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Quick Toggles */}
              <div>
                <p className="text-xs font-extrabold uppercase text-stone-500 mb-2">Add-ons & Dietary</p>
                <div className="space-y-2">
                  <label className="flex items-center justify-between p-3 rounded-xl border border-stone-200 cursor-pointer hover:bg-stone-50">
                    <span className="text-sm font-bold text-stone-800">Extra Grated Cheese</span>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-stone-500">+₹25</span>
                      <input
                        type="checkbox"
                        checked={customExtraCheese}
                        onChange={(e) => setCustomExtraCheese(e.target.checked)}
                        className="w-4 h-4 accent-[#E85D04]"
                      />
                    </div>
                  </label>

                  <label className="flex items-center justify-between p-3 rounded-xl border border-stone-200 cursor-pointer hover:bg-stone-50">
                    <span className="text-sm font-bold text-green-800 flex items-center gap-1.5">
                      <Leaf className="w-4 h-4 text-green-600" />
                      Jain (No Onion-Garlic)
                    </span>
                    <input
                      type="checkbox"
                      checked={customJain}
                      onChange={(e) => setCustomJain(e.target.checked)}
                      className="w-4 h-4 accent-green-600"
                    />
                  </label>
                </div>
              </div>

              {/* Spice Level */}
              <div>
                <p className="text-xs font-extrabold uppercase text-stone-500 mb-2">Spice Preference</p>
                <div className="grid grid-cols-3 gap-2">
                  {['Less Spicy', 'Regular', 'Extra Spicy'].map((sp) => (
                    <button
                      key={sp}
                      onClick={() => setCustomSpice(sp)}
                      className={`py-2 rounded-xl text-xs font-bold border transition ${
                        customSpice === sp
                          ? 'bg-orange-50 border-[#E85D04] text-[#E85D04]'
                          : 'bg-white border-stone-200 text-stone-700'
                      }`}
                    >
                      {sp}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <button
              onClick={confirmCustomization}
              className="w-full bg-[#E85D04] hover:bg-orange-600 text-white py-3.5 rounded-2xl font-extrabold text-sm shadow-lg transition"
            >
              Add to Tray • ₹
              {customizingItem.price +
                (customExtraCheese ? 25 : 0) +
                (customPrep === 'Amul Butter (+₹15)' ? 15 : 0)}
            </button>
          </div>
        </div>
      )}

      {/* 2. CART DRAWER */}
      {isCartOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-end sm:items-center justify-center">
          <div className="bg-white w-full max-w-lg max-h-[90vh] rounded-t-3xl sm:rounded-3xl flex flex-col shadow-2xl overflow-hidden">
            <div className="px-5 py-4 bg-stone-900 text-white flex items-center justify-between">
              <div>
                <h3 className="font-extrabold text-base">Your Table #{tableNumber} Tray</h3>
                <p className="text-[11px] text-stone-400">Jayshree Sandwich • Kadi</p>
              </div>
              <button onClick={() => setIsCartOpen(false)} className="p-1.5 bg-stone-800 rounded-full">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 overflow-y-auto flex-1 space-y-4">
              {/* Cart Items */}
              <div className="divide-y divide-stone-100">
                {cart.map((item) => {
                  const menuMatch = menuItems.find((m) => m.id === item.itemId || m.name === item.name);
                  const isSoldOut = menuMatch && menuMatch.available === false;
                  return (
                    <div key={item.cartKey} className="py-3 flex items-center justify-between gap-3">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <p className={`font-bold text-sm ${isSoldOut ? 'line-through text-red-500' : 'text-stone-900'}`}>
                            {item.name}
                          </p>
                          {isSoldOut && (
                            <span className="text-[10px] font-bold uppercase bg-red-100 text-red-700 px-1.5 py-0.5 rounded">
                              Sold Out
                            </span>
                          )}
                        </div>
                        {item.mods.length > 0 && (
                          <p className="text-[11px] text-stone-500 mt-0.5">{item.mods.join(' • ')}</p>
                        )}
                        <p className="text-xs font-extrabold text-stone-700 mt-1">₹{item.unitPrice * item.qty}</p>
                      </div>
                      <div className="flex items-center gap-2 bg-stone-100 rounded-xl p-1">
                        <button
                          onClick={() => updateCartQty(item.cartKey, -1)}
                          className="p-1.5 bg-white rounded-lg shadow-sm text-stone-700"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="w-6 text-center text-xs font-black">{item.qty}</span>
                        <button
                          onClick={() => updateCartQty(item.cartKey, 1)}
                          disabled={isSoldOut || item.qty >= 50}
                          className="p-1.5 bg-white rounded-lg shadow-sm text-[#E85D04] disabled:opacity-40"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Customer Name (Required) & Notes */}
              <div className="space-y-3 pt-2 border-t border-stone-100">
                <div>
                  <label className="block text-xs font-bold text-stone-600 mb-1">
                    Your Name <span className="text-red-600">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={40}
                    value={customerName}
                    onChange={(e) => {
                      setCustomerName(e.target.value);
                      if (nameError) setNameError('');
                    }}
                    placeholder="Enter your name (required)"
                    className={`w-full px-3.5 py-2.5 rounded-xl border text-sm focus:outline-none ${
                      nameError
                        ? 'border-red-500 bg-red-50/40 focus:border-red-600'
                        : 'border-stone-200 focus:border-[#E85D04]'
                    }`}
                  />
                  {nameError && <p className="text-xs font-semibold text-red-600 mt-1">{nameError}</p>}
                </div>
                <div>
                  <label className="block text-xs font-bold text-stone-600 mb-1">Special Kitchen Instructions</label>
                  <input
                    type="text"
                    maxLength={200}
                    value={kitchenNotes}
                    onChange={(e) => setKitchenNotes(e.target.value)}
                    placeholder="e.g., Extra green chutney, cut in 4 pieces..."
                    className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-sm focus:outline-none focus:border-[#E85D04]"
                  />
                </div>
              </div>

              {/* No Online Payment Notice */}
              <div className="bg-amber-50 border border-amber-200 rounded-2xl p-3.5 flex items-start gap-2.5">
                <Receipt className="w-5 h-5 text-[#E85D04] shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs font-extrabold text-amber-950">No Online Payment Required</p>
                  <p className="text-[11px] text-amber-800 mt-0.5">
                    Pay at the counter after your meal. Your order goes directly to our kitchen!
                  </p>
                </div>
              </div>
            </div>

            {/* Place Order Button */}
            <div className="p-4 bg-stone-50 border-t border-stone-200">
              <div className="flex justify-between items-center mb-3">
                <span className="text-xs font-bold text-stone-500">Estimated Counter Bill</span>
                <span className="text-xl font-black text-stone-900">₹{cartTotal}</span>
              </div>
              <button
                onClick={placeOrder}
                disabled={isPlacingOrder}
                className="w-full bg-[#E85D04] hover:bg-orange-600 disabled:opacity-50 text-white py-3.5 rounded-2xl font-extrabold text-sm shadow-lg transition active:scale-[0.99]"
              >
                {isPlacingOrder ? 'Sending to Kitchen...' : `Place Order to Table #${tableNumber}`}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 3. ORDER SUCCESS MODAL */}
      {orderSuccessModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-sm rounded-3xl p-6 text-center shadow-2xl">
            <div className="w-14 h-14 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto mb-3">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <h3 className="text-xl font-black text-stone-900">Order Sent to Kitchen!</h3>
            <p className="text-xs text-stone-500 mt-1">
              Sit back & relax at <strong>Table #{orderSuccessModal.tableNumber}</strong>.
            </p>

            <div className="my-4 bg-stone-100 rounded-2xl p-4">
              <p className="text-[11px] uppercase font-bold text-stone-500">Order Token</p>
              <p className="text-3xl font-black text-[#E85D04]">#{orderSuccessModal.tokenNumber}</p>
              <p className="text-xs font-bold text-stone-700 mt-1">
                Counter Bill: ₹{orderSuccessModal.totalAmount} (Pay at Counter)
              </p>
            </div>

            <div className="flex gap-2">
              <button
                onClick={() => {
                  setOrderSuccessModal(null);
                  setIsMyOrdersOpen(true);
                }}
                className="flex-1 bg-stone-900 text-white py-3 rounded-xl text-xs font-extrabold"
              >
                Track Live Status
              </button>
              <button
                onClick={() => setOrderSuccessModal(null)}
                className="flex-1 bg-stone-100 text-stone-800 py-3 rounded-xl text-xs font-extrabold"
              >
                Order More
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 4. MY TABLE ORDERS DRAWER */}
      {isMyOrdersOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-end sm:items-center justify-center">
          <div className="bg-white w-full max-w-md max-h-[85vh] rounded-t-3xl sm:rounded-3xl flex flex-col shadow-2xl overflow-hidden">
            <div className="px-5 py-4 bg-stone-900 text-white flex items-center justify-between">
              <h3 className="font-extrabold text-base">Live Orders • Table #{tableNumber}</h3>
              <button onClick={() => setIsMyOrdersOpen(false)} className="p-1.5 bg-stone-800 rounded-full">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 overflow-y-auto space-y-3 flex-1">
              {myTableOrders.length === 0 ? (
                <p className="text-center text-sm text-stone-500 py-8">No active orders for Table #{tableNumber}.</p>
              ) : (
                <>
                  {myTableOrders.map((order) => (
                    <div
                      key={order.id}
                      className={`border rounded-2xl p-4 space-y-2.5 ${
                        order.status === 'cancelled' ? 'border-red-200 bg-red-50/40' : 'border-stone-200'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-black text-sm text-stone-900">Token #{order.tokenNumber}</span>
                        <OrderStatusBadge status={order.status} />
                      </div>
                      <div className="text-xs text-stone-600 space-y-1">
                        {order.items?.map((it, i) => (
                          <div key={i} className="flex justify-between">
                            <span>
                              {it.qty} × {it.name}
                            </span>
                            <span className="font-bold">₹{it.unitPrice * it.qty}</span>
                          </div>
                        ))}
                      </div>
                      {order.status === 'cancelled' ? (
                        <div className="pt-2 border-t border-red-200/70 flex items-center justify-between gap-2">
                          <p className="text-xs font-semibold text-red-700">
                            Reason: {order.cancelReason || 'Cancelled by staff'}
                          </p>
                          <button
                            onClick={() => dismissCancelledOrder(order.id)}
                            className="text-xs font-bold text-red-700 bg-white border border-red-200 px-2.5 py-1 rounded-lg hover:bg-red-50 shrink-0"
                          >
                            Dismiss
                          </button>
                        </div>
                      ) : (
                        <div className="pt-2 border-t border-stone-100 flex justify-between items-center text-xs font-extrabold">
                          <span className="text-stone-500">Pay at Counter</span>
                          <span className="text-stone-900 text-sm">₹{order.totalAmount}</span>
                        </div>
                      )}
                    </div>
                  ))}
                  {activeTableBillTotal > 0 && (
                    <div className="bg-stone-100 rounded-2xl px-4 py-3 flex justify-between items-center text-xs font-extrabold">
                      <span className="text-stone-600">Combined Active Counter Bill</span>
                      <span className="text-stone-900 text-base">₹{activeTableBillTotal}</span>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* 5. STAFF PIN MODAL */}
      {showPinModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <form onSubmit={handlePinSubmit} className="bg-white w-full max-w-xs rounded-3xl p-6 shadow-2xl text-center">
            <div className="w-12 h-12 bg-stone-100 rounded-2xl flex items-center justify-center mx-auto mb-3">
              <Lock className="w-6 h-6 text-stone-700" />
            </div>
            <h3 className="font-extrabold text-lg text-stone-900">Staff / Owner Access</h3>
            <p className="text-xs text-stone-500 mt-1">Enter Staff PIN to open Kitchen Board & QR Studio.</p>
            <p className="text-[11px] font-bold text-[#E85D04] bg-orange-50 py-1 px-2 rounded-lg mt-2 inline-block">
              Demo PIN: 1234
            </p>

            <input
              type="password"
              inputMode="numeric"
              value={pinInput}
              onChange={(e) => {
                setPinInput(e.target.value);
                setPinError('');
              }}
              placeholder="Enter 4-digit PIN"
              className="w-full mt-4 px-4 py-3 text-center text-lg font-black tracking-widest border border-stone-300 rounded-xl focus:outline-none focus:border-[#E85D04]"
              autoFocus
            />
            {pinError && <p className="text-xs text-red-600 font-semibold mt-2">{pinError}</p>}

            <div className="flex gap-2 mt-4">
              <button
                type="button"
                onClick={() => {
                  setShowPinModal(false);
                  setPinInput('');
                  setPinError('');
                }}
                className="flex-1 py-2.5 rounded-xl bg-stone-100 text-stone-700 text-xs font-bold"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="flex-1 py-2.5 rounded-xl bg-stone-900 text-white text-xs font-extrabold"
              >
                Unlock
              </button>
            </div>
          </form>
        </div>
      )}

      {/* 6. ADD NEW MENU ITEM MODAL (STAFF) */}
      {showAddMenuModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <form onSubmit={handleAddNewMenuItem} className="bg-white w-full max-w-md rounded-3xl p-5 shadow-2xl space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-stone-100">
              <h3 className="font-extrabold text-base text-stone-900">Add New Menu Item</h3>
              <button type="button" onClick={() => setShowAddMenuModal(false)} className="p-1 bg-stone-100 rounded-full">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div>
              <label className="block text-xs font-bold text-stone-600 mb-1">Item Name</label>
              <input
                required
                minLength={2}
                maxLength={60}
                type="text"
                value={newItemForm.name}
                onChange={(e) => setNewItemForm({ ...newItemForm, name: e.target.value })}
                placeholder="e.g., Cheese Garlic Sandwich"
                className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-stone-600 mb-1">Category</label>
                <select
                  value={newItemForm.category}
                  onChange={(e) => setNewItemForm({ ...newItemForm, category: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm bg-white"
                >
                  {CATEGORIES.filter((c) => c !== 'All').map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-stone-600 mb-1">Price (₹ INR)</label>
                <input
                  required
                  type="number"
                  min={1}
                  max={10000}
                  step={1}
                  value={newItemForm.price}
                  onChange={(e) => setNewItemForm({ ...newItemForm, price: e.target.value })}
                  placeholder="120"
                  className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-bold text-stone-600 mb-1">Customization Options</label>
              <select
                value={newItemForm.customizable}
                onChange={(e) => setNewItemForm({ ...newItemForm, customizable: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm bg-white"
              >
                <option value="sandwich">Sandwich (Regular/Grilled, Extra Cheese, Jain, Spice)</option>
                <option value="vadapav">Vadapav / Dabeli (Oil/Amul Butter, Extra Cheese, Jain, Spice)</option>
                <option value="burger">Burger (Extra Cheese, Jain, Spice)</option>
                <option value="pizza">Pizza (Extra Cheese, Jain, Spice)</option>
                <option value="puff">Puff / Bun (Extra Cheese, Jain, Spice)</option>
                <option value="none">None (No customization)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-stone-600 mb-1">Short Description</label>
              <input
                type="text"
                maxLength={160}
                value={newItemForm.desc}
                onChange={(e) => setNewItemForm({ ...newItemForm, desc: e.target.value })}
                placeholder="Tasty description..."
                className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm"
              />
            </div>
            <button
              type="submit"
              className="w-full bg-[#E85D04] hover:bg-orange-600 text-white py-3 rounded-xl font-extrabold text-sm mt-2"
            >
              Save to Live Menu
            </button>
          </form>
        </div>
      )}
      {/* 7. CANCEL ORDER CONFIRMATION MODAL (STAFF) */}
      {cancellingOrder && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <form onSubmit={confirmCancelOrder} className="bg-white w-full max-w-sm rounded-3xl p-5 shadow-2xl space-y-4">
            <div className="flex items-start justify-between gap-2 pb-2 border-b border-stone-100">
              <div>
                <h3 className="font-extrabold text-base text-stone-900">
                  Cancel Table #{cancellingOrder.tableNumber} Order?
                </h3>
                <p className="text-xs text-stone-500 mt-0.5">
                  Token #{cancellingOrder.tokenNumber} • {cancellingOrder.customerName} • ₹{cancellingOrder.totalAmount}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCancellingOrder(null)}
                className="p-1 bg-stone-100 rounded-full"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div>
              <p className="text-xs font-bold text-stone-600 mb-2">Select Reason</p>
              <div className="flex flex-wrap gap-1.5 mb-2.5">
                {['Customer requested', 'Item out of stock', 'Duplicate order', 'Kitchen busy'].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setCancelReason(preset)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition ${
                      cancelReason === preset
                        ? 'bg-red-50 border-red-400 text-red-700'
                        : 'bg-white border-stone-200 text-stone-600 hover:bg-stone-50'
                    }`}
                  >
                    {preset}
                  </button>
                ))}
              </div>
              <input
                type="text"
                maxLength={120}
                required
                value={cancelReason}
                onChange={(e) => setCancelReason(e.target.value)}
                placeholder="Reason shown to customer..."
                className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm focus:outline-none focus:border-red-500"
              />
            </div>

            <div className="flex gap-2 pt-1">
              <button
                type="button"
                onClick={() => setCancellingOrder(null)}
                className="flex-1 py-2.5 rounded-xl bg-stone-100 text-stone-700 text-xs font-bold"
              >
                Keep Order
              </button>
              <button
                type="submit"
                className="flex-1 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-extrabold"
              >
                Confirm Cancel
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
