/* app.js - single page POS with checkout, receipt save/print, and reports
   Requires existing backend endpoints:
   GET /products
   POST /products
   PUT /products/:id
   DELETE /products/:id
*/
document.addEventListener('DOMContentLoaded', () => {

  /* ---------- Elements ---------- */
  // login
  const loginOverlay = document.getElementById('loginOverlay');
  const loginUser = document.getElementById('loginUser');
  const loginPass = document.getElementById('loginPass');
  const loginBtn = document.getElementById('loginBtn');
  const loginDemoBtn = document.getElementById('loginDemoBtn');
  const loginError = document.getElementById('loginError');
  const userInfo = document.getElementById('userInfo');
  const logoutBtn = document.getElementById('logoutBtn');

  // products
  const pName = document.getElementById('pName');
  const pPrice = document.getElementById('pPrice');
  const pStock = document.getElementById('pStock');
  const saveProductBtn = document.getElementById('saveProductBtn');
  const productsTable = document.getElementById('productsTable');
  const newProductBtn = document.getElementById('newProductBtn');
  const refreshBtn = document.getElementById('refreshBtn');
  const productMessage = document.getElementById('productMessage');

  // cart / checkout
  const cartList = document.getElementById('cartList');
  const cartTotal = document.getElementById('cartTotal');
  const clearCartBtn = document.getElementById('clearCartBtn');
  const checkoutBtn = document.getElementById('checkoutBtn');
  const checkoutMessage = document.getElementById('checkoutMessage');

  // receipts & modal
  const receiptHistoryList = document.getElementById('receiptHistoryList');
  const receiptModal = document.getElementById('receiptModal');
  const receiptPrintArea = document.getElementById('receiptPrintArea');
  const printReceiptBtn = document.getElementById('printReceiptBtn');
  const closeReceiptBtn = document.getElementById('closeReceiptBtn');

  // reports
  const tabs = document.querySelectorAll('.tab');
  const fromDate = document.getElementById('fromDate');
  const toDate = document.getElementById('toDate');
  const runReportBtn = document.getElementById('runReportBtn');
  const reportSummary = document.getElementById('reportSummary');
  const reportList = document.getElementById('reportList');

  // state
  let editingProductId = null;
  let products = [];
  let cart = [];
  const RECEIPTS_KEY = 'pos_receipts_v1';
  const DEMO_USER = { username: 'admin', password: '1234' };

  /* ---------- Auth ---------- */
  function showLoginOverlay() {
    loginOverlay.style.display = 'flex';
  }
  function hideLoginOverlay() {
    loginOverlay.style.display = 'none';
  }

  function setSignedIn(user) {
    userInfo.textContent = `Signed in as ${user}`;
    logoutBtn.style.display = 'inline-block';
    hideLoginOverlay();
    refreshUI();
  }
  function signOut() {
    userInfo.textContent = 'Not signed in';
    logoutBtn.style.display = 'none';
    showLoginOverlay();
  }

  // Startup: require login
  if (!localStorage.getItem('pos_signed_in')) {
    showLoginOverlay();
  } else {
    setSignedIn(localStorage.getItem('pos_user') || 'admin');
  }

  loginBtn.addEventListener('click', () => {
    const u = loginUser.value.trim();
    const p = loginPass.value.trim();
    if (u === DEMO_USER.username && p === DEMO_USER.password) {
      localStorage.setItem('pos_signed_in', '1');
      localStorage.setItem('pos_user', u);
      setSignedIn(u);
    } else {
      loginError.textContent = 'Invalid credentials';
      setTimeout(()=> loginError.textContent = '', 2500);
    }
  });

  loginDemoBtn.addEventListener('click', () => {
    loginUser.value = DEMO_USER.username;
    loginPass.value = DEMO_USER.password;
    loginBtn.click();
  });

  logoutBtn.addEventListener('click', () => {
    localStorage.removeItem('pos_signed_in');
    localStorage.removeItem('pos_user');
    signOut();
  });

  /* ---------- Utilities ---------- */
  function money(n){ return `$${Number(n).toFixed(2)}`; }
  function nowISO(){ return new Date().toISOString(); }
  function saveReceipts(receipts){
    localStorage.setItem(RECEIPTS_KEY, JSON.stringify(receipts));
  }
  function loadReceipts(){
    try{ return JSON.parse(localStorage.getItem(RECEIPTS_KEY) || '[]'); }
    catch(e){ return []; }
  }

  /* ---------- Products (backend) ---------- */
  async function loadProducts(){
    productsTable.innerHTML = '<tr><td colspan="4" class="muted">Loading...</td></tr>';
    try{
      const res = await fetch('/products');
      products = await res.json();
      renderProducts();
    }catch(err){
      productsTable.innerHTML = '<tr><td colspan="4" class="muted">Error loading products</td></tr>';
      console.error(err);
    }
  }

  function renderProducts(){
    productsTable.innerHTML = '';
    if (!products.length) {
      productsTable.innerHTML = '<tr><td colspan="4" class="muted">No products</td></tr>';
      return;
    }
    products.forEach(p=>{
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td>${p.name}</td>
        <td>${money(p.price)}</td>
        <td>${p.stock}</td>
        <td class="actions">
          <button class="btn-ghost edit">Edit</button>
          <button class="btn-ghost addcart">Add</button>
          <button class="btn-danger del">Delete</button>
        </td>
      `;
      // attach events
      tr.querySelector('.edit').addEventListener('click', ()=> beginEditProduct(p));
      tr.querySelector('.del').addEventListener('click', ()=> removeProduct(p._id));
      tr.querySelector('.addcart').addEventListener('click', ()=> addToCart(p._id));
      productsTable.appendChild(tr);
    });
  }

  async function saveProduct(){
    const name = pName.value.trim();
    const price = Number(pPrice.value) || 0;
    const stock = Number(pStock.value) || 0;
    if (!name) { productMessage.textContent = 'Name required'; setTimeout(()=>productMessage.textContent='',2000); return; }

    const payload = { name, price, stock };
    try{
      if (editingProductId) {
        const res = await fetch(`/products/${editingProductId}`, {
          method:'PUT', headers:{'Content-Type':'application/json'}, body: JSON.stringify(payload)
        });
        if(!res.ok) throw new Error('Update failed');
        productMessage.textContent = 'Product updated';
      } else {
        const res = await fetch('/products', {
          method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify(payload)
        });
        if(!res.ok) throw new Error('Create failed');
        productMessage.textContent = 'Product created';
      }
      pName.value = ''; pPrice.value=''; pStock.value=''; editingProductId = null;
      setTimeout(()=> productMessage.textContent = '', 1800);
      await loadProducts();
    }catch(err){
      productMessage.textContent = err.message;
      console.error(err);
    }
  }

  function beginEditProduct(p){
    editingProductId = p._id;
    pName.value = p.name; pPrice.value = p.price; pStock.value = p.stock;
    productMessage.textContent = 'Editing…';
  }

  async function removeProduct(id){
    if (!confirm('Delete product?')) return;
    try{
      const res = await fetch(`/products/${id}`,{ method:'DELETE' });
      if(!res.ok) throw new Error('Delete failed');
      await loadProducts();
    }catch(err){
      alert('Could not delete product');
      console.error(err);
    }
  }

  newProductBtn.addEventListener('click', ()=> {
    editingProductId = null; pName.value=''; pPrice.value=''; pStock.value=''; pName.focus();
    productMessage.textContent = '';
  });

  refreshBtn.addEventListener('click', loadProducts);
  saveProductBtn.addEventListener('click', saveProduct);

  /* ---------- Cart & Checkout ---------- */
  function renderCart(){
    cartList.innerHTML = '';
    if (!cart.length) cartList.innerHTML = '<div class="muted">Cart is empty</div>';
    cart.forEach((item, idx) => {
      const div = document.createElement('div');
      div.className = 'cart-item';
      div.innerHTML = `
        <div>
          <div><strong>${item.name}</strong></div>
          <small>${money(item.price)} × ${item.qty} = ${money(item.price * item.qty)}</small>
        </div>
        <div>
          <button class="btn-ghost dec">-</button>
          <button class="btn-ghost inc">+</button>
          <button class="btn-danger rem">Remove</button>
        </div>
      `;
      div.querySelector('.inc').addEventListener('click', ()=> { item.qty++; renderCart(); });
      div.querySelector('.dec').addEventListener('click', ()=> { if(item.qty>1) item.qty--; renderCart(); });
      div.querySelector('.rem').addEventListener('click', ()=> { cart.splice(idx,1); renderCart(); });
      cartList.appendChild(div);
    });
    const total = cart.reduce((s,i)=> s + i.price * i.qty, 0);
    cartTotal.textContent = money(total);
  }

  function addToCart(productId){
    const p = products.find(x=> x._id === productId);
    if(!p) return alert('Product not found');
    const existing = cart.find(c=> c._id === p._id);
    if(existing) { existing.qty++; } else { cart.push({ _id:p._id, name:p.name, price:p.price, qty:1 }); }
    renderCart();
  }

  clearCartBtn.addEventListener('click', ()=> { cart = []; renderCart(); checkoutMessage.textContent=''; });

  checkoutBtn.addEventListener('click', ()=> {
    if(!cart.length) { checkoutMessage.textContent = 'Cart is empty'; setTimeout(()=>checkoutMessage.textContent='',2000); return; }
    // build receipt
    const id = `R-${Date.now()}`;
    const date = new Date().toISOString();
    const items = cart.map(i => ({ _id:i._id, name:i.name, price:i.price, qty:i.qty }));
    const total = cart.reduce((s,i)=> s + i.price * i.qty,0);
    const receipt = { id, date, items, total };
    // save locally
    const receipts = loadReceipts();
    receipts.unshift(receipt); // newest first
    saveReceipts(receipts);
    renderReceiptHistory();
    // clear cart
    cart = []; renderCart();
    // show receipt modal
    showReceiptModal(receipt);
    checkoutMessage.textContent = 'Checkout complete';
    setTimeout(()=>checkoutMessage.textContent='',2500);
  });

  /* ---------- Receipt UI ---------- */
  function renderReceiptHistory(){
    const receipts = loadReceipts();
    receiptHistoryList.innerHTML = '';
    if(!receipts.length) { receiptHistoryList.innerHTML = '<div class="muted">No receipts yet</div>'; return; }
    receipts.slice(0,40).forEach(r => {
      const div = document.createElement('div');
      div.style.padding = '8px 6px';
      div.style.borderBottom = '1px solid #f1f5f9';
      div.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center">
          <div><strong>${r.id}</strong><div class="muted">${new Date(r.date).toLocaleString()}</div></div>
          <div>
            <button class="btn-ghost view">View</button>
          </div>
        </div>`;
      div.querySelector('.view').addEventListener('click', ()=> showReceiptModal(r));
      receiptHistoryList.appendChild(div);
    });
  }

  function showReceiptModal(receipt){
    // build printable content
    let html = `<div><strong>Receipt ${receipt.id}</strong></div>`;
    html += `<div class="muted">${new Date(receipt.date).toLocaleString()}</div><hr>`;
    receipt.items.forEach(it => {
      html += `<div style="display:flex;justify-content:space-between"><div>${it.name} x${it.qty}</div><div>${money(it.price * it.qty)}</div></div>`;
    });
    html += `<hr><div style="display:flex;justify-content:space-between"><strong>Total</strong><strong>${money(receipt.total)}</strong></div>`;
    receiptPrintArea.innerHTML = html;
    receiptModal.style.display = 'flex';
  }

  closeReceiptBtn.addEventListener('click', ()=> receiptModal.style.display = 'none');

  printReceiptBtn.addEventListener('click', ()=> {
    const w = window.open('', '_blank', 'width=480,height=700');
    w.document.write(`<html><head><title>Receipt</title></head><body>${receiptPrintArea.innerHTML}</body></html>`);
    w.document.close();
    w.print();
  });

  /* ---------- Reports ---------- */
  // helper: filter receipts by range
  function getRangeDates(range){
    const now = new Date();
    const start = new Date();
    if(range === 'daily') { start.setHours(0,0,0,0); }
    else if(range === 'weekly') { const d = now.getDay(); start.setDate(now.getDate() - d); start.setHours(0,0,0,0); }
    else if(range === 'monthly') { start.setDate(1); start.setHours(0,0,0,0); }
    else if(range === 'yearly') { start.setMonth(0,0); start.setHours(0,0,0,0); }
    return { from: start.toISOString(), to: now.toISOString() };
  }

  tabs.forEach(t => {
    t.addEventListener('click', ()=> {
      tabs.forEach(x=> x.classList.remove('active'));
      t.classList.add('active');
      const range = t.dataset.range;
      if(range !== 'custom'){
        const {from,to} = getRangeDates(range);
        fromDate.value = from.slice(0,10);
        toDate.value = to.slice(0,10);
      }
    });
  });

  runReportBtn.addEventListener('click', ()=> {
    const f = fromDate.value ? new Date(fromDate.value + 'T00:00:00') : null;
    const t = toDate.value ? new Date(toDate.value + 'T23:59:59') : null;
    const receipts = loadReceipts().filter(r => {
      const d = new Date(r.date);
      if(f && d < f) return false;
      if(t && d > t) return false;
      return true;
    });
    // summary
    const totalSales = receipts.reduce((s,r)=> s + (r.total||0), 0);
    const transactions = receipts.length;
    reportSummary.innerHTML = `<div><strong>Total Sales:</strong> ${money(totalSales)} &nbsp; &nbsp; <strong>Transactions:</strong> ${transactions}</div>`;
    reportList.innerHTML = '';
    if(!receipts.length) { reportList.innerHTML = '<div class="muted">No receipts in range</div>'; return; }
    receipts.forEach(r => {
      const d = new Date(r.date);
      const el = document.createElement('div');
      el.style.padding = '8px 6px';
      el.style.borderBottom = '1px solid #f1f5f9';
      el.innerHTML = `<div style="display:flex;justify-content:space-between"><div><strong>${r.id}</strong><div class="muted">${d.toLocaleString()}</div></div><div>${money(r.total)}</div></div>`;
      reportList.appendChild(el);
    });
  });

  /* ---------- Initialize UI ---------- */
  function refreshUI(){
    loadProducts().catch(()=>{});
    renderReceiptHistory();
    renderCart();
  }

  async function loadProducts(){
    await loadProductsFromBackend(); // defined below
  }

  // load products from backend (separated to avoid confusion)
  async function loadProductsFromBackend(){
    productsTable.innerHTML = '<tr><td colspan="4" class="muted">Loading...</td></tr>';
    try{
      const res = await fetch('/products');
      products = await res.json();
      renderProducts();
    }catch(e){
      productsTable.innerHTML = '<tr><td colspan="4" class="muted">Failed to load</td></tr>';
      console.error(e);
    }
  }

  // initial load
  refreshUI();

});
