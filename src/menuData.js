export const CATEGORIES = [
  'All',
  'Special Sandwiches',
  'Classic Sandwiches',
  'Vadapav & Dabeli',
  'Burgers & Pizza',
  'Puffs & Buns',
  'Beverages'
];

export const INITIAL_MENU = [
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
