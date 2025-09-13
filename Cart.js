auth.onAuthStateChanged(user => {
  if (!user) window.location.href = 'login.html';
});

function logout() {
  auth.signOut().then(() => window.location.href = 'login.html');
}

let cart = JSON.parse(localStorage.getItem('posCart')) || [];

const cartTable = document.getElementById('cart-table');
const grandTotalEl = document.getElementById('grand-total');
const checkoutBtn = document.getElementById('checkout-btn');

function renderCart() {
  cartTable.innerHTML = '';
  let total = 0;
  cart.forEach((item, index) => {
    const itemTotal = item.price * item.qty;
    total += itemTotal;
    cartTable.innerHTML += `
      <tr>
        <td class="py-2 px-4">${item.name}</td>
        <td class="py-2 px-4">${item.price}</td>
        <td class="py-2 px-4">${item.qty}</td>
        <td class="py-2 px-4">${itemTotal.toFixed(2)}</td>
        <td class="py-2 px-4">
          <button onclick="removeItem(${index})" class="bg-red-500 text-white px-2 py-1 rounded">Remove</button>
        </td>
      </tr>
    `;
  });
  grandTotalEl.textContent = total.toFixed(2);
}

function removeItem(index) {
  cart.splice(index, 1);
  localStorage.setItem('posCart', JSON.stringify(cart));
  renderCart();
}

checkoutBtn.addEventListener('click', () => {
  cart.forEach(item => {
    db.collection('sales').add({
      productId: item.id,
      name: item.name,
      price: item.price,
      quantity: item.qty,
      total: item.price * item.qty,
      timestamp: firebase.firestore.FieldValue.serverTimestamp()
    });
    // Reduce stock
    db.collection('products').doc(item.id).get().then(doc => {
      const newStock = doc.data().stock - item.qty;
      db.collection('products').doc(item.id).update({ stock: newStock });
    });
  });
  alert('Checkout successful!');
  cart = [];
  localStorage.removeItem('posCart');
  renderCart();
});

renderCart();
