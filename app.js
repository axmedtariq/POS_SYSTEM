// HTML elements
const loginPage = document.getElementById('login-page');
const dashboardPage = document.getElementById('dashboard-page');
const reportsPage = document.getElementById('reports-page');
const productNameInput = document.getElementById('product-name');
const productPriceInput = document.getElementById('product-price');
const productStockInput = document.getElementById('product-stock');
const addProductBtn = document.getElementById('add-product');
const productTableBody = document.getElementById('product-table');
const logoutBtn = document.getElementById('logout-btn');
const reportsBtn = document.getElementById('reports-btn');
const backToDashboardBtn = document.getElementById('back-to-dashboard-btn');
const printBtn = document.getElementById('print-btn');
const statusMessage = document.getElementById('status-message');
const loginPromptBtn = document.getElementById('login-btn');

let editingDocId = null;

// Show status
function showStatus(message, isError=false){
  statusMessage.textContent = message;
  statusMessage.style.backgroundColor = isError ? '#fee2e2' : '#d1fae5';
  statusMessage.style.color = isError ? '#ef4444' : '#22c55e';
  statusMessage.classList.remove('hidden');
  setTimeout(()=> statusMessage.classList.add('hidden'), 4000);
}

// Login
loginPromptBtn.onclick = () => {
  auth.signInAnonymously()
    .then(() => console.log("Logged in anonymously"))
    .catch(err => showStatus(`Login error: ${err.message}`, true));
};

// Auth state listener
auth.onAuthStateChanged(user=>{
  if(user){
    loginPage.classList.add('hidden');
    dashboardPage.classList.remove('hidden');

    const userId = user.uid;
    const productsRef = db.collection('users').doc(userId).collection('products');

    // Real-time listener
    productsRef.onSnapshot(snapshot=>{
      productTableBody.innerHTML='';
      snapshot.forEach(doc=>{
        const product=doc.data();
        const row=document.createElement('tr');
        row.innerHTML=`
          <td>${product.name}</td>
          <td>$${parseFloat(product.price).toFixed(2)}</td>
          <td>${product.stock}</td>
          <td>
            <button data-id="${doc.id}" class="edit-btn">Edit</button>
            <button data-id="${doc.id}" class="delete-btn">Delete</button>
          </td>
        `;
        productTableBody.appendChild(row);
      });
    });

    // Add/update product
    addProductBtn.onclick = async () => {
      const name = productNameInput.value.trim();
      const price = parseFloat(productPriceInput.value);
      const stock = parseInt(productStockInput.value);
      if(!name || isNaN(price) || isNaN(stock) || price<=0 || stock<0){
        showStatus("Enter valid values!", true);
        return;
      }
      try{
        if(editingDocId){
          await db.collection('users').doc(userId).collection('products').doc(editingDocId).update({name,price,stock});
          showStatus("Product updated!");
          addProductBtn.textContent="Add Product";
          editingDocId=null;
        }else{
          await db.collection('users').doc(userId).collection('products').add({name,price,stock,createdAt:new Date()});
          showStatus("Product added!");
        }
        productNameInput.value='';
        productPriceInput.value='';
        productStockInput.value='';
      }catch(err){
        showStatus(`Error: ${err.message}`, true);
      }
    };

    // Edit/delete product
    productTableBody.onclick = async (e)=>{
      const target=e.target;
      const docId=target.dataset.id;
      if(!docId) return;
      if(target.classList.contains('delete-btn')){
        try{
          await db.collection('users').doc(userId).collection('products').doc(docId).delete();
          showStatus("Product deleted!");
        }catch(err){ showStatus(`Delete error: ${err.message}`, true); }
      }
      if(target.classList.contains('edit-btn')){
        try{
          const docSnap=await db.collection('users').doc(userId).collection('products').doc(docId).get();
          if(docSnap.exists){
            const product=docSnap.data();
            productNameInput.value=product.name;
            productPriceInput.value=product.price;
            productStockInput.value=product.stock;
            addProductBtn.textContent="Update Product";
            editingDocId=docId;
            showStatus("Editing product...");
          }
        }catch(err){ showStatus(`Edit error: ${err.message}`, true); }
      }
    };

    // Logout
    logoutBtn.onclick = async ()=>{
      try{
        await auth.signOut();
        dashboardPage.classList.add('hidden');
        loginPage.classList.remove('hidden');
      }catch(err){ showStatus(`Logout error: ${err.message}`, true); }
    };

    // Reports
    reportsBtn.onclick = ()=>{ dashboardPage.classList.add('hidden'); reportsPage.classList.remove('hidden'); };
    backToDashboardBtn.onclick = ()=>{ reportsPage.classList.add('hidden'); dashboardPage.classList.remove('hidden'); };
    printBtn.onclick = ()=>window.print();

  } else {
    loginPage.classList.remove('hidden');
    dashboardPage.classList.add('hidden');
    reportsPage.classList.add('hidden');
  }
});
