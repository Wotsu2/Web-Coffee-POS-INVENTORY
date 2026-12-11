import React, { useState, useEffect } from 'react';

interface CheckoutProps {
  cart: Record<number, number>;
  setCart: React.Dispatch<React.SetStateAction<Record<number, number>>>;
  onBack: () => void;
  onSuccess: () => void;
  cartTotal: number;
  deductStock: (cart: Record<number, number>) => void;
  storeStatus: string;
  globalMenu: any[];
}

export default function Checkout({ cart, setCart, onBack, onSuccess, cartTotal, deductStock, storeStatus, globalMenu }: CheckoutProps) {
  const [isProcessing, setIsProcessing] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<'card' | 'gcash' | 'paymaya' | 'cashier'>('card');
  
  const [formData, setFormData] = useState({
    firstName: '', lastName: '', email: '',
    cardNumber: '', cardExpiry: '', cardCvc: '',
    mobileNumber: '', discountCode: '',
    cashTendered: '' // NEW: For cash payments
  });

  const [receiptData, setReceiptData] = useState<{ orderId: number, total: number, date: string, method: string, discountApplied: boolean, cash: number, change: number } | null>(null);

  useEffect(() => {
    const style = document.createElement('style');
    style.innerHTML = `
      @media print {
        body * { visibility: hidden; }
        #printable-receipt, #printable-receipt * { visibility: visible; }
        #printable-receipt { position: absolute; left: 0; top: 0; width: 100%; max-width: 80mm; margin: 0; padding: 0; background: white; box-shadow: none; }
        @page { margin: 0; }
      }
    `;
    document.head.appendChild(style);
    return () => { document.head.removeChild(style); };
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Check if cash is enough if paying by cashier
    if (paymentMethod === 'cashier') {
      const cash = parseFloat(formData.cashTendered);
      if (isNaN(cash) || cash < cartTotal) {
        alert("Insufficient cash tendered.");
        return;
      }
    }

    setIsProcessing(true);

    try {
      const response = await fetch('http://localhost:5000/api/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: `${formData.firstName} ${formData.lastName}`,
          email: formData.email || "no-email@provided.com",
          total: cartTotal,
          discountCode: formData.discountCode,
          cart: Object.entries(cart).map(([id, qty]) => ({ id: Number(id), qty }))
        })
      });

      await new Promise(resolve => setTimeout(resolve, 1500));
      const result = await response.json();
      
      if (result.success) {
        deductStock(cart);
        const methodNames: Record<string, string> = { card: 'Credit Card', gcash: 'GCash', paymaya: 'PayMaya', cashier: 'Cash' };
        const now = new Date().toLocaleString();

        const cashGiven = paymentMethod === 'cashier' ? parseFloat(formData.cashTendered) : 0;
        const changeDue = paymentMethod === 'cashier' ? cashGiven - parseFloat(result.finalTotal) : 0;

        setReceiptData({ 
          orderId: result.orderId, 
          total: parseFloat(result.finalTotal),
          date: now,
          method: methodNames[paymentMethod],
          discountApplied: result.discountApplied,
          cash: cashGiven,
          change: changeDue
        });
      } else {
        alert("Payment failed.");
      }
    } catch (err) {
      alert("Error connecting to backend.");
    } finally {
      setIsProcessing(false);
    }
  };

  const handleFinishReceipt = () => {
    setReceiptData(null);
    setCart({});
    onSuccess();
  };

  const change = paymentMethod === 'cashier' ? (parseFloat(formData.cashTendered) || 0) - cartTotal : 0;

  return (
    <div className="w-full min-h-screen bg-[#F5F2EB] font-sans relative overflow-hidden flex flex-col">
      <div className="w-full h-32 md:h-48 relative bg-black print:hidden">
         <img src="https://images.unsplash.com/photo-1447933601403-0c6688de566e?q=80&w=1600&auto=format&fit=crop" alt="Coffee Banner" className="w-full h-full object-cover opacity-80" />
         <button onClick={onBack} className="absolute top-6 left-6 bg-white/20 hover:bg-white/40 backdrop-blur-md text-white px-6 py-2 rounded-full font-medium transition">← Back to Menu</button>
      </div>

      <div className="flex-1 max-w-7xl mx-auto w-full px-8 md:px-12 py-12 flex flex-col lg:flex-row relative gap-8 print:hidden">
        <div className="w-full lg:w-3/5 z-10 bg-[#F5F2EB]">
          <h1 className="text-3xl font-serif font-bold mb-8 text-dark">Payment Methods</h1>
          {storeStatus === 'Closed' && (
            <div className="bg-red-500 text-white p-4 rounded-lg mb-6 font-bold text-center">We are currently closed. You cannot place an order right now.</div>
          )}
          <form onSubmit={handleSubmit} className="flex flex-col gap-6 max-w-lg">
            <div className="flex flex-col gap-4">
              {['card', 'gcash', 'paymaya', 'cashier'].map((method) => (
                <label key={method} className="flex items-center gap-3 cursor-pointer group">
                  <input type="radio" name="payment" value={method} checked={paymentMethod === method} onChange={() => setPaymentMethod(method as any)} className="accent-coffee w-4 h-4 cursor-pointer" />
                  <span className="flex items-center gap-2 text-sm font-medium text-gray-700 group-hover:text-dark capitalize">{method === 'card' ? 'Credit/Debit Card' : method === 'cashier' ? 'Pay at Cashier' : method}</span>
                </label>
              ))}
            </div>

            <div className="flex flex-col sm:flex-row gap-4 mt-4">
              <input required type="text" placeholder="First name" value={formData.firstName} onChange={e => setFormData({...formData, firstName: e.target.value})} className="w-full bg-transparent border border-gray-400 rounded-md px-4 py-3 outline-none focus:border-coffee transition text-sm" />
              <input required type="text" placeholder="Last name" value={formData.lastName} onChange={e => setFormData({...formData, lastName: e.target.value})} className="w-full bg-transparent border border-gray-400 rounded-md px-4 py-3 outline-none focus:border-coffee transition text-sm" />
            </div>
            <input type="text" placeholder="Email address (Optional)" value={formData.email} onChange={e => setFormData({...formData, email: e.target.value})} className="w-full bg-transparent border border-gray-400 rounded-md px-4 py-3 outline-none focus:border-coffee transition text-sm" />
            <input type="text" placeholder="Discount Code (Optional)" value={formData.discountCode} onChange={e => setFormData({...formData, discountCode: e.target.value.toUpperCase()})} className="w-full bg-white/50 border border-gray-400 rounded-md px-4 py-3 outline-none focus:border-coffee transition text-sm font-mono uppercase" />

            <div className="p-4 bg-white/50 border border-gray-200 rounded-lg min-h-[120px] flex flex-col justify-center">
              {paymentMethod === 'card' && (
                <div className="flex flex-col gap-3 animate-in fade-in">
                  <input required type="text" placeholder="Card Number" className="w-full bg-transparent border border-gray-400 rounded-md px-4 py-2 outline-none focus:border-coffee transition text-sm font-mono" />
                  <div className="flex gap-3">
                    <input required type="text" placeholder="MM/YY" className="w-1/2 bg-transparent border border-gray-400 rounded-md px-4 py-2 outline-none focus:border-coffee transition text-sm font-mono" />
                    <input required type="text" placeholder="CVC" className="w-1/2 bg-transparent border border-gray-400 rounded-md px-4 py-2 outline-none focus:border-coffee transition text-sm font-mono" />
                  </div>
                </div>
              )}
              {(paymentMethod === 'gcash' || paymentMethod === 'paymaya') && (
                <div className="flex flex-col gap-3 animate-in fade-in"><p className="text-sm text-gray-600 mb-2">Enter your {paymentMethod} registered mobile number.</p><input required type="tel" placeholder="09XX XXX XXXX" className="w-full bg-transparent border border-gray-400 rounded-md px-4 py-2 outline-none focus:border-coffee transition text-sm font-mono" /></div>
              )}
              {paymentMethod === 'cashier' && (
                <div className="flex flex-col gap-4 animate-in fade-in py-2">
                  <p className="text-sm text-gray-600">Please proceed to the counter to complete your payment.</p>
                  
                  {/* NEW CASH INPUT */}
                  <div>
                    <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Cash Tendered (₱)</label>
                    <input 
                      required 
                      type="number" 
                      placeholder="e.g. 100" 
                      value={formData.cashTendered} 
                      onChange={e => setFormData({...formData, cashTendered: e.target.value})} 
                      className="w-full bg-white border border-gray-400 rounded-md px-4 py-2 outline-none focus:border-coffee transition text-lg font-bold" 
                    />
                  </div>

                  {/* CHANGE DISPLAY */}
                  {parseFloat(formData.cashTendered) > 0 && (
                    <div className={`p-3 rounded-md font-bold text-center ${change >= 0 ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                      {change >= 0 ? `Change: ₱${change.toFixed(2)}` : `Missing: ₱${Math.abs(change).toFixed(2)}`}
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="flex justify-between items-center mt-2 pt-4 border-t border-gray-300">
              <span className="font-bold text-gray-600">Total:</span>
              <span className="font-bold text-2xl text-coffee">₱{cartTotal.toFixed(2)}</span>
            </div>

            <button type="submit" disabled={isProcessing || storeStatus === 'Closed' || (paymentMethod === 'cashier' && change < 0)} className="w-full sm:w-48 bg-dark text-white px-8 py-3 rounded-full font-bold uppercase tracking-wider hover:bg-coffee transition disabled:opacity-50 mt-2 flex items-center justify-center">
              {isProcessing ? 'Processing...' : storeStatus === 'Closed' ? 'Store Closed' : 'Confirm Payment'}
            </button>
          </form>
        </div>

        <div className="hidden lg:block w-2/5 relative">
          <div className="absolute top-0 right-10 w-24 h-64 bg-[#EBE7DE] rotate-12 opacity-80 z-0"></div>
          <div className="absolute bottom-0 left-10 w-96 h-48 bg-[#EBE7DE] -rotate-12 opacity-80 z-0"></div>
          <img src="https://images.unsplash.com/photo-1559525839-b184a4d698c7?q=80&w=800&auto=format&fit=crop" alt="Coffee Splash" className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-full max-w-[400px] h-auto object-contain drop-shadow-2xl z-10 mix-blend-multiply" />
        </div>
      </div>

      {receiptData && (
        <div className="fixed inset-0 bg-black/70 z-50 flex items-center justify-center p-4 backdrop-blur-sm overflow-y-auto print:bg-white print:p-0 print:static">
          <div id="printable-receipt" className="bg-[#FAFAFA] w-full max-w-sm shadow-2xl relative animate-in fade-in zoom-in-95 duration-300 print:shadow-none print:max-w-full">
            <div className="p-8 font-mono text-[13px] text-gray-800 leading-relaxed print:p-2">
              <div className="text-center mb-6"><h2 className="text-xl font-bold uppercase tracking-widest mb-1">Immortal Blend</h2></div>
              <div className="border-t border-dashed border-gray-400 pt-3 mb-3"><div className="flex justify-between"><span>Order #:</span><span>{receiptData.orderId.toString().padStart(6, '0')}</span></div><div className="flex justify-between"><span>Date:</span><span>{receiptData.date.split(',')[0]}</span></div></div>
              <div className="border-t border-dashed border-gray-400 py-3 mb-3">
                <div className="flex justify-between font-bold mb-2"><span>ITEM</span><span>TOTAL</span></div>
                <ul className="space-y-2">
                  {Object.entries(cart).map(([id, qty]) => {
                    const item = globalMenu.find(i => i.id === Number(id));
                    if (!item) return null;
                    return <li key={id} className="flex justify-between"><span>{qty}x {item.name}</span><span>₱{(item.price * qty).toFixed(2)}</span></li>;
                  })}
                </ul>
              </div>
              <div className="border-t border-dashed border-gray-400 pt-3 mb-3">
                <div className="flex justify-between mb-1"><span>SUBTOTAL</span><span>₱{cartTotal.toFixed(2)}</span></div>
                {receiptData.discountApplied && <div className="flex justify-between mb-1 text-green-600 font-bold"><span>DISCOUNT (10%)</span><span>-₱{(cartTotal * 0.1).toFixed(2)}</span></div>}
                <div className="flex justify-between font-bold text-lg mt-2 pt-2 border-t border-dashed border-gray-400"><span>TOTAL</span><span>₱{receiptData.total.toFixed(2)}</span></div>
                
                {/* NEW: CASH AND CHANGE ON RECEIPT */}
                {receiptData.method === 'Cash' && (
                  <>
                    <div className="flex justify-between mt-2"><span>CASH</span><span>₱{receiptData.cash.toFixed(2)}</span></div>
                    <div className="flex justify-between font-bold"><span>CHANGE</span><span>₱{receiptData.change.toFixed(2)}</span></div>
                  </>
                )}
              </div>
              <div className="border-t border-dashed border-gray-400 pt-3 mb-6"><div className="flex justify-between"><span>PAID VIA</span><span className="uppercase">{receiptData.method}</span></div><div className="flex justify-between"><span>STATUS</span><span className="font-bold text-green-600">PAID</span></div></div>
            </div>
          </div>
          <div className="absolute bottom-8 w-full flex justify-center gap-4 print:hidden">
             <button onClick={() => window.print()} className="bg-white text-dark border border-dark px-8 py-3 rounded-full font-bold shadow-xl hover:bg-gray-100 transition">Print Receipt</button>
             <button onClick={handleFinishReceipt} className="bg-[#2C1A11] text-white px-8 py-3 rounded-full font-bold shadow-xl hover:bg-coffee transition">Done</button>
          </div>
        </div>
      )}
    </div>
  );
}