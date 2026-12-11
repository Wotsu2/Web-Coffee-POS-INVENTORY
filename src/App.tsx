import React, { useState, useEffect, useRef } from 'react';
import Menu from './Menu';
import Checkout from './Checkout';
import AdminDashboard from './AdminDashboard';

const ScrollRevealImage = ({ src, alt, className }: { src: string, alt: string, className?: string }) => {
  const [isVisible, setIsVisible] = useState(false);
  const domRef = useRef<HTMLImageElement>(null);
  useEffect(() => {
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => { if (entry.isIntersecting) setIsVisible(true); });
    }, { threshold: 0.1 });
    if (domRef.current) observer.observe(domRef.current);
    return () => { if (domRef.current) observer.unobserve(domRef.current); };
  }, []);
  return <img ref={domRef} src={src} alt={alt} className={`${className} reveal-on-scroll ${isVisible ? 'is-visible' : ''}`} />;
};

const OurStory = ({ onOrder }: { onOrder: () => void }) => (
  <div className="w-full bg-cream pb-20 animate-in fade-in duration-500">
    <div className="max-w-7xl mx-auto px-8 py-20 flex flex-col items-center text-center mt-12">
      <h1 className="text-5xl md:text-7xl font-serif font-bold mb-6 text-dark">Our Story</h1>
      <p className="text-xl text-gray-600 max-w-2xl leading-relaxed">It started with a simple obsession: finding the perfect bean. We traveled across three continents, tasting hundreds of roasts, until we found the Immortal Blend.</p>
    </div>
    <div className="max-w-5xl mx-auto px-8 grid md:grid-cols-2 gap-12 items-center mb-24">
      <div className="aspect-square rounded-2xl overflow-hidden shadow-2xl">
        <img src="https://images.unsplash.com/photo-1497935586351-b67a49e012bf?q=80&w=1000&auto=format&fit=crop" alt="Coffee beans" className="w-full h-full object-cover" />
      </div>
      <div>
        <h2 className="text-3xl font-serif font-bold mb-4">The Pursuit of Flavor</h2>
        <p className="text-gray-600 leading-relaxed mb-4">We believe coffee is more than just a morning routine—it's a ritual. Our beans are ethically sourced from high-altitude farms, where the soil and climate create a complex, robust flavor profile.</p>
        <p className="text-gray-600 leading-relaxed mb-8">Every batch is roasted in small quantities to ensure absolute perfection. No compromises, no shortcuts. Just pure, unadulterated coffee.</p>
        <button onClick={onOrder} className="bg-dark text-white px-8 py-3 rounded-full font-medium hover:bg-coffee transition">Taste the Difference</button>
      </div>
    </div>
  </div>
);

