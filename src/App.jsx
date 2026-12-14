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

// ============================================================================
// FIREBASE INITIALIZATION (OUTSIDE COMPONENT)
// ============================================================================
const firebaseConfig = typeof __firebase_config !== 'undefined' ? JSON.parse(__firebase_config) : null;
const app = firebaseConfig ? initializeApp(firebaseConfig) : null;
const auth = app ? getAuth(app) : null;
const db = app ? getFirestore(app) : null;
const appId = typeof __app_id !== 'undefined' ? __app_id : 'jayshree-sandwich-kadi';

// ============================================================================
// AUTHENTIC JAYSHREE SANDWICH (KADI) MENU DATA
// ============================================================================
const CATEGORIES = [
  'All',
  'Special Sandwiches',
  'Classic Sandwiches',
  'Vadapav & Dabeli',
  'Burgers & Pizza',
  'Puffs & Buns',
  'Beverages'
];

const INITIAL_MENU = [
  // Special Sandwiches
  { id: 'sp-1', name: 'Ghughra Sandwich', category: 'Special Sandwiches', price: 140, desc: 'Signature Kadi special loaded with spiced veggies, green chutney & melted cheese.', bestseller: true, customizable: 'sandwich', available: true },
  { id: 'sp-2', name: 'Paneer Masala Sandwich', category: 'Special Sandwiches', price: 170, desc: 'Rich spiced paneer cubes tossed with onions, capsicum & signature masala.', bestseller: true, customizable: 'sandwich', available: true },
  { id: 'sp-3', name: '7 Cheese Sandwich', category: 'Special Sandwiches', price: 180, desc: 'Ultimate cheesy indulgence layered with 7 varieties of creamy & melted cheese.', bestseller: true, customizable: 'sandwich', available: true },
  { id: 'sp-4', name: 'Cheese Corn Sandwich', category: 'Special Sandwiches', price: 150, desc: 'Sweet golden corn kernels blended with creamy cheese & mild herbs.', bestseller: false, customizable: 'sandwich', available: true },
  { id: 'sp-5', name: 'Mexican Sandwich', category: 'Special Sandwiches', price: 130, desc: 'Zesty Mexican salsa, crunchy veggies, jalapeños & melted cheese.', bestseller: false, customizable: 'sandwich', available: true },
  { id: 'sp-6', name: 'Veg Cheese Mayo Sandwich', category: 'Special Sandwiches', price: 110, desc: 'Crisp garden veggies tossed in creamy mayo and topped with grated cheese.', bestseller: false, customizable: 'sandwich', available: true },
  { id: 'sp-7', name: '3-in-1 Sandwich', category: 'Special Sandwiches', price: 120, desc: 'Triple-layered delight combining chutney, spiced aloo masala & cheese.', bestseller: true, customizable: 'sandwich', available: true },
  { id: 'sp-8', name: 'Cheese Pineapple Sandwich', category: 'Special Sandwiches', price: 120, desc: 'Sweet & tangy pineapple jam paired with generous grated Amul cheese.', bestseller: false, customizable: 'sandwich', available: true },
  { id: 'sp-9', name: 'Cheese Choco Rabdi Sandwich', category: 'Special Sandwiches', price: 110, desc: 'Sweet fusion treat with rich chocolate, rabdi & creamy cheese.', bestseller: false, customizable: 'sandwich', available: true },

  // Classic Sandwiches
  { id: 'cl-1', name: 'Aloo Matar Sandwich', category: 'Classic Sandwiches', price: 60, desc: 'Classic spiced potato & green peas stuffing with tangy green chutney.', bestseller: true, customizable: 'sandwich', available: true },
  { id: 'cl-2', name: 'Vegetable Sandwich', category: 'Classic Sandwiches', price: 60, desc: 'Fresh cucumber, tomato, potato & beetroot with house sandwich masala.', bestseller: false, customizable: 'sandwich', available: true },
  { id: 'cl-3', name: 'Cheese Chutney Sandwich', category: 'Classic Sandwiches', price: 90, desc: 'Spicy mint-coriander chutney topped with freshly grated cheese.', bestseller: false, customizable: 'sandwich', available: true },
  { id: 'cl-4', name: 'Veg Cheese Sandwich', category: 'Classic Sandwiches', price: 95, desc: 'Fresh sliced veggies layered with butter, chutney & grated cheese.', bestseller: true, customizable: 'sandwich', available: true },
  { id: 'cl-5', name: 'Chocolate Sandwich', category: 'Classic Sandwiches', price: 65, desc: 'Kids favorite loaded with rich melted chocolate spread.', bestseller: false, customizable: 'sandwich', available: true },
  { id: 'cl-6', name: 'Bread Butter Jam', category: 'Classic Sandwiches', price: 55, desc: 'Soft bread generously slathered with Amul butter & mixed fruit jam.', bestseller: false, customizable: 'sandwich', available: true },

  // Vadapav & Dabeli
  { id: 'vd-1', name: 'Regular Vadapav', category: 'Vadapav & Dabeli', price: 40, desc: 'Hot crispy batata vada inside soft pav with garlic & sweet chutney.', bestseller: true, customizable: 'vadapav', available: true },
  { id: 'vd-2', name: 'Cheese Vadapav', category: 'Vadapav & Dabeli', price: 70, desc: 'Classic hot vadapav loaded with freshly grated cheese.', bestseller: true, customizable: 'vadapav', available: true },
  { id: 'vd-3', name: 'Cheese Tandoori Vadapav', category: 'Vadapav & Dabeli', price: 95, desc: 'Smoky tandoori mayo & melted cheese over our signature hot vadapav.', bestseller: true, customizable: 'vadapav', available: true },
  { id: 'vd-4', name: 'Cheese Peri Peri Vadapav', category: 'Vadapav & Dabeli', price: 95, desc: 'Fiery peri peri spice & creamy cheese twist on the classic vadapav.', bestseller: false, customizable: 'vadapav', available: true },
  { id: 'vd-5', name: 'Cheese Mayo Vadapav', category: 'Vadapav & Dabeli', price: 85, desc: 'Rich creamy mayonnaise and cheese layered inside a toasted vadapav.', bestseller: false, customizable: 'vadapav', available: true },
  { id: 'vd-6', name: 'Chatpata Vadapav', category: 'Vadapav & Dabeli', price: 65, desc: 'Tangy, spicy street-style masala mix with crunchy sev & chutneys.', bestseller: false, customizable: 'vadapav', available: true },
  { id: 'vd-7', name: 'Cheese Dabeli', category: 'Vadapav & Dabeli', price: 70, desc: 'Kutchi spiced potato filling, masala peanuts, pomegranate & cheese.', bestseller: true, customizable: 'vadapav', available: true },
  { id: 'vd-8', name: 'Tandoori Dabeli', category: 'Vadapav & Dabeli', price: 65, desc: 'Classic sweet-spicy dabeli upgraded with smoky tandoori sauce.', bestseller: false, customizable: 'vadapav', available: true },

  // Burgers & Pizza
  { id: 'bp-1', name: 'Simple Veg Burger', category: 'Burgers & Pizza', price: 60, desc: 'Crispy herb-veg patty with fresh lettuce, tomato & tangy sauce.', bestseller: false, customizable: 'burger', available: true },
  { id: 'bp-2', name: 'Cheese Mayo Burger', category: 'Burgers & Pizza', price: 80, desc: 'Crunchy veg patty topped with creamy mayo & a melted cheese slice.', bestseller: true, customizable: 'burger', available: true },
  { id: 'bp-3', name: 'Cheese Tandoori Burger', category: 'Burgers & Pizza', price: 100, desc: 'Double flavor with smoky tandoori dressing, cheese & crispy patty.', bestseller: false, customizable: 'burger', available: true },
  { id: 'bp-4', name: 'Cheese Peri Peri Burger', category: 'Burgers & Pizza', price: 100, desc: 'Zesty peri peri spiced veg burger with creamy cheese.', bestseller: false, customizable: 'burger', available: true },
  { id: 'bp-5', name: 'Reg. Cheese Pizza', category: 'Burgers & Pizza', price: 110, desc: 'Freshly baked 6-inch pizza base with house sauce, veggies & mozzarella.', bestseller: true, customizable: 'pizza', available: true },
  { id: 'bp-6', name: 'Tandoori Paneer Pizza', category: 'Burgers & Pizza', price: 140, desc: 'Marinated tandoori paneer chunks, capsicum, onion & melted cheese.', bestseller: true, customizable: 'pizza', available: true },
  { id: 'bp-7', name: 'Puffizza', category: 'Burgers & Pizza', price: 110, desc: 'Flaky crispy puff pastry baked pizza-style with sauce, veggies & cheese.', bestseller: true, customizable: 'pizza', available: true },

  // Puffs & Buns
  { id: 'pb-1', name: 'Regular Puff', category: 'Puffs & Buns', price: 35, desc: 'Flaky golden-baked pastry filled with spiced potato masala.', bestseller: true, customizable: 'puff', available: true },
  { id: 'pb-2', name: 'Chinese Puff', category: 'Puffs & Buns', price: 40, desc: 'Crispy puff stuffed with savory Indo-Chinese veggie filling.', bestseller: false, customizable: 'puff', available: true },
  { id: 'pb-3', name: 'Cheese Veg Mayo Puff', category: 'Puffs & Buns', price: 80, desc: 'Stuffed with creamy veg mayo, onions, sev & generous grated cheese.', bestseller: true, customizable: 'puff', available: true },
  { id: 'pb-4', name: 'Paneer Puff', category: 'Puffs & Buns', price: 80, desc: 'Flaky puff loaded with spiced paneer bhurji & house chutneys.', bestseller: false, customizable: 'puff', available: true },
  { id: 'pb-5', name: 'Butter Jam Maska Bun', category: 'Puffs & Buns', price: 45, desc: 'Soft sweet bun generously toasted with Amul butter & fruit jam.', bestseller: false, customizable: 'puff', available: true },
  { id: 'pb-6', name: 'Cheese Masala Bun', category: 'Puffs & Buns', price: 85, desc: 'Toasted maska bun loaded with spicy masala & melted cheese.', bestseller: false, customizable: 'puff', available: true },

  // Beverages
  { id: 'bv-1', name: 'Cold Coco', category: 'Beverages', price: 100, desc: 'Thick, rich, chilled Gujarati-style chocolate cold coco.', bestseller: true, customizable: 'none', available: true },
  { id: 'bv-2', name: 'Chass / Buttermilk', category: 'Beverages', price: 15, desc: 'Refreshing chilled spiced masala buttermilk.', bestseller: false, customizable: 'none', available: true },
  { id: 'bv-3', name: 'Thums Up / Coca-Cola / Sprite', category: 'Beverages', price: 20, desc: 'Chilled 250ml soft drink bottle (mention preference in notes).', bestseller: false, customizable: 'none', available: true },
  { id: 'bv-4', name: 'Maaza', category: 'Beverages', price: 25, desc: 'Chilled mango fruit drink.', bestseller: false, customizable: 'none', available: true },
  { id: 'bv-5', name: 'Water Bottle', category: 'Beverages', price: 10, desc: 'Sealed chilled packaged drinking water (500ml).', bestseller: false, customizable: 'none', available: true }
];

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
    completed: { bg: 'bg-stone-200 text-stone-700 border-stone-300', label: 'Bill Settled', dot: 'bg-stone-500' }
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

  // Menu & Orders Data (Synced with Firestore)
  const [menuItems, setMenuItems] = useState(INITIAL_MENU);
  const [orders, setOrders] = useState([]);

  // Customer UI State
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState('All');
  const [cart, setCart] = useState([]);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isMyOrdersOpen, setIsMyOrdersOpen] = useState(false);
  const [customerName, setCustomerName] = useState('');
  const [kitchenNotes, setKitchenNotes] = useState('');
  const [isPlacingOrder, setIsPlacingOrder] = useState(false);
  const [orderSuccessModal, setOrderSuccessModal] = useState(null);

  // Customization Modal State
  const [customizingItem, setCustomizingItem] = useState(null);
  const [customPrep, setCustomPrep] = useState('Regular');
  const [customExtraCheese, setCustomExtraCheese] = useState(false);
  const [customJain, setCustomJain] = useState(false);
  const [customSpice, setCustomSpice] = useState('Regular');

  // Staff UI State
  const [orderStatusFilter, setOrderStatusFilter] = useState('new');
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

  // Active orders for current table (not yet completed/settled)
  const myTableOrders = useMemo(() => {
    return orders.filter((o) => Number(o.tableNumber) === Number(tableNumber) && o.status !== 'completed');
  }, [orders, tableNumber]);

  const orderCounts = useMemo(() => {
    return {
      new: orders.filter((o) => o.status === 'new').length,
      preparing: orders.filter((o) => o.status === 'preparing').length,
      served: orders.filter((o) => o.status === 'served').length,
      completed: orders.filter((o) => o.status === 'completed').length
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
    setCart((prev) =>
      prev
        .map((c) => (c.cartKey === cartKey ? { ...c, qty: c.qty + delta } : c))
        .filter((c) => c.qty > 0)
    );
  };

  const placeOrder = async () => {
    if (cart.length === 0 || isPlacingOrder) return;
    setIsPlacingOrder(true);

    const tokenNumber = Math.floor(100 + Math.random() * 900);
    const newOrder = {
      tableNumber: Number(tableNumber),
      tokenNumber,
      customerName: customerName.trim() || `Table ${tableNumber} Guest`,
      kitchenNotes: kitchenNotes.trim(),
      items: cart.map(({ name, qty, unitPrice, mods }) => ({ name, qty, unitPrice, mods })),
      totalAmount: cartTotal,
      status: 'new',
      createdAt: Date.now()
    };

    try {
      if (db && user) {
        await addDoc(collection(db, 'artifacts', appId, 'public', 'data', 'orders'), newOrder);
      } else {
        // Local fallback if offline
        setOrders((prev) => [{ id: `local-${Date.now()}`, ...newOrder }, ...prev]);
      }
      setCart([]);
      setKitchenNotes('');
      setIsCartOpen(false);
      setOrderSuccessModal(newOrder);
    } catch (err) {
      console.error('Place order error:', err);
      showToast('Could not place order. Please try again.', 'error');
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

  const updateOrderStatus = async (orderId, nextStatus) => {
    try {
      if (db && user && !orderId.startsWith('local-')) {
        await updateDoc(doc(db, 'artifacts', appId, 'public', 'data', 'orders', orderId), {
          status: nextStatus
        });
      } else {
        setOrders((prev) => prev.map((o) => (o.id === orderId ? { ...o, status: nextStatus } : o)));
      }
      const labels = {
        preparing: 'Order moved to Preparing',
        served: 'Order marked as Served',
        completed: 'Bill settled & order cleared'
      };
      showToast(labels[nextStatus] || 'Order updated');
    } catch (err) {
      console.error('Status update error:', err);
      showToast('Failed to update order status', 'error');
    }
  };

  const toggleItemAvailability = async (item) => {
    const nextAvail = !item.available;
    try {
      if (db && user) {
        await updateDoc(doc(db, 'artifacts', appId, 'public', 'data', 'menu_items', item.id), {
          available: nextAvail
        });
      } else {
        setMenuItems((prev) => prev.map((m) => (m.id === item.id ? { ...m, available: nextAvail } : m)));
      }
      showToast(`${item.name} marked ${nextAvail ? 'Available' : 'Sold Out'}`);
    } catch (err) {
      console.error('Toggle availability error:', err);
    }
  };

  const saveItemPrice = async (item) => {
    const parsed = parseInt(editPriceValue, 10);
    if (isNaN(parsed) || parsed <= 0) return;
    try {
      if (db && user) {
        await updateDoc(doc(db, 'artifacts', appId, 'public', 'data', 'menu_items', item.id), {
          price: parsed
        });
      } else {
        setMenuItems((prev) => prev.map((m) => (m.id === item.id ? { ...m, price: parsed } : m)));
      }
      setEditingMenuId(null);
      showToast(`Updated ${item.name} price to ₹${parsed}`);
    } catch (err) {
      console.error('Save price error:', err);
    }
  };

  const handleAddNewMenuItem = async (e) => {
    e.preventDefault();
    const parsedPrice = parseInt(newItemForm.price, 10);
    if (!newItemForm.name.trim() || isNaN(parsedPrice) || parsedPrice <= 0) return;

    const id = `custom-${Date.now()}`;
    const itemObj = {
      id,
      name: newItemForm.name.trim(),
      category: newItemForm.category,
      price: parsedPrice,
      desc: newItemForm.desc.trim() || 'Freshly prepared at Jayshree Sandwich, Kadi.',
      bestseller: false,
      customizable: newItemForm.customizable,
      available: true
    };

    try {
      if (db && user) {
        await setDoc(doc(db, 'artifacts', appId, 'public', 'data', 'menu_items', id), itemObj);
      } else {
        setMenuItems((prev) => [itemObj, ...prev]);
      }
      setShowAddMenuModal(false);
      setNewItemForm({ name: '', category: 'Special Sandwiches', price: '', desc: '', customizable: 'sandwich' });
      showToast(`Added ${itemObj.name} to menu`);
    } catch (err) {
      console.error('Add item error:', err);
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
                <div className="flex items-center gap-2">
                  <span className="bg-[#E85D04] p-1.5 rounded-xl">
                    <UtensilsCrossed className="w-5 h-5 text-white" />
                  </span>
                  <h1 className="text-xl font-extrabold tracking-tight">Jayshree Sandwich</h1>
                </div>
                <p className="text-xs text-stone-300 mt-1">Ganesh Plaza, Balapir Road, Kadi • Gujarat</p>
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
                className="w-full bg-amber-50 border border-amber-300 rounded-2xl p-3 flex items-center justify-between shadow-sm hover:bg-amber-100/70 transition"
              >
                <div className="flex items-center gap-2.5">
                  <span className="bg-amber-500 text-white p-2 rounded-xl animate-pulse">
                    <Bell className="w-4 h-4" />
                  </span>
                  <div className="text-left">
                    <p className="text-xs font-extrabold text-amber-950">
                      {myTableOrders.length} Active {myTableOrders.length === 1 ? 'Order' : 'Orders'} on Table #{tableNumber}
                    </p>
                    <p className="text-[11px] text-amber-800">
                      Latest: Token #{myTableOrders[0].tokenNumber} •{' '}
                      <span className="font-bold uppercase">{myTableOrders[0].status}</span>
                    </p>
                  </div>
                </div>
                <span className="text-xs font-bold text-[#E85D04] bg-white px-3 py-1.5 rounded-xl border border-amber-200">
                  Track Live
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
                <span className="bg-[#E85D04] p-2 rounded-xl">
                  <ChefHat className="w-5 h-5 text-white" />
                </span>
                <div>
                  <h1 className="font-extrabold text-base leading-tight">Jayshree Sandwich • Staff Console</h1>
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
              {/* Status Filter Tabs */}
              <div className="flex gap-2 overflow-x-auto pb-3 mb-4">
                {[
                  { id: 'new', label: 'New Orders', count: orderCounts.new, color: 'bg-amber-500' },
                  { id: 'preparing', label: 'Preparing', count: orderCounts.preparing, color: 'bg-blue-500' },
                  { id: 'served', label: 'Served (Unpaid)', count: orderCounts.served, color: 'bg-emerald-500' },
                  { id: 'completed', label: 'Bill Settled', count: orderCounts.completed, color: 'bg-stone-500' }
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
                        </div>

                        {/* Ticket Footer & Action */}
                        <div className="bg-stone-50 px-4 py-3 border-t border-stone-200 flex items-center justify-between gap-2">
                          <div>
                            <p className="text-[10px] uppercase font-bold text-stone-500">Counter Bill</p>
                            <p className="text-lg font-black text-stone-900">₹{order.totalAmount}</p>
                          </div>

                          {order.status === 'new' && (
                            <button
                              onClick={() => updateOrderStatus(order.id, 'preparing')}
                              className="bg-[#E85D04] hover:bg-orange-600 text-white px-4 py-2 rounded-xl text-xs font-extrabold shadow-sm transition"
                            >
                              Accept & Prepare
                            </button>
                          )}
                          {order.status === 'preparing' && (
                            <button
                              onClick={() => updateOrderStatus(order.id, 'served')}
                              className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-xl text-xs font-extrabold shadow-sm transition"
                            >
                              Mark Served
                            </button>
                          )}
                          {order.status === 'served' && (
                            <button
                              onClick={() => updateOrderStatus(order.id, 'completed')}
                              className="bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded-xl text-xs font-extrabold shadow-sm transition"
                            >
                              Bill Settled (Clear)
                            </button>
                          )}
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
                  const qrUrl = `${baseUrl}${baseUrl.includes('?') ? '&' : '?'}table=${tNum}`;
                  return (
                    <div
                      key={tNum}
                      className="qr-card-print bg-white rounded-3xl border-2 border-stone-900 overflow-hidden shadow-md flex flex-col items-center text-center"
                    >
                      {/* Card Top Banner */}
                      <div className="w-full bg-stone-900 text-white py-3.5 px-4">
                        <p className="text-[10px] uppercase tracking-widest text-amber-400 font-bold">
                          100% Pure Veg • Kadi
                        </p>
                        <h3 className="text-lg font-black tracking-tight mt-0.5">Jayshree Sandwich</h3>
                        <p className="text-[10px] text-stone-300">Ganesh Plaza, Balapir Road</p>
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
                {cart.map((item) => (
                  <div key={item.cartKey} className="py-3 flex items-center justify-between gap-3">
                    <div className="flex-1 min-w-0">
                      <p className="font-bold text-sm text-stone-900">{item.name}</p>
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
                        className="p-1.5 bg-white rounded-lg shadow-sm text-[#E85D04]"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {/* Optional Name & Notes */}
              <div className="space-y-3 pt-2 border-t border-stone-100">
                <div>
                  <label className="block text-xs font-bold text-stone-600 mb-1">Your Name (Optional)</label>
                  <input
                    type="text"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="e.g., Rahul"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-sm focus:outline-none focus:border-[#E85D04]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-stone-600 mb-1">Special Kitchen Instructions</label>
                  <input
                    type="text"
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
                myTableOrders.map((order) => (
                  <div key={order.id} className="border border-stone-200 rounded-2xl p-4 space-y-2.5">
                    <div className="flex items-center justify-between">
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
                    <div className="pt-2 border-t border-stone-100 flex justify-between items-center text-xs font-extrabold">
                      <span className="text-stone-500">Pay at Counter</span>
                      <span className="text-stone-900 text-sm">₹{order.totalAmount}</span>
                    </div>
                  </div>
                ))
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
                  value={newItemForm.price}
                  onChange={(e) => setNewItemForm({ ...newItemForm, price: e.target.value })}
                  placeholder="120"
                  className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-bold text-stone-600 mb-1">Short Description</label>
              <input
                type="text"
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
    </div>
  );
}
