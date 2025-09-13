auth.onAuthStateChanged(user => {
  if (!user) window.location.href = 'login.html';
});

function logout() {
  auth.signOut().then(() => window.location.href = 'login.html');
}

// Total sales
db.collection('sales').get().then(snapshot => {
  let total = 0;
  snapshot.forEach(doc => total += doc.data().total);
  document.getElementById('total-sales').textContent = `$${total.toFixed(2)}`;
});

// Low stock products
db.collection('products').where('stock', '<=', 5).get().then(snapshot => {
  const list = document.getElementById('low-stock');
  list.innerHTML = '';
  snapshot.forEach(doc => {
    const p = doc.data();
    list.innerHTML += `<li>${p.name} - Stock: ${p.stock}</li>`;
  });
});