const Contact = () => {
  const [formData, setFormData] = useState({ name: '', email: '', message: '' });
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [errorMessage, setErrorMessage] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus('loading');
    try {
      const response = await fetch('http://localhost:5000/api/contact', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(formData) });
      const data = await response.json();
      if (data.success) { setStatus('success'); setFormData({ name: '', email: '', message: '' }); setTimeout(() => setStatus('idle'), 5000); } 
      else { setStatus('error'); setErrorMessage(data.error || "Failed to send message."); }
    } catch (err) { setStatus('error'); setErrorMessage("Error connecting to server."); }
  };

  return (
    <div className="w-full bg-cream py-20 px-8 flex justify-center animate-in fade-in duration-500 mt-12">
      <div className="max-w-4xl w-full grid md:grid-cols-2 gap-12 bg-white p-8 md:p-12 rounded-2xl shadow-xl border border-gray-100">
        <div className="flex flex-col justify-center">
          <h1 className="text-4xl font-serif font-bold mb-4 text-dark">Get in Touch</h1>
          <p className="text-gray-600 mb-8">Have a question about our coffee, catering, or wholesale? Drop us a line.</p>
          <div className="space-y-6">
            <div className="flex items-center gap-4"><div className="w-10 h-10 bg-cream rounded-full flex items-center justify-center text-coffee">📞</div><div><p className="text-sm font-bold text-dark">Phone</p><p className="text-sm text-gray-500">+1 (555) 123-4567</p></div></div>
            <div className="flex items-center gap-4"><div className="w-10 h-10 bg-cream rounded-full flex items-center justify-center text-coffee">✉️</div><div><p className="text-sm font-bold text-dark">Email</p><p className="text-sm text-gray-500">mjnaofumi@gmail.com</p></div></div>
          </div>
        </div>
        <div>
          {status === 'success' ? (
            <div className="h-full flex flex-col items-center justify-center text-center p-6 bg-green-50 rounded-xl border border-green-200 animate-in zoom-in duration-300"><h3 className="text-xl font-bold text-dark mb-2">Message Sent!</h3><p className="text-sm text-gray-600">We'll get back to you soon.</p></div>
          ) : (
            <form onSubmit={handleSubmit} className="flex flex-col gap-4">
              {status === 'error' && <div className="bg-red-50 text-red-600 p-3 rounded-lg text-sm border border-red-200">{errorMessage}</div>}
              <div><label className="block text-sm font-medium text-gray-700 mb-1">Name</label><input required type="text" value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} className="w-full border border-gray-300 rounded-lg px-4 py-2 outline-none focus:border-coffee bg-gray-50" /></div>
              <div><label className="block text-sm font-medium text-gray-700 mb-1">Email</label><input required type="email" value={formData.email} onChange={e => setFormData({...formData, email: e.target.value})} className="w-full border border-gray-300 rounded-lg px-4 py-2 outline-none focus:border-coffee bg-gray-50" /></div>
              <div><label className="block text-sm font-medium text-gray-700 mb-1">Message</label><textarea required rows={4} value={formData.message} onChange={e => setFormData({...formData, message: e.target.value})} className="w-full border border-gray-300 rounded-lg px-4 py-2 outline-none focus:border-coffee bg-gray-50 resize-none"></textarea></div>
              <button type="submit" disabled={status === 'loading'} className="bg-dark text-white px-8 py-3 rounded-lg font-bold hover:bg-coffee transition mt-2 disabled:opacity-50">{status === 'loading' ? 'Sending...' : 'Send Message'}</button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};

export default function App() {
  const [currentPage, setCurrentPage] = useState<'home' | 'menu' | 'checkout' | 'story' | 'contact' | 'admin'>('home');
  const [cart, setCart] = useState<Record<number, number>>({});
  
  const [inventory, setInventory] = useState([
    { id: 1, item: 'Arabica Beans', qty: 5000, unit: 'g', supplierId: 1, cost: 850 },
    { id: 2, item: 'Fresh Milk', qty: 10000, unit: 'ml', supplierId: 2, cost: 120 },
  ]);

  const [email, setEmail] = useState("");
  const [showSubModal, setShowSubModal] = useState(false);
  const [generatedCode, setGeneratedCode] = useState("");
  const [isSubscribing, setIsSubscribing] = useState(false);
  const [copied, setCopied] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const [adminToken, setAdminToken] = useState<string | null>(localStorage.getItem('adminToken'));
  const [showAdminLogin, setShowAdminLogin] = useState(false);
  const [adminCreds, setAdminCreds] = useState({ username: '', password: '' });

  const [storeStatus, setStoreStatus] = useState('Open');
  const [animationKey, setAnimationKey] = useState(0);

  // --- LIVE MENU STATE FOR ACCURATE CART TOTAL ---
  const [globalMenu, setGlobalMenu] = useState<any[]>([]);

  useEffect(() => {
    if (currentPage === 'home') setAnimationKey(prev => prev + 1);
    
    // Fetch Store Status
    fetch('http://localhost:5000/api/public/status')
      .then(res => res.json())
      .then(data => setStoreStatus(data.store_status))
      .catch(err => console.error(err));

    // Fetch Live Menu for price calculation
    fetch('http://localhost:5000/api/public/menu')
      .then(res => res.json())
      .then(data => setGlobalMenu(data))
      .catch(err => console.error(err));
  }, [currentPage]);

  const cartItemCount = Object.values(cart).reduce((sum, qty) => sum + qty, 0);
  
  // Calculate Total using the live database menu
  const cartTotal = Object.entries(cart).reduce((sum, [id, qty]) => {
    const item = globalMenu.find(i => i.id === Number(id));
    return sum + (item ? item.price * qty : 0);
  }, 0);

  const handleOrderClick = () => { if (cartItemCount > 0) setCurrentPage('checkout'); };

  const handleDeductStock = (currentCart: Record<number, number>) => {
    setInventory(prevInventory => {
      return prevInventory.map(item => {
        let totalDeducted = 0;
        Object.entries(currentCart).forEach(([id, qty]) => {
          const itemId = Number(id);
          if (itemId === 1) {
            if (item.item === 'Arabica Beans') totalDeducted += (20 * qty);
            if (item.item === 'Fresh Milk') totalDeducted += (10 * qty);
          } else if (itemId === 4) {
            if (item.item === 'Arabica Beans') totalDeducted += (20 * qty);
            if (item.item === 'Fresh Milk') totalDeducted += (150 * qty);
          }
        });
        return { ...item, qty: Math.max(0, item.qty - totalDeducted) };
      });
    });
  };

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) return;
    setIsSubscribing(true); setErrorMessage("");
    try {
      const response = await fetch('http://localhost:5000/api/subscribe', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email }) });
      const data = await response.json();
      if (data.success) { setGeneratedCode(data.discountCode); setShowSubModal(true); setEmail(""); } 
      else { setErrorMessage(data.message); }
    } catch (err) { setErrorMessage("Error connecting to server."); } 
    finally { setIsSubscribing(false); }
  };

  const handleCopyAndClose = () => {
    navigator.clipboard.writeText(generatedCode).then(() => {
      setCopied(true);
      setTimeout(() => { setShowSubModal(false); setCopied(false); }, 1500);
    });
  };

  const handleAdminLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch('http://localhost:5000/api/admin/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(adminCreds) });
      const data = await res.json();
      if (data.success) { localStorage.setItem('adminToken', data.token); setAdminToken(data.token); setCurrentPage('admin'); setShowAdminLogin(false); } 
      else { alert("Invalid admin credentials."); }
    } catch (err) { alert("Error connecting to server."); }
  };

  const handleAdminLogout = () => { localStorage.removeItem('adminToken'); setAdminToken(null); setCurrentPage('home'); };

  const NavBar = () => (
    <div className="sticky top-4 z-[100] flex justify-center w-full pointer-events-none px-4">
      <nav className="flex items-center justify-between px-6 py-2.5 w-full max-w-5xl bg-[#0a0a0a] rounded-full shadow-lg border border-[#2C2A27] pointer-events-auto">
        <div className="flex items-center gap-8">
          <div onClick={() => setCurrentPage('home')} className="flex items-center gap-2 text-sm font-bold tracking-widest text-white uppercase cursor-pointer">
            <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-white"><circle cx="12" cy="12" r="3" fill="currentColor" stroke="none"/></svg> Immortal Blend
          </div>
          <div className="hidden md:flex items-center gap-6 text-xs font-medium text-gray-400">
            {['home', 'menu', 'story', 'contact'].map((page) => (
              <button key={page} onClick={() => setCurrentPage(page as any)} className={`relative group transition capitalize ${currentPage === page ? 'text-white' : 'hover:text-white'}`}>
                {page === 'story' ? 'Our Story' : page}
                <span className={`absolute -bottom-1 left-0 h-[1px] bg-white transition-all duration-300 ${currentPage === page ? 'w-full' : 'w-0 group-hover:w-full'}`}></span>
              </button>
            ))}
          </div>
        </div>
        <div className="flex items-center gap-4">
          <button onClick={() => setCurrentPage('menu')} className="bg-white text-black px-5 py-1.5 rounded-full text-xs font-bold hover:bg-gray-200 transition">Order the Blend</button>
        </div>
      </nav>
    </div>
  );

  if (currentPage === 'admin' && adminToken) return <AdminDashboard token={adminToken} onLogout={handleAdminLogout} inventory={inventory} setInventory={setInventory} />;
  
  // PASSED globalMenu TO CHECKOUT
  if (currentPage === 'checkout') {
    return <Checkout cart={cart} setCart={setCart} cartTotal={cartTotal} onBack={() => setCurrentPage('menu')} onSuccess={() => setCurrentPage('home')} deductStock={handleDeductStock} storeStatus={storeStatus} globalMenu={globalMenu} />;
  }
  
  if (currentPage === 'story') return <div className="bg-cream min-h-screen pt-6"><NavBar /><OurStory onOrder={() => setCurrentPage('menu')} /></div>;
  if (currentPage === 'contact') return <div className="bg-cream min-h-screen pt-6"><NavBar /><Contact /></div>;
  
  if (currentPage === 'menu') return <div className="bg-cream min-h-screen pt-6"><NavBar /><Menu cart={cart} setCart={setCart} onOrder={handleOrderClick} storeStatus={storeStatus} /></div>;

  return (
    <div className="min-h-screen w-full overflow-x-clip font-sans bg-cream pt-6">
      <NavBar />
      <section className="relative px-8 py-20 max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between min-h-[600px]">
        <div className="w-full md:w-1/2 z-10 mb-12 md:mb-0">
          <h1 className="text-5xl md:text-6xl lg:text-7xl font-serif font-bold leading-tight mb-6">
            Start your day with a <br/>
            <span key={animationKey} className="relative inline-block text-white">
              <span className="absolute inset-0 bg-[#6B4226] -z-10 animate-paint-draw"></span>
              bold, smooth cup.
            </span>
          </h1>
          <p className="text-gray-600 mb-8 max-w-md leading-relaxed">Discover our hand-picked artisan blend. Rich aroma, velvety body and smooth finish that powers you through today.</p>
          <div className="flex gap-4">
            <button onClick={() => setCurrentPage('menu')} className="bg-dark text-white px-8 py-3 rounded-full font-medium hover:bg-coffee transition shadow-md">Order the Blend</button>
            <button onClick={() => setCurrentPage('story')} className="bg-transparent border border-dark px-8 py-3 rounded-full font-medium hover:bg-dark hover:text-white transition flex items-center gap-2">Learn More</button>
          </div>
        </div>
        <div className="w-full md:w-1/2 relative flex justify-end">
          <div className="relative w-full max-w-lg aspect-square bg-white p-4 shadow-xl rounded-lg rotate-2 hover:rotate-0 transition duration-500">
            <img src="https://images.unsplash.com/photo-1559525839-b184a4d698c7?q=80&w=1000&auto=format&fit=crop" alt="Coffee Splash" className="w-full h-full object-cover rounded" />
          </div>
        </div>
      </section>

      <section className="py-20 px-8 max-w-5xl mx-auto text-center">
        <h2 className="text-4xl md:text-5xl font-serif font-bold mb-4">Elevate your <span className="text-coffee relative">morning ritual<span className="absolute -bottom-2 left-0 w-full h-2 bg-[#C89B6D]/40 -z-10"></span></span></h2>
        <button onClick={() => setCurrentPage('menu')} className="text-sm font-medium underline underline-offset-4 hover:text-coffee mb-12 inline-block transition">View Our Menu</button>
        <div className="relative w-full aspect-video bg-white rounded-xl shadow-2xl overflow-hidden group cursor-pointer border border-gray-100">
           <div className="absolute top-3 left-4 flex gap-1.5 z-10"><div className="w-3 h-3 rounded-full bg-red-400"></div><div className="w-3 h-3 rounded-full bg-yellow-400"></div><div className="w-3 h-3 rounded-full bg-green-400"></div></div>
          <img src="https://images.unsplash.com/photo-1497935586351-b67a49e012bf?q=80&w=1200&auto=format&fit=crop" alt="Coffee Video" className="w-full h-full object-cover opacity-90 group-hover:scale-105 transition duration-700" />
          <div className="absolute inset-0 bg-black/10 flex items-center justify-center"><div className="w-16 h-16 bg-white/90 backdrop-blur-sm rounded-full flex items-center justify-center shadow-lg group-hover:scale-110 transition"><svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="currentColor" className="text-coffee ml-1"><polygon points="5 3 19 12 5 21 5 3"/></svg></div></div>
        </div>
      </section>

      <section className="py-20 px-8 max-w-6xl mx-auto text-center">
        <h2 className="text-3xl font-serif font-bold mb-4">Every cup tells a story.</h2>
        <p className="text-gray-600 max-w-2xl mx-auto mb-12 text-sm">
          From the bold espresso base of our signature lattes to the aromatic steam rising from a fresh pour-over, every creation is a masterpiece.
        </p>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-4xl mx-auto auto-rows-[200px]">
          <div className="md:col-span-1 md:row-span-2 relative group rounded-lg overflow-hidden">
            <ScrollRevealImage src="https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?q=80&w=800&auto=format&fit=crop" alt="Latte art" className="w-full h-full object-cover group-hover:scale-110 transition duration-500" />
          </div>
          <div className="md:col-span-1 md:row-span-1 relative group rounded-lg overflow-hidden">
            <ScrollRevealImage src="https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?q=80&w=800&auto=format&fit=crop" alt="Coffee cup" className="w-full h-full object-cover group-hover:scale-110 transition duration-500" />
          </div>
          <div className="md:col-span-1 md:row-span-2 relative group rounded-lg overflow-hidden">
            <ScrollRevealImage src="https://images.unsplash.com/photo-1572442388796-11668a67e53d?q=80&w=800&auto=format&fit=crop" alt="Iced coffee" className="w-full h-full object-cover group-hover:scale-110 transition duration-500" />
          </div>
          <div className="md:col-span-1 md:row-span-1 relative group rounded-lg overflow-hidden">
            <ScrollRevealImage src="https://images.unsplash.com/photo-1461023058943-07fcbe16d735?q=80&w=800&auto=format&fit=crop" alt="Whipped cream" className="w-full h-full object-cover group-hover:scale-110 transition duration-500" />
          </div>
          <div className="md:col-span-1 md:row-span-1 relative group rounded-lg overflow-hidden">
            <ScrollRevealImage src="https://images.unsplash.com/photo-1517701604599-bb29b565090c?q=80&w=800&auto=format&fit=crop" alt="Heart foam" className="w-full h-full object-cover group-hover:scale-110 transition duration-500" />
          </div>
          <div className="md:col-span-1 md:row-span-1 relative group rounded-lg overflow-hidden">
            <ScrollRevealImage src="https://images.unsplash.com/photo-1541167760496-1628856ab772?q=80&w=800&auto=format&fit=crop" alt="Mocha" className="w-full h-full object-cover group-hover:scale-110 transition duration-500" />
          </div>
        </div>
      </section>

      <section className="py-20 px-8 max-w-4xl mx-auto">
        <h2 className="text-4xl font-serif font-bold mb-12">From bean to cup</h2>
        <div className="space-y-4">
          <div className="bg-white/50 border border-gray-200 rounded-xl p-6 flex flex-col md:flex-row md:items-center justify-between hover:bg-white transition">
            <div className="flex items-center gap-4 mb-2 md:mb-0">
              <span className="w-8 h-8 rounded-full bg-coffee/10 text-coffee flex items-center justify-center font-bold text-sm">1</span>
              <h3 className="font-bold text-lg">Sourced</h3>
            </div>
            <p className="text-sm text-gray-500 max-w-md">We partner directly with ethical farms at high altitudes to ensure premium, sustainable beans.</p>
          </div>
          <div className="bg-white/50 border border-gray-200 rounded-xl p-6 flex flex-col md:flex-row md:items-center justify-between hover:bg-white transition">
            <div className="flex items-center gap-4 mb-2 md:mb-0">
              <span className="w-8 h-8 rounded-full bg-coffee/10 text-coffee flex items-center justify-center font-bold text-sm">2</span>
              <h3 className="font-bold text-lg">Roasted</h3>
            </div>
            <p className="text-sm text-gray-500 max-w-md">Small-batch roasted daily to unlock deep, complex flavor profiles and perfect aromas.</p>
          </div>
          <div className="bg-white/50 border border-gray-200 rounded-xl p-6 flex flex-col md:flex-row md:items-center justify-between hover:bg-white transition">
            <div className="flex items-center gap-4 mb-2 md:mb-0">
              <span className="w-8 h-8 rounded-full bg-coffee/10 text-coffee flex items-center justify-center font-bold text-sm">3</span>
              <h3 className="font-bold text-lg">Brewed</h3>
            </div>
            <p className="text-sm text-gray-500 max-w-md">Precision extracted and meticulously poured, delivering a flawless cup every time.</p>
          </div>
        </div>
      </section>

      <footer className="bg-[#2C1A11] text-white pt-20 pb-10 px-8 w-full mt-10 relative overflow-hidden">
        <div className="max-w-5xl mx-auto relative z-10">
          <div className="text-center mb-20">
            <h2 className="text-3xl font-serif font-bold mb-6 text-white">Get 10% off your first order</h2>
            <form onSubmit={handleSubscribe} className="flex flex-col sm:flex-row max-w-md mx-auto gap-3 relative">
              <input type="email" placeholder="Enter your email" value={email} onChange={(e) => setEmail(e.target.value)} required className="flex-1 bg-white/10 border border-white/20 text-white placeholder-gray-400 rounded-full px-6 py-3 outline-none focus:border-white transition" />
              <button type="submit" disabled={isSubscribing} className="bg-white text-[#2C1A11] px-8 py-3 rounded-full font-bold hover:bg-gray-200 transition disabled:opacity-50">
                {isSubscribing ? 'Wait...' : 'Subscribe'}
              </button>
            </form>
          </div>

          <div className="flex flex-col md:flex-row justify-between items-center border-t border-white/20 pt-8 text-sm">
            <div onDoubleClick={() => setShowAdminLogin(true)} className="flex items-center gap-2 font-bold tracking-widest font-serif uppercase mb-6 md:mb-0 text-white cursor-pointer select-none" title="Double-click for Admin Access">
              <span className="text-xl">☕</span> Immortal Blend
            </div>
            <div className="flex gap-6 mb-6 md:mb-0 text-gray-300">
              {['home', 'menu', 'story', 'contact'].map((page) => (
                <button key={page} onClick={() => setCurrentPage(page as any)} className="hover:text-white transition capitalize">{page === 'story' ? 'Our Story' : page}</button>
              ))}
            </div>
            <div className="flex gap-4 text-gray-300">
              <a href="#" className="hover:text-white transition">
                <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z"/></svg>
              </a>
              <a href="#" className="hover:text-white transition">
                <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="2" width="20" height="20" rx="5" ry="5"/><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/><line x1="17.5" y1="6.5" x2="17.51" y2="6.5"/></svg>
              </a>
            </div>
          </div>
        </div>
      </footer>

      {showSubModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl p-8 max-w-sm w-full mx-4 shadow-2xl text-center transform animate-in zoom-in-95 duration-300">
            <div className="w-20 h-20 bg-green-100 text-green-600 rounded-full flex items-center justify-center mx-auto mb-6">
              <svg xmlns="http://www.w3.org/2000/svg" width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path><polyline points="22 4 12 14.01 9 11.01"></polyline></svg>
            </div>
            <h3 className="text-2xl font-bold text-dark mb-2">You're In!</h3>
            <p className="text-gray-600 mb-4">Here is your 10% off code to use at checkout:</p>
            <div className="bg-cream border-2 border-dashed border-coffee/40 rounded-lg p-4 mb-6"><span className="font-mono text-xl font-bold text-coffee tracking-widest">{generatedCode}</span></div>
            <button onClick={handleCopyAndClose} className="w-full bg-dark text-white py-3 rounded-lg font-bold hover:bg-coffee transition flex items-center justify-center gap-2">{copied ? 'Copied!' : 'Copy & Close'}</button>
          </div>
        </div>
      )}

      {showAdminLogin && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 backdrop-blur-sm">
          <div className="bg-white rounded-2xl p-8 max-w-sm w-full mx-4 shadow-2xl">
            <h3 className="text-2xl font-bold text-dark mb-6 text-center">Admin Login</h3>
            <form onSubmit={handleAdminLogin} className="flex flex-col gap-4">
              <input type="text" placeholder="Username" value={adminCreds.username} onChange={e => setAdminCreds({...adminCreds, username: e.target.value})} className="w-full border border-gray-300 rounded-lg px-4 py-2 outline-none focus:border-coffee bg-gray-50" />
              <input type="password" placeholder="Password" value={adminCreds.password} onChange={e => setAdminCreds({...adminCreds, password: e.target.value})} className="w-full border border-gray-300 rounded-lg px-4 py-2 outline-none focus:border-coffee bg-gray-50" />
              <div className="flex gap-2 mt-2">
                <button type="button" onClick={() => setShowAdminLogin(false)} className="flex-1 bg-gray-200 text-gray-800 py-2 rounded-lg font-bold hover:bg-gray-300">Cancel</button>
                <button type="submit" className="flex-1 bg-dark text-white py-2 rounded-lg font-bold hover:bg-coffee">Login</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}