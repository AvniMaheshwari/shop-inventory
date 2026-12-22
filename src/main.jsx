import { useState, useEffect } from 'react';
import { createRoot } from 'react-dom/client';
import './style.css';

function load() {
  try { return JSON.parse(localStorage.getItem('shop')) || { products: [], sales: [] }; }
  catch { return { products: [], sales: [] }; }
}

function App() {
  const [shop, setShop] = useState(load);
  const [search, setSearch] = useState('');
  const [message, setMessage] = useState('');
  const [page, setPage] = useState('Dashboard');
  const { products, sales } = shop;

  useEffect(() => { try { localStorage.setItem('shop', JSON.stringify(shop)); } catch {} }, [shop]);

  const low = products.filter((p) => p.stock <= p.min);
  const today = new Date().toDateString();
  const todayTotal = sales.filter((s) => s.date === today).reduce((sum, s) => sum + s.total, 0);

  function add(e) {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.target));
    const name = f.name.trim();
    if (!name) return setMessage('Enter a product name.');
    if (products.some((p) => p.name.toLowerCase() === name.toLowerCase()))
      return setMessage('That product already exists.');
    const product = { id: Date.now(), name, price: +f.price, stock: +f.stock, min: +f.min };
    setShop({ ...shop, products: [...products, product] });
    setMessage('Product added.');
    e.target.reset();
  }

  function change(e, p) {
    e.preventDefault();
    const qty = +new FormData(e.target).get('qty');
    const selling = e.nativeEvent.submitter.value === 'sell';
    if (selling && qty > p.stock) return setMessage(`Only ${p.stock} of ${p.name} in stock.`);
    const updated = products.map((x) => x.id === p.id ? { ...x, stock: x.stock + (selling ? -qty : qty) } : x);
    const sale = { id: Date.now(), name: p.name, qty, total: qty * p.price, date: today };
    setShop({ products: updated, sales: selling ? [sale, ...sales] : sales });
    setMessage(selling ? 'Sale recorded.' : 'Stock added.');
    e.target.reset();
  }

  function resetSales() {
    if (window.confirm('Delete all sales? This cannot be undone.')) setShop({ ...shop, sales: [] });
  }

  const remove = (id) => setShop({ ...shop, products: products.filter((p) => p.id !== id) });

  const revenue = sales.reduce((sum, s) => sum + s.total, 0);
  const shown = page === 'Dashboard' ? low : products.filter((p) => p.name.toLowerCase().includes(search.toLowerCase()));
  const cards = [['Products', products.length], ['Low stock', low.length], ['Today’s sales', '₹' + todayTotal.toFixed(2)], ['Total sales', '₹' + revenue.toFixed(2)]];

  return (
    <div className="grid min-h-screen grid-cols-1 grid-rows-[auto_1fr] sm:grid-cols-[220px_1fr] sm:grid-rows-1">
      <aside className="flex flex-wrap gap-2 border-r border-slate-700 bg-slate-950 p-4 sm:flex-col sm:flex-nowrap">
        <div className="w-full text-xl font-bold sm:mb-4">Shop Inventory</div>
        {['Dashboard', 'Products', 'Sales'].map((name) => (
          <button key={name} className={`text-left border-transparent! ${page === name ? 'bg-slate-800! text-indigo-300!' : 'bg-transparent! text-slate-100!'}`} onClick={() => { setPage(name); setMessage(''); }}>{name}</button>
        ))}
      </aside>
      <main className="min-w-0 p-4 sm:p-7">
        <h1 className="mb-5 text-3xl font-bold">{page}</h1>
        {page === 'Dashboard' && (
          <div className="grid grid-cols-[repeat(auto-fit,minmax(170px,1fr))] gap-3">{cards.map(([label, value]) => <div key={label} className="rounded-xl border border-slate-700 bg-slate-800 p-4"><span className="block text-slate-400">{label}</span><strong className="text-2xl">{value}</strong></div>)}</div>
        )}
        {page === 'Products' && (
          <>
            <form className="mb-3 flex flex-wrap gap-2 rounded-xl border border-slate-700 bg-slate-800 p-4" onSubmit={add}>
              <input name="name" placeholder="Product name" required />
              <input name="price" type="number" min="0" step="0.01" placeholder="Price (₹)" required />
              <input name="stock" type="number" min="0" placeholder="Stock" required />
              <input name="min" type="number" min="0" placeholder="Alert at" required />
              <button>Add product</button>
            </form>
            <input className="w-full" placeholder="Search products" value={search} onChange={(e) => setSearch(e.target.value)} />
          </>
        )}
        <p role="status" className="my-3">{message}</p>
        {page !== 'Sales' && (
          <section className="rounded-xl border border-slate-700 bg-slate-800 p-4">
            <h2 className="mb-2 font-bold">{page === 'Dashboard' ? 'Needs restocking' : 'All products'}</h2>
            {shown.length === 0 && <p className="text-slate-400">{page === 'Dashboard' ? 'Nothing is low on stock.' : 'No products found.'}</p>}
            {shown.map((p) => (
              <form key={p.id} className="flex flex-wrap items-center gap-2 border-t border-slate-700 py-3" onSubmit={(e) => change(e, p)}>
                <span className="flex-1"><b>{p.name}</b><small className="block text-slate-400">₹{p.price}</small></span>
                <span className={`rounded px-3 py-1 ${p.stock <= p.min ? 'bg-amber-950 text-amber-300' : 'bg-emerald-950 text-emerald-300'}`}>{p.stock} in stock</span>
                <input name="qty" type="number" min="1" className="w-20" placeholder="Qty" required />
                <button value="sell">Sell</button>
                <button value="restock" className="bg-transparent! border-slate-600! text-slate-100!">Restock</button>
                <button type="button" className="bg-transparent! border-slate-600! text-slate-100!" onClick={() => remove(p.id)}>Delete</button>
              </form>
            ))}
          </section>
        )}
        {page === 'Sales' && (
          <section className="rounded-xl border border-slate-700 bg-slate-800 p-4">
            {sales.length > 0 && <button onClick={resetSales}>Reset all sales</button>}
            {sales.length === 0 && <p className="text-slate-400">No sales yet. Sell an item from Products.</p>}
            {sales.map((s) => <div key={s.id} className="flex flex-wrap items-center gap-2 border-t border-slate-700 py-3"><span className="flex-1"><b>{s.name}</b><small className="block text-slate-400">{s.date}</small></span><span>{s.qty} sold</span><strong>₹{s.total.toFixed(2)}</strong></div>)}
          </section>
        )}
      </main>
    </div>
  );
}

createRoot(document.getElementById('root')).render(<App />);