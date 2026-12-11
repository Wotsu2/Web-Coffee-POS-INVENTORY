import React, { useState, useEffect, useRef } from 'react';

interface AdminDashboardProps {
  onLogout: () => void;
  token: string;
  inventory: any[];
  setInventory: React.Dispatch<React.SetStateAction<any[]>>;
}

export default function AdminDashboard({ onLogout, token, inventory, setInventory }: AdminDashboardProps) {
  const [activeTab, setActiveTab] = useState<'orders' | 'sales' | 'customers' | 'subscribers' | 'inventory' | 'menu' | 'settings'>('orders');
  
  const [salesData, setSalesData] = useState<any>({ sales: [], totalRevenue: 0, orderCount: 0 });
  const [period, setPeriod] = useState('day');
  const [liveOrders, setLiveOrders] = useState<any[]>([]);
  const [allOrdersForCustomers, setAllOrdersForCustomers] = useState<any[]>([]);
  const [subscribers, setSubscribers] = useState<any[]>([]);
  const [topItems, setTopItems] = useState<any[]>([]);
  
  const [suppliers, setSuppliers] = useState([{ id: 1, name: 'Arabica Farms Inc.', contact: 'John Doe', phone: '0917-111-2222' }, { id: 2, name: 'Manila Dairy Supply', contact: 'Jane Smith', phone: '0918-333-4444' }]);
  const [newSupplier, setNewSupplier] = useState({ name: '', contact: '', phone: '' });
  const [newItem, setNewItem] = useState({ item: '', qty: '', unit: 'g', supplierId: 1, cost: '' });

  const [menu, setMenu] = useState<any[]>([]);
  const [storeStatus, setStoreStatus] = useState<string>('Open');
  const [newMenu, setNewMenu] = useState({ name: '', price: '', category: 'hot', stock: '50', img: '' });

  // --- AUDIO STATES ---
  const [audioUnlocked, setAudioUnlocked] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    audioRef.current = new Audio('https://actions.google.com/sounds/v1/alarms/beep_short.ogg');
  }, []);

  const unlockAudio = () => {
    if (audioRef.current) {
      audioRef.current.volume = 1;
      audioRef.current.play().then(() => {
        audioRef.current!.pause();
        audioRef.current!.currentTime = 0;
        setAudioUnlocked(true);
      }).catch(e => {
        alert("Browser blocked audio. Please check your site settings.");
      });
    }
  };

  // --- SSE CONNECTION (REAL-TIME UPDATES) ---
  useEffect(() => {
    if (activeTab === 'orders') {
      const eventSource = new EventSource('http://localhost:5000/api/admin/stream');
      
      eventSource.onmessage = (event) => {
        if (event.data === 'new_order') {
          // 1. Play Audio
          if (audioRef.current && audioUnlocked) {
            audioRef.current.currentTime = 0;
            audioRef.current.play().catch(e => console.log("Audio play failed", e));
          }
          
          // 2. Instantly fetch new orders
          fetch('http://localhost:5000/api/admin/orders', { headers: { Authorization: `Bearer ${token}` } })
            .then(res => res.json())
            .then(data => setLiveOrders(data));
        }
      };

      return () => eventSource.close();
    }
  }, [activeTab, token, audioUnlocked]);

  useEffect(() => {
    fetch('http://localhost:5000/api/admin/menu', { headers: { Authorization: `Bearer ${token}` } }).then(res => res.json()).then(data => setMenu(data));

    if (activeTab === 'sales') {
      fetch(`http://localhost:5000/api/admin/sales?period=${period}`, { headers: { Authorization: `Bearer ${token}` } }).then(res => res.json()).then(data => setSalesData(data));
      fetch('http://localhost:5000/api/admin/top-items', { headers: { Authorization: `Bearer ${token}` } }).then(res => res.json()).then(data => setTopItems(data));
    }
    if (activeTab === 'orders') {
      const fetchOrders = () => {
        fetch('http://localhost:5000/api/admin/orders', { headers: { Authorization: `Bearer ${token}` } })
          .then(res => res.json())
          .then(data => setLiveOrders(data));
      };
      fetchOrders(); 
    }
    if (activeTab === 'customers') {
      fetch('http://localhost:5000/api/admin/sales?period=year', { headers: { Authorization: `Bearer ${token}` } }).then(res => res.json()).then(data => setAllOrdersForCustomers(data.sales));
    }
    if (activeTab === 'subscribers') {
      fetch('http://localhost:5000/api/admin/subscribers', { headers: { Authorization: `Bearer ${token}` } }).then(res => res.json()).then(data => setSubscribers(data));
    }
    if (activeTab === 'settings') {
      fetch('http://localhost:5000/api/admin/settings', { headers: { Authorization: `Bearer ${token}` } }).then(res => res.json()).then(data => setStoreStatus(data.store_status));
    }
  }, [period, activeTab, token]);

  const handleUpdateOrderStatus = async (id: number, newStatus: string) => {
    setLiveOrders(liveOrders.map(o => o.id === id ? { ...o, order_status: newStatus } : o));
    await fetch(`http://localhost:5000/api/admin/orders/${id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: JSON.stringify({ status: newStatus }) });
    
    if (newStatus === 'Completed') {
      fetch('http://localhost:5000/api/admin/menu', { headers: { Authorization: `Bearer ${token}` } }).then(res => res.json()).then(data => setMenu(data));
    }
  };

  const handlePrintReceipt = (order: any) => {
    const parsedItems = JSON.parse(order.items);
    const iframe = document.createElement('iframe');
    iframe.style.position = 'fixed'; iframe.style.right = '0'; iframe.style.bottom = '0'; iframe.style.width = '0'; iframe.style.height = '0'; iframe.style.border = '0';
    document.body.appendChild(iframe);

    const doc = iframe.contentWindow?.document;
    if (!doc) return;
    doc.open();
    doc.write(`
      <html><head><title>Print Order #${order.id}</title>
      <style>body { font-family: monospace; padding: 10px; max-width: 300px; margin: 0 auto; font-size: 14px; } .header { text-align: center; margin-bottom: 10px; } .line { border-bottom: 1px dashed #000; margin: 5px 0; } .item { display: flex; justify-content: space-between; margin: 2px 0; } .total { display: flex; justify-content: space-between; font-weight: bold; font-size: 16px; margin-top: 5px; }</style>
      </head><body>
      <div class="header"><h2 style="margin:0;">IMMORTAL BLEND</h2><p style="margin:0; font-size:12px;">123 Coffee St.</p></div>
      <div class="line"></div>
      <div class="item"><span>Order #:</span><span>${order.id}</span></div>
      <div class="item"><span>Name:</span><span>${order.customer_name}</span></div>
      <div class="item"><span>Date:</span><span>${new Date(order.created_at).toLocaleTimeString()}</span></div>
      <div class="line"></div>
      ${parsedItems.map((item: any) => { const dbItem = menu.find(m => m.id === item.id); return `<div class="item"><span>${item.qty}x ${dbItem ? dbItem.name : 'Item'}</span></div>`; }).join('')}
      <div class="line"></div>
      <div class="total"><span>TOTAL:</span><span>₱${order.total_amount}</span></div>
      <div class="line"></div>
      <p style="text-align:center; font-size:12px; margin-top:10px;">Thank you!</p>
      </body></html>
    `);
    doc.close();
    iframe.contentWindow?.focus();
    setTimeout(() => { iframe.contentWindow?.print(); setTimeout(() => document.body.removeChild(iframe), 2000); }, 500);
  };

  const handleTestPrinter = () => {
    const iframe = document.createElement('iframe');
    iframe.style.position = 'fixed'; iframe.style.right = '0'; iframe.style.bottom = '0'; iframe.style.width = '0'; iframe.style.height = '0'; iframe.style.border = '0';
    document.body.appendChild(iframe);
    const doc = iframe.contentWindow?.document;
    if (!doc) return;
    doc.open();
    doc.write(`<html><head><style>body { font-family: monospace; text-align: center; padding: 20px; } h2 { margin-bottom: 5px; }</style></head><body><h2>IMMORTAL BLEND</h2><p>Printer Test Successful!</p><p>Date: ${new Date().toLocaleString()}</p><div style="border-bottom: 1px dashed #000; margin: 20px 0;"></div><p>If you can read this, your printer is connected and ready.</p></body></html>`);
    doc.close();
    iframe.contentWindow?.focus();
    setTimeout(() => { iframe.contentWindow?.print(); setTimeout(() => document.body.removeChild(iframe), 2000); }, 500);
  };

  const handleBackup = () => {
    fetch('http://localhost:5000/api/admin/backup', { headers: { Authorization: `Bearer ${token}` } }).then(res => res.blob()).then(blob => { const url = window.URL.createObjectURL(blob); const a = document.createElement('a'); a.href = url; a.download = 'backup.sqlite'; a.click(); });
  };

  const handleAddSupplier = (e: React.FormEvent) => {
    e.preventDefault();
    const newId = suppliers.length > 0 ? Math.max(...suppliers.map(s => s.id)) + 1 : 1;
    setSuppliers([...suppliers, { id: newId, ...newSupplier }]);
    setNewSupplier({ name: '', contact: '', phone: '' });
  };

  const handleRemoveSupplier = (id: number) => setSuppliers(suppliers.filter(s => s.id !== id));

  const handleAddItem = (e: React.FormEvent) => {
    e.preventDefault();
    const newId = inventory.length > 0 ? Math.max(...inventory.map(i => i.id)) + 1 : 1;
    setInventory([...inventory, { id: newId, item: newItem.item, qty: Number(newItem.qty), unit: newItem.unit, supplierId: Number(newItem.supplierId), cost: Number(newItem.cost) }]);
    setNewItem({ item: '', qty: '', unit: 'g', supplierId: suppliers[0]?.id || 1, cost: '' });
  };

  const toggleStoreStatus = async () => {
    const newStatus = storeStatus === 'Open' ? 'Closed' : 'Open';
    setStoreStatus(newStatus);
    await fetch('http://localhost:5000/api/admin/settings', { method: 'PATCH', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: JSON.stringify({ status: newStatus }) });
  };

  const handleUpdateStock = async (id: number, newStock: number) => {
    setMenu(menu.map(m => m.id === id ? { ...m, stock: newStock } : m));
    await fetch(`http://localhost:5000/api/admin/menu/${id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: JSON.stringify({ stock: newStock }) });
  };

  const handleAddMenu = async (e: React.FormEvent) => {
    e.preventDefault();
    await fetch('http://localhost:5000/api/admin/menu', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: JSON.stringify({ ...newMenu, price: Number(newMenu.price), stock: Number(newMenu.stock) }) });
    fetch('http://localhost:5000/api/admin/menu', { headers: { Authorization: `Bearer ${token}` } }).then(res => res.json()).then(data => setMenu(data));
    setNewMenu({ name: '', price: '', category: 'hot', stock: '50', img: '' });
  };

  const handleDeleteMenu = async (id: number) => {
    if (!window.confirm("Are you sure you want to delete this item?")) return;
    await fetch(`http://localhost:5000/api/admin/menu/${id}`, { method: 'DELETE', headers: { Authorization: `Bearer ${token}` } });
    setMenu(menu.filter(m => m.id !== id));
  };

  const customerDirectory = allOrdersForCustomers.reduce((acc, order) => {
    if (!acc[order.email]) acc[order.email] = { name: order.customer_name, email: order.email, totalSpent: 0, orderCount: 0 };
    acc[order.email].totalSpent += order.total_amount;
    acc[order.email].orderCount += 1;
    return acc;
  }, {} as Record<string, any>);
  const customers = Object.values(customerDirectory).sort((a: any, b: any) => b.totalSpent - a.totalSpent);
  const maxItemQty = topItems.length > 0 ? Math.max(...topItems.map(i => i.qty)) : 1;

  return (
    <div className="min-h-screen bg-gray-100 flex flex-col">
      <header className="bg-dark text-white p-4 flex justify-between items-center shadow-md">
        <h1 className="text-xl font-bold font-serif">Admin Dashboard</h1>
        <div className="flex gap-4">
          {!audioUnlocked ? (
            <button onClick={unlockAudio} className="bg-yellow-500 text-dark px-4 py-2 rounded font-bold hover:bg-yellow-600 transition text-sm animate-pulse">
              ⚠️ Click to Enable Sound
            </button>
          ) : (
            <span className="bg-green-900 text-green-300 px-4 py-2 rounded font-bold text-sm flex items-center gap-2">
              Sound ON 🔔
            </span>
          )}
          <button onClick={handleBackup} className="bg-white text-dark px-4 py-2 rounded font-bold hover:bg-gray-200 transition text-sm">Download DB Backup</button>
          <button onClick={onLogout} className="bg-red-600 text-white px-4 py-2 rounded font-bold hover:bg-red-700 transition text-sm">Logout</button>
        </div>
      </header>

      <div className="flex border-b bg-white px-8 pt-4 overflow-x-auto">
        {['orders', 'sales', 'customers', 'subscribers', 'inventory', 'menu', 'settings'].map((tab) => (
          <button key={tab} onClick={() => setActiveTab(tab as any)} className={`px-6 py-3 font-bold capitalize border-b-2 transition whitespace-nowrap ${activeTab === tab ? 'border-dark text-dark' : 'border-transparent text-gray-500 hover:text-gray-800'}`}>
            {tab === 'orders' ? '🔴 Live Orders' : tab}
          </button>
        ))}
      </div>

      <main className="flex-1 p-8 max-w-7xl mx-auto w-full">
        
        {activeTab === 'orders' && (
          <div className="animate-in fade-in">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-2xl font-bold text-dark">Incoming Orders</h2>
              <span className="text-sm text-gray-500 flex items-center gap-2"><span className="relative flex h-3 w-3"><span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span><span className="relative inline-flex rounded-full h-3 w-3 bg-red-500"></span></span>Auto-updating...</span>
            </div>

            {liveOrders.length === 0 ? (
              <div className="bg-white p-12 text-center rounded-xl border border-gray-200 shadow-sm"><h3 className="text-xl font-bold text-gray-400 mb-2">No active orders right now</h3><p className="text-gray-500">When a customer places an order, it will pop up here automatically.</p></div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {liveOrders.map(order => {
                  const parsedItems = JSON.parse(order.items);
                  return (
                    <div key={order.id} className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden flex flex-col">
                      <div className={`p-4 border-b flex justify-between items-center ${order.order_status === 'Pending' ? 'bg-yellow-50 border-yellow-200' : order.order_status === 'Preparing' ? 'bg-blue-50 border-blue-200' : 'bg-green-50 border-green-200'}`}>
                        <div><h3 className="font-bold text-lg text-dark">Order #{order.id}</h3><p className="text-xs text-gray-500">{new Date(order.created_at).toLocaleTimeString()}</p></div>
                        <span className={`px-3 py-1 rounded-full text-xs font-bold uppercase ${order.order_status === 'Pending' ? 'bg-yellow-200 text-yellow-800' : order.order_status === 'Preparing' ? 'bg-blue-200 text-blue-800' : 'bg-green-200 text-green-800'}`}>{order.order_status}</span>
                      </div>
                      <div className="p-4 flex-1">
                        <p className="font-medium text-gray-800 mb-3">{order.customer_name}</p>
                        <ul className="space-y-1 mb-4 border-t border-b border-gray-100 py-2">
                          {parsedItems.map((item: any, idx: number) => {
                            const itemDetails = menu.find(m => m.id === item.id);
                            return (<li key={idx} className="text-sm flex justify-between text-gray-800 font-medium"><span>{item.qty}x {itemDetails ? itemDetails.name : `Item #${item.id}`}</span></li>);
                          })}
                        </ul>
                        <p className="font-bold text-coffee text-lg">₱{order.total_amount}</p>
                      </div>
                      <div className="p-4 bg-gray-50 border-t flex flex-wrap gap-2">
                        {order.order_status === 'Pending' && (
                          <>
                            <button onClick={() => handleUpdateOrderStatus(order.id, 'Preparing')} className="flex-1 bg-blue-600 text-white py-2 rounded-lg font-bold text-sm hover:bg-blue-700 transition">Start Preparing</button>
                            <button onClick={() => handleUpdateOrderStatus(order.id, 'Refunded')} className="bg-red-100 text-red-600 px-4 py-2 rounded-lg font-bold text-sm hover:bg-red-200 transition" title="Cancel & Refund">Cancel</button>
                          </>
                        )}
                        {order.order_status === 'Preparing' && <button onClick={() => handleUpdateOrderStatus(order.id, 'Ready')} className="flex-1 bg-green-600 text-white py-2 rounded-lg font-bold text-sm hover:bg-green-700 transition">Mark as Ready</button>}
                        {order.order_status === 'Ready' && <button onClick={() => handleUpdateOrderStatus(order.id, 'Completed')} className="flex-1 bg-dark text-white py-2 rounded-lg font-bold text-sm hover:bg-gray-800 transition">Hand to Customer (Complete)</button>}
                        <button onClick={() => handlePrintReceipt(order)} className="bg-white text-dark border border-gray-300 px-4 py-2 rounded-lg font-bold text-sm hover:bg-gray-100 transition" title="Print Ticket">Print</button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {activeTab === 'sales' && (
          <div className="animate-in fade-in">
            <div className="flex gap-4 mb-6">{['day', 'week', 'month', 'year'].map((p) => (<button key={p} onClick={() => setPeriod(p)} className={`px-4 py-2 rounded-full font-bold capitalize transition ${period === p ? 'bg-dark text-white' : 'bg-white text-dark shadow-sm hover:bg-gray-50'}`}>{p}</button>))}</div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
              <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100"><h3 className="text-gray-500 font-bold uppercase text-sm mb-2">Total Revenue ({period})</h3><p className="text-4xl font-bold text-coffee">₱{salesData.totalRevenue.toFixed(2)}</p></div>
              <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100"><h3 className="text-gray-500 font-bold uppercase text-sm mb-2">Orders ({period})</h3><p className="text-4xl font-bold text-dark">{salesData.orderCount}</p></div>
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
              <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
                <h3 className="font-bold text-lg mb-6 text-dark">Top Selling Items (All Time)</h3>
                {topItems.length === 0 ? <p className="text-gray-500 text-sm text-center">No sales data yet.</p> : <div className="space-y-4">{topItems.map((item, index) => { const itemInfo = menu.find(m => m.id === item.id); const percentage = (item.qty / maxItemQty) * 100; return (<div key={index}><div className="flex justify-between text-sm font-medium mb-1"><span>{index + 1}. {itemInfo?.name || `Item #${item.id}`}</span><span className="text-gray-500">{item.qty} sold</span></div><div className="w-full bg-gray-100 rounded-full h-4 overflow-hidden"><div className={`h-4 rounded-full bg-coffee`} style={{ width: `${Math.max(5, percentage)}%` }}></div></div></div>); })}</div>}
              </div>
              <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden flex flex-col">
                <div className="p-6 border-b bg-gray-50"><h3 className="font-bold text-lg text-dark">Recent Transactions</h3></div>
                <div className="flex-1 overflow-y-auto max-h-[350px]">
                  <table className="w-full text-left"><thead className="bg-white sticky top-0 border-b"><tr><th className="p-4 font-bold text-gray-600 text-sm">Order</th><th className="p-4 font-bold text-gray-600 text-sm">Total</th><th className="p-4 font-bold text-gray-600 text-sm">Date</th></tr></thead>
                    <tbody>{salesData.sales.map((order: any) => (<tr key={order.id} className="border-b last:border-0 hover:bg-gray-50"><td className="p-4 font-mono text-sm">#{order.id}</td><td className="p-4 font-bold text-coffee">₱{order.total_amount}</td><td className="p-4 text-xs text-gray-500">{new Date(order.created_at).toLocaleDateString()}</td></tr>))}</tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'customers' && (
          <div className="animate-in fade-in">
            <h2 className="text-2xl font-bold mb-6 text-dark">Customer Directory</h2>
            <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
              <table className="w-full text-left"><thead className="bg-gray-50 border-b"><tr><th className="p-4 font-bold text-gray-600">Customer Name</th><th className="p-4 font-bold text-gray-600">Email Address</th><th className="p-4 font-bold text-gray-600">Total Orders</th><th className="p-4 font-bold text-gray-600">Total Spent</th></tr></thead>
                <tbody>{customers.map((customer: any, idx: number) => (<tr key={idx} className="border-b last:border-0 hover:bg-gray-50"><td className="p-4 font-medium flex items-center gap-3"><div className="w-8 h-8 rounded-full bg-coffee/10 text-coffee flex items-center justify-center font-bold">{customer.name.charAt(0).toUpperCase()}</div>{customer.name}</td><td className="p-4 text-gray-600">{customer.email}</td><td className="p-4">{customer.orderCount}</td><td className="p-4 font-bold text-coffee">₱{customer.totalSpent.toFixed(2)}</td></tr>))}</tbody>
              </table>
            </div>
          </div>
        )}

        {activeTab === 'subscribers' && (
          <div className="animate-in fade-in">
            <h2 className="text-2xl font-bold mb-6 text-dark">Subscribers & Discounts</h2>
            <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
              <table className="w-full text-left"><thead className="bg-gray-50 border-b"><tr><th className="p-4 font-bold text-gray-600">Email Address</th><th className="p-4 font-bold text-gray-600">Discount Code</th><th className="p-4 font-bold text-gray-600">Date Subscribed</th></tr></thead>
                <tbody>{subscribers.map((sub) => (<tr key={sub.id} className="border-b last:border-0 hover:bg-gray-50"><td className="p-4 font-medium text-gray-800">{sub.email}</td><td className="p-4"><span className="bg-cream border border-coffee/30 text-coffee px-3 py-1 rounded-md font-mono font-bold tracking-widest text-sm">{sub.discount_code}</span></td><td className="p-4 text-sm text-gray-500">{new Date(sub.created_at).toLocaleString()}</td></tr>))}</tbody>
              </table>
            </div>
          </div>
        )}

        {activeTab === 'inventory' && (
          <div className="animate-in fade-in">
            <h2 className="text-2xl font-bold mb-6 text-dark">Storage & Inventory</h2>
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              <div className="lg:col-span-1 space-y-6">
                <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
                  <h3 className="font-bold mb-4">Add New Supplier</h3>
                  <form onSubmit={handleAddSupplier} className="flex flex-col gap-3">
                    <input required placeholder="Supplier Name" value={newSupplier.name} onChange={e => setNewSupplier({...newSupplier, name: e.target.value})} className="border p-2 rounded outline-none focus:border-coffee bg-gray-50 text-sm" />
                    <input required placeholder="Contact Person" value={newSupplier.contact} onChange={e => setNewSupplier({...newSupplier, contact: e.target.value})} className="border p-2 rounded outline-none focus:border-coffee bg-gray-50 text-sm" />
                    <input required placeholder="Phone Number" value={newSupplier.phone} onChange={e => setNewSupplier({...newSupplier, phone: e.target.value})} className="border p-2 rounded outline-none focus:border-coffee bg-gray-50 text-sm" />
                    <button type="submit" className="bg-dark text-white py-2 rounded font-bold hover:bg-coffee mt-2">Save Supplier</button>
                  </form>
                </div>
                <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
                  <h3 className="font-bold mb-4">Add Raw Material</h3>
                  <form onSubmit={handleAddItem} className="flex flex-col gap-3">
                    <input required placeholder="Item Name (e.g. Coffee Beans)" value={newItem.item} onChange={e => setNewItem({...newItem, item: e.target.value})} className="border p-2 rounded outline-none focus:border-coffee bg-gray-50 text-sm" />
                    <div className="flex gap-2">
                      <input required type="number" placeholder="Qty" value={newItem.qty} onChange={e => setNewItem({...newItem, qty: e.target.value})} className="w-1/2 border p-2 rounded outline-none focus:border-coffee bg-gray-50 text-sm" />
                      <select value={newItem.unit} onChange={e => setNewItem({...newItem, unit: e.target.value})} className="w-1/2 border p-2 rounded outline-none focus:border-coffee bg-gray-50 text-sm"><option value="g">grams (g)</option><option value="ml">milliliters (ml)</option><option value="pcs">pieces (pcs)</option></select>
                    </div>
                    <input required type="number" placeholder="Cost Price (₱)" value={newItem.cost} onChange={e => setNewItem({...newItem, cost: e.target.value})} className="border p-2 rounded outline-none focus:border-coffee bg-gray-50 text-sm" />
                    <select value={newItem.supplierId} onChange={e => setNewItem({...newItem, supplierId: Number(e.target.value)})} className="border p-2 rounded outline-none focus:border-coffee bg-gray-50 text-sm">{suppliers.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}</select>
                    <button type="submit" className="bg-dark text-white py-2 rounded font-bold hover:bg-coffee mt-2">Add Material</button>
                  </form>
                </div>
              </div>
              <div className="lg:col-span-2 space-y-6">
                <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
                  <div className="p-4 border-b bg-gray-50"><h3 className="font-bold">Current Storage (Deducts on Order)</h3></div>
                  <table className="w-full text-left text-sm"><thead className="bg-gray-50 border-b"><tr><th className="p-3 font-bold text-gray-600">Material</th><th className="p-3 font-bold text-gray-600">Available Qty</th><th className="p-3 font-bold text-gray-600">Supplier</th></tr></thead>
                    <tbody>{inventory.map(item => { const supplier = suppliers.find(s => s.id === item.supplierId); return (<tr key={item.id} className="border-b last:border-0 hover:bg-gray-50"><td className="p-3 font-medium">{item.item}</td><td className={`p-3 font-bold ${item.qty < 1000 ? 'text-red-600' : 'text-green-600'}`}>{item.qty} {item.unit}</td><td className="p-3 text-gray-500">{supplier ? supplier.name : 'Unknown'}</td></tr>); })}</tbody>
                  </table>
                </div>
                <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
                  <div className="p-4 border-b bg-gray-50"><h3 className="font-bold">Registered Suppliers</h3></div>
                  <table className="w-full text-left text-sm"><thead className="bg-gray-50 border-b"><tr><th className="p-3 font-bold text-gray-600">Supplier Name</th><th className="p-3 font-bold text-gray-600">Contact</th><th className="p-3 font-bold text-gray-600 text-right">Action</th></tr></thead>
                    <tbody>{suppliers.map(s => (<tr key={s.id} className="border-b last:border-0 hover:bg-gray-50"><td className="p-3 font-medium">{s.name}</td><td className="p-3 text-gray-500">{s.contact}</td><td className="p-3 text-right"><button onClick={() => handleRemoveSupplier(s.id)} className="text-red-500 hover:text-red-700 p-1"><svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg></button></td></tr>))}</tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'menu' && (
          <div className="animate-in fade-in">
            <h2 className="text-2xl font-bold mb-6">Menu & Stock Manager</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              <div className="md:col-span-1 bg-white p-6 rounded shadow-sm h-fit">
                <h3 className="font-bold mb-4">Add New Item</h3>
                <form onSubmit={handleAddMenu} className="flex flex-col gap-3">
                  <input required placeholder="Item Name (e.g. Croissant)" value={newMenu.name} onChange={e=>setNewMenu({...newMenu, name:e.target.value})} className="border p-2 rounded text-sm" />
                  <input required type="number" placeholder="Price (₱)" value={newMenu.price} onChange={e=>setNewMenu({...newMenu, price:e.target.value})} className="border p-2 rounded text-sm" />
                  <input required type="number" placeholder="Initial Stock (e.g. 50)" value={newMenu.stock} onChange={e=>setNewMenu({...newMenu, stock:e.target.value})} className="border p-2 rounded text-sm" />
                  <input required type="url" placeholder="Image URL (https://...)" value={newMenu.img} onChange={e=>setNewMenu({...newMenu, img:e.target.value})} className="border p-2 rounded text-sm" />
                  <button type="submit" className="bg-dark text-white py-2 rounded font-bold hover:bg-coffee mt-2">Add to Menu</button>
                </form>
              </div>
              <div className="md:col-span-2 bg-white rounded shadow-sm overflow-hidden">
                 <table className="w-full text-left">
                   <thead className="bg-gray-50 border-b"><tr><th className="p-4 text-sm">Image</th><th className="p-4 text-sm">Item Name</th><th className="p-4 text-sm">Price</th><th className="p-4 text-sm">Stock Left</th><th className="p-4 text-sm text-right">Delete</th></tr></thead>
                   <tbody>
                     {menu.map(item => (
                       <tr key={item.id} className="border-b">
                         <td className="p-4"><img src={item.img} alt={item.name} className="w-12 h-12 rounded object-cover" /></td>
                         <td className="p-4 font-medium">{item.name}</td>
                         <td className="p-4">₱{item.price}</td>
                         <td className="p-4"><input type="number" value={item.stock} onChange={(e) => handleUpdateStock(item.id, Number(e.target.value))} className={`w-20 border p-1 rounded font-bold ${item.stock <= 5 ? 'text-red-600 border-red-300' : 'text-green-600 border-green-300'}`} /></td>
                         <td className="p-4 text-right"><button onClick={() => handleDeleteMenu(item.id)} className="text-red-500 hover:text-red-700 p-1"><svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg></button></td>
                       </tr>
                     ))}
                   </tbody>
                 </table>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'settings' && (
          <div className="animate-in fade-in max-w-lg">
            <h2 className="text-2xl font-bold mb-6">Store Settings</h2>
            <div className="bg-white p-8 rounded-xl shadow-sm border border-gray-100 text-center mb-6">
              <h3 className="text-xl font-bold mb-2">Store Status</h3>
              <p className="text-gray-500 mb-6">If closed, customers will not be able to place orders.</p>
              <button onClick={toggleStoreStatus} className={`px-12 py-4 rounded-full font-bold text-xl text-white transition shadow-lg ${storeStatus === 'Open' ? 'bg-green-500 hover:bg-green-600' : 'bg-red-500 hover:bg-red-600'}`}>{storeStatus === 'Open' ? '🟢 Store is OPEN' : '🔴 Store is CLOSED'}</button>
            </div>

            <div className="bg-white p-8 rounded-xl shadow-sm border border-gray-100 text-center">
              <h3 className="text-xl font-bold mb-2">Thermal Printer</h3>
              <p className="text-gray-500 mb-6">Click the button below to send a test receipt to your printer. If nothing prints, check your printer connection in Windows/Mac settings.</p>
              <button onClick={handleTestPrinter} className="bg-dark text-white px-8 py-3 rounded-full font-bold hover:bg-coffee transition shadow-md">
                Test Print Receipt
              </button>
            </div>
          </div>
        )}

      </main>
    </div>
  );
}