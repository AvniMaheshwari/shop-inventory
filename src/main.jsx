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

  const remove = (id) => setShop({ ...shop, products: products.filter((p) => p.id !== id) });

  function resetSales() {
  if (window.confirm('Delete all sales? This cannot be undone.')) {
    setShop({ ...shop, sales: [] });
  }
}
  const revenue = sales.reduce((sum, s) => sum + s.total, 0);
  const shown = page === 'Dashboard' ? low : products.filter((p) => p.name.toLowerCase().includes(search.toLowerCase()));
  const cards = [['Products', products.length], ['Low stock', low.length], ['Today’s sales', '₹' + todayTotal.toFixed(2)], ['Total sales', '₹' + revenue.toFixed(2)]];

  return (
    <div className="app">
      <aside>
        <div className="brand">Shop Inventory</div>
        {['Dashboard', 'Products', 'Sales'].map((name) => (
          <button key={name} className={page === name ? 'nav on' : 'nav'} onClick={() => { setPage(name); setMessage(''); }}>{name}</button>
        ))}
      </aside>
      <main>
        <h1>{page}</h1>
        {page === 'Dashboard' && (
          <div className="cards">{cards.map(([label, value]) => <div key={label} className="panel"><span>{label}</span><strong>{value}</strong></div>)}</div>
        )}
        {page === 'Products' && (
          <>
            <form className="panel" onSubmit={add}>
              <input name="name" placeholder="Product name" required />
              <input name="price" type="number" min="0" step="0.01" placeholder="Price (₹)" required />
              <input name="stock" type="number" min="0" placeholder="Stock" required />
              <input name="min" type="number" min="0" placeholder="Alert at" required />
              <button>Add product</button>
            </form>
            <input className="search" placeholder="Search products" value={search} onChange={(e) => setSearch(e.target.value)} />
          </>
        )}
        <p role="status">{message}</p>
        {page !== 'Sales' && (
          <section className="panel">
          {sales.length > 0 && <button onClick={resetSales}>Reset all sales</button>}
            <h2>{page === 'Dashboard' ? 'Needs restocking' : 'All products'}</h2>
            {shown.length === 0 && <p className="muted">{page === 'Dashboard' ? 'Nothing is low on stock.' : 'No products found.'}</p>}
            {shown.map((p) => (
              <form key={p.id} className="row" onSubmit={(e) => change(e, p)}>
                <span className="name"><b>{p.name}</b><small>₹{p.price}</small></span>
                <span className={p.stock <= p.min ? 'badge low' : 'badge'}>{p.stock} in stock</span>
                <input name="qty" type="number" min="1" placeholder="Qty" required />
                <button value="sell">Sell</button>
                <button value="restock" className="quiet">Restock</button>
                <button type="button" className="quiet" onClick={() => remove(p.id)}>Delete</button>
              </form>
            ))}
          </section>
        )}
        {page === 'Sales' && (
          <section className="panel">
            {sales.length === 0 && <p className="muted">No sales yet. Sell an item from Products.</p>}
            {sales.map((s) => <div key={s.id} className="row"><span className="name"><b>{s.name}</b><small>{s.date}</small></span><span>{s.qty} sold</span><strong>₹{s.total.toFixed(2)}</strong></div>)}
          </section>
        )}
      </main>
    </div>
  );
}

createRoot(document.getElementById('root')).render(<App />);
