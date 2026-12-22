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

  return (
    <main>
      <h1>Shop Inventory</h1>
      <p><b>{products.length}</b> products, <b className={low.length ? 'warn' : ''}>{low.length}</b> low on stock, today’s sales <b>₹{todayTotal.toFixed(2)}</b></p>
      <form onSubmit={add}>
        <input name="name" placeholder="Product name" required />
        <input name="price" type="number" min="0" step="0.01" placeholder="Price (₹)" required />
        <input name="stock" type="number" min="0" placeholder="Stock" required />
        <input name="min" type="number" min="0" placeholder="Alert at" required />
        <button>Add product</button>
      </form>
      <p role="status">{message}</p>
      <input placeholder="Search products" value={search} onChange={(e) => setSearch(e.target.value)} />
      {products.filter((p) => p.name.toLowerCase().includes(search.toLowerCase())).map((p) => (
        <form key={p.id} className={p.stock <= p.min ? 'row low' : 'row'} onSubmit={(e) => change(e, p)}>
          <span><b>{p.name}</b> ₹{p.price}, stock {p.stock}{p.stock <= p.min && ' (low)'}</span>
          <input name="qty" type="number" min="1" placeholder="Qty" required />
          <button value="sell">Sell</button>
          <button value="restock">Restock</button>
          <button type="button" onClick={() => remove(p.id)}>Delete</button>
        </form>
      ))}
      <h2>Recent sales</h2>
      {sales.length === 0 && <p>No sales yet.</p>}
      <ul>{sales.slice(0, 10).map((s) => <li key={s.id}>{s.qty} × {s.name}: ₹{s.total.toFixed(2)} on {s.date}</li>)}</ul>
    </main>
  );
}

createRoot(document.getElementById('root')).render(<App />);
