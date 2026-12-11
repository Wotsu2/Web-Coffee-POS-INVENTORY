import React, { useState, useEffect } from 'react';

interface MenuProps {
  cart: Record<number, number>;
  setCart: React.Dispatch<React.SetStateAction<Record<number, number>>>;
  onOrder: () => void;
  storeStatus: string;
}

export default function Menu({ cart, setCart, onOrder, storeStatus }: MenuProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [category, setCategory] = useState("all");
  const [sortOrder, setSortOrder] = useState("none");
  const [menuItems, setMenuItems] = useState<any[]>([]);
  const [isCartOpen, setIsCartOpen] = useState(false); // NEW STATE

  useEffect(() => {
    fetch('http://localhost:5000/api/public/menu')
      .then(res => res.json())
      .then(data => setMenuItems(data));
  }, []);

  let processedItems = menuItems.filter(item => {
    const matchesSearch = item.name.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = category === "all" || item.category === category;
    return matchesSearch && matchesCategory;
  });

  if (sortOrder === "price-low") processedItems.sort((a, b) => a.price - b.price);
  else if (sortOrder === "price-high") processedItems.sort((a, b) => b.price - a.price);
  else if (sortOrder === "name") processedItems.sort((a, b) => a.name.localeCompare(b.name));

  const updateQuantity = (id: number, delta: number) => {
    setCart(prev => {
      const current = prev[id] || 0;
      const next = Math.max(0, current + delta);
      if (next === 0) { const copy = { ...prev }; delete copy[id]; return copy; }
      return { ...prev, [id]: next };
    });
  };

  const total = Object.entries(cart).reduce((sum, [id, qty]) => {
    const item = menuItems.find(i => i.id === Number(id));
    return sum + (item ? item.price * qty : 0);
  }, 0);

  const totalItems = Object.values(cart).reduce((sum, qty) => sum + qty, 0);

  const handleCheckoutClick = () => {
    setIsCartOpen(false);
    setTimeout(() => onOrder(), 300); // Wait for slide-out animation
  };

  return (
    <div className="w-full bg-cream min-h-screen relative">
      <section className="relative w-full h-[300px] md:h-[400px] overflow-hidden">
        <img src="https://images.unsplash.com/photo-1447933601403-0c6688de566e?q=80&w=1600&auto=format&fit=crop" alt="Coffee Banner" className="w-full h-full object-cover object-center" />
        <div className="absolute inset-0 bg-black/50 flex items-center px-8 md:px-20">
          <div className="text-white max-w-2xl"><h1 className="text-4xl md:text-6xl font-serif font-bold uppercase tracking-wider mb-2">You can order now</h1><p className="text-lg md:text-xl text-gray-200">Be motivated & enjoy</p></div>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-6 py-16 pb-32">
        <h2 className="text-3xl font-bold font-serif mb-8 text-dark">Menu</h2>
        
        <div className="flex flex-col md:flex-row gap-4 mb-12 bg-white/50 p-4 border border-gray-200 rounded-lg">
          <input type="text" placeholder="Search coffee..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="bg-transparent border-b border-gray-400 p-3 w-full md:w-1/3 outline-none focus:border-coffee transition text-dark placeholder-gray-500" />
          <select value={category} onChange={(e) => setCategory(e.target.value)} className="bg-transparent border-b border-gray-400 p-3 w-full md:w-1/3 outline-none focus:border-coffee transition text-gray-700 font-medium cursor-pointer">
            <option value="all">All Categories</option><option value="hot">Hot Coffee</option><option value="iced">Iced Coffee</option><option value="blended">Blended / Frappe</option>
          </select>
          <select value={sortOrder} onChange={(e) => setSortOrder(e.target.value)} className="bg-transparent border-b border-gray-400 p-3 w-full md:w-1/3 outline-none focus:border-coffee transition text-gray-700 font-medium cursor-pointer">
            <option value="none">Sort by: Default</option><option value="price-low">Price: Low to High</option><option value="price-high">Price: High to Low</option><option value="name">Name: A-Z</option>
          </select>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-8">
          {processedItems.length === 0 ? (
            <div className="col-span-full text-center text-gray-500 py-10 bg-white rounded-lg shadow-sm">No items found matching your filters.</div>
          ) : (
            processedItems.map((item) => {
              const qty = cart[item.id] || 0;
              const isOutOfStock = item.stock <= 0;

              return (
                <div key={item.id} className={`bg-white p-4 shadow-sm hover:shadow-xl transition duration-300 flex flex-col rounded-lg overflow-hidden group ${isOutOfStock ? 'opacity-60 grayscale' : ''}`}>
                  <div className="aspect-square w-full mb-4 overflow-hidden bg-gray-100 rounded-md relative">
                    <img src={item.img} alt={item.name} className="w-full h-full object-cover hover:scale-105 transition duration-500" />
                    {isOutOfStock && <div className="absolute inset-0 bg-black/50 flex items-center justify-center"><span className="bg-red-500 text-white px-4 py-2 rounded-full font-bold uppercase tracking-widest rotate-12">Out of Stock</span></div>}
                  </div>
                  <h3 className="font-bold text-lg mb-1">{item.name}</h3>
                  <div className="text-coffee font-bold text-sm mb-4">₱{item.price.toFixed(2)}</div>
                  <div className="flex items-center gap-3 mt-auto pt-4 border-t border-gray-100">
                    <span className="text-sm font-medium text-gray-600">Qty:</span>
                    <div className="flex items-center border border-gray-300 rounded-md overflow-hidden">
                      <button disabled={isOutOfStock} onClick={() => updateQuantity(item.id, -1)} className="px-3 py-1 bg-gray-50 text-gray-500 hover:text-dark hover:bg-gray-200 transition disabled:opacity-50">-</button>
                      <input type="text" value={qty} readOnly className="w-10 text-center text-sm font-medium outline-none bg-transparent" />
                      <button disabled={isOutOfStock} onClick={() => updateQuantity(item.id, 1)} className="px-3 py-1 bg-gray-50 text-gray-500 hover:text-dark hover:bg-gray-200 transition disabled:opacity-50">+</button>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </section>

      {/* --- FLOATING CART BUTTON (Mobile Friendly) --- */}
      {totalItems > 0 && (
        <button 
          onClick={() => setIsCartOpen(true)}
          className="fixed bottom-6 right-6 z-40 bg-dark text-white px-6 py-4 rounded-full shadow-2xl flex items-center gap-3 hover:bg-coffee transition animate-in slide-in-from-bottom-10"
        >
          <div className="relative">
            <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"/></svg>
            <span className="absolute -top-2 -right-2 bg-red-500 text-white text-xs font-bold w-5 h-5 flex items-center justify-center rounded-full">{totalItems}</span>
          </div>
          <span className="font-bold">₱{total.toFixed(2)}</span>
        </button>
      )}

      {/* --- SLIDE-OUT CART DRAWER --- */}
      {isCartOpen && (
        <>
          <div className="fixed inset-0 bg-black/50 z-50" onClick={() => setIsCartOpen(false)}></div>
          <div className="fixed top-0 right-0 h-full w-full max-w-sm bg-white z-50 shadow-2xl flex flex-col animate-in slide-in-from-right duration-300">
            <div className="p-6 border-b flex justify-between items-center">
              <h3 className="text-xl font-bold font-serif">Your Order</h3>
              <button onClick={() => setIsCartOpen(false)} className="text-gray-500 hover:text-dark p-2">
                <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
              </button>
            </div>
            
            <div className="flex-1 overflow-y-auto p-6 space-y-4">
              {Object.entries(cart).map(([id, qty]) => {
                const item = menuItems.find(i => i.id === Number(id));
                if (!item) return null;
                return (
                  <div key={id} className="flex gap-4 items-center border-b pb-4">
                    <img src={item.img} alt={item.name} className="w-16 h-16 object-cover rounded-md" />
                    <div className="flex-1">
                      <h4 className="font-bold">{item.name}</h4>
                      <p className="text-coffee font-medium">₱{item.price.toFixed(2)}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button onClick={() => updateQuantity(item.id, -1)} className="w-6 h-6 flex items-center justify-center bg-gray-100 rounded text-gray-600 hover:bg-gray-200">-</button>
                      <span className="font-bold">{qty}</span>
                      <button onClick={() => updateQuantity(item.id, 1)} className="w-6 h-6 flex items-center justify-center bg-gray-100 rounded text-gray-600 hover:bg-gray-200">+</button>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="p-6 border-t bg-gray-50">
              <div className="flex justify-between items-center mb-4">
                <span className="font-medium text-gray-600">Total</span>
                <span className="text-2xl font-bold text-coffee">₱{total.toFixed(2)}</span>
              </div>
              <button 
                onClick={handleCheckoutClick}
                disabled={total === 0 || storeStatus === 'Closed'}
                className={`w-full py-3 rounded-lg font-bold uppercase tracking-wider transition shadow-md
                  ${(total > 0 && storeStatus !== 'Closed') ? 'bg-dark text-white hover:bg-coffee' : 'bg-gray-300 text-gray-500 cursor-not-allowed'}`}
              >
                {storeStatus === 'Closed' ? 'Store Closed' : 'Checkout'}
              </button>
            </div>
          </div>
        </>
      )}

    </div>
  );
}