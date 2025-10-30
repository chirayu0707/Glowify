/* script.js - site behaviors
  - Mobile nav toggle
  - Live neon preview (product page)
  - Color swatches & font/size change
  - Cart (localStorage) add/remove/show
  - Checkout stub
*/

// ---------- Utilities ----------
function $(sel){return document.querySelector(sel);}
function $all(sel){return Array.from(document.querySelectorAll(sel));}
function formatINR(n){ return '₹' + Number(n).toLocaleString('en-IN'); }

// ---------- Mobile nav  ----------
const hamburger = document.getElementById('hamburger');
const hamburgerTop = document.getElementById('hamburgerTop');
if(hamburger){ hamburger.addEventListener('click', ()=> {
  const navList = document.querySelector('.main-nav .nav-list');
  if(navList) navList.classList.toggle('open');
}); }
if(hamburgerTop){ hamburgerTop.addEventListener('click', ()=> {
  const navList = document.querySelector('.main-nav .nav-list');
  if(navList) navList.classList.toggle('open');
}); }

// ---------- Cart storage & helpers ----------
const CART_KEY = 'glowify_cart_v1';
function getCart(){ try{ return JSON.parse(localStorage.getItem(CART_KEY)) || []; } catch(e){ return []; } }
function saveCart(c){ localStorage.setItem(CART_KEY, JSON.stringify(c)); updateCartCount(); }
function updateCartCount(){
  const count = getCart().reduce((s,i)=> s + (i.qty||1), 0);
  $all('#cartCount, #cartCountTop, #cartCountCart').forEach(el=> el && (el.textContent = count));
}
updateCartCount();

// ---------- Product page logic ----------
(function productPageInit(){
  const neonPreview = document.getElementById('neonPreview');
  if(!neonPreview) return; // not on product page

  const neonText = document.getElementById('neonText');
  const fontSelect = document.getElementById('fontSelect');
  const sizeSelect = document.getElementById('sizeSelect');
  const swatchesWrap = document.getElementById('colorSwatches');
  const qtyInput = document.getElementById('qty');
  const priceTag = document.getElementById('priceTag');
  const priceInline = document.getElementById('priceInline');

  const BASE_PRICE = 1299;

  // helper: compute price by size
  function calcPrice(size){ return Math.round(BASE_PRICE * (size / 80)); }

  // initial state
  let color = '#ff4db6';
  let font = fontSelect.value;
  let size = parseInt(sizeSelect.value);

  function applyNeon(){
    neonPreview.textContent = (neonText.value.trim() || 'Your Name');
    neonPreview.style.fontFamily = font;
    neonPreview.style.fontSize = (size) + 'px';
    neonPreview.style.color = color;
    neonPreview.style.textShadow = `
      0 0 6px ${color},
      0 0 12px ${color},
      0 0 24px ${color},
      0 0 48px rgba(0,0,0,0.15)
    `;
    const price = calcPrice(size);
    priceTag.textContent = formatINR(price);
    priceInline.textContent = formatINR(price);
  }

  // swatch click handling (delegation)
  swatchesWrap.addEventListener('click', (e)=> {
    const s = e.target.closest('.swatch');
    if(!s) return;
    $all('.swatch').forEach(x=> x.classList.remove('active'));
    s.classList.add('active');
    color = s.dataset.color;
    applyNeon();
  });

  neonText.addEventListener('input', applyNeon);
  fontSelect.addEventListener('change', ()=>{ font = fontSelect.value; applyNeon(); });
  sizeSelect.addEventListener('change', ()=>{ size = parseInt(sizeSelect.value); applyNeon(); });
  document.getElementById('previewButton')?.addEventListener('click', applyNeon);

  // Add to cart
  document.getElementById('addToCartBtn')?.addEventListener('click', ()=>{
    const qty = Math.max(1, parseInt(qtyInput.value || 1));
    const price = Math.round(BASE_PRICE * (size / 80)) * qty;
    const item = {
      id: Date.now(),
      text: neonText.value.trim() || 'Your Name',
      color, font, size, qty, price
    };
    const cart = getCart();
    cart.push(item);
    saveCart(cart);
    alert('Added to cart');
    window.location.href = 'cart.html';
  });

  // Buy now - add item and go to checkout
  document.getElementById('buyNowBtn')?.addEventListener('click', ()=>{
    const qty = Math.max(1, parseInt(qtyInput.value || 1));
    const price = Math.round(BASE_PRICE * (size / 80)) * qty;
    const item = {
      id: Date.now(),
      text: neonText.value.trim() || 'Your Name',
      color, font, size, qty, price
    };
    const cart = getCart();
    cart.push(item);
    saveCart(cart);
    window.location.href = 'checkout.html';
  });

  // initial render
  applyNeon();
})();

// ---------- Cart page rendering ----------
(function cartPageInit(){
  const cartList = document.getElementById('cartList');
  if(!cartList) return;
  function render(){
    const cart = getCart();
    if(cart.length === 0){
      cartList.innerHTML = '<p style="color:#bfc7cb">Your cart is empty. <a href="product.html">Create a sign</a></p>';
      document.getElementById('subtotal').textContent = formatINR(0);
      document.getElementById('total').textContent = formatINR(0);
      return;
    }
    let subtotal = 0;
    cartList.innerHTML = '';
    cart.forEach((it, idx) => {
      subtotal += it.price;
      const div = document.createElement('div');
      div.className = 'cart-item';
      div.innerHTML = `
        <div>
          <div style="font-family:${it.font}; color:${it.color}; font-weight:700">${escapeHtml(it.text)}</div>
          <div style="color:#bfc7cb; font-size:13px">${it.size}px • qty ${it.qty}</div>
        </div>
        <div style="text-align:right">
          <div style="font-weight:700">${formatINR(it.price)}</div>
          <div style="margin-top:8px"><button class="btn btn-outline remove-btn" data-idx="${idx}">Remove</button></div>
        </div>
      `;
      cartList.appendChild(div);
    });
    const shipping = 150;
    document.getElementById('subtotal').textContent = formatINR(subtotal);
    document.getElementById('total').textContent = formatINR(subtotal + shipping);

    // attach remove handlers
    $all('.remove-btn').forEach(b => {
      b.addEventListener('click', (e)=> {
        const i = parseInt(e.target.dataset.idx);
        const cart = getCart();
        cart.splice(i,1);
        saveCart(cart);
        render();
      });
    });

    document.getElementById('checkoutBtn')?.addEventListener('click', ()=> {
      window.location.href = 'checkout.html';
    });
  }
  render();
})();

// ---------- Checkout page rendering ----------
(function checkoutInit(){
  const orderItems = document.getElementById('orderItems');
  if(!orderItems) return;
  const cart = getCart();
  if(cart.length === 0){
    orderItems.innerHTML = '<p style="color:#bfc7cb">Cart is empty. <a href="product.html">Create a sign</a></p>';
    document.getElementById('checkoutTotal').textContent = formatINR(0);
    return;
  }
  let total = 0;
  orderItems.innerHTML = '';
  cart.forEach(it => {
    total += it.price;
    const div = document.createElement('div');
    div.style.marginBottom = '10px';
    div.innerHTML = `<div style="font-family:${it.font}; color:${it.color}; font-weight:700">${escapeHtml(it.text)}</div>
      <div style="color:#bfc7cb">${it.size}px • qty ${it.qty}</div>
      <div style="margin-top:6px">${formatINR(it.price)}</div>`;
    orderItems.appendChild(div);
  });
  document.getElementById('checkoutTotal').textContent = formatINR(total);

  // demo pay handler
  document.getElementById('payNowBtn')?.addEventListener('click', ()=> {
    const name = document.getElementById('custName').value.trim();
    const phone = document.getElementById('custPhone').value.trim();
    const address = document.getElementById('custAddress').value.trim();
    if(!name || !phone || !address) return alert('Please fill name, phone and address');
    alert('Demo payment success — order placed (visual). For real payments integrate Razorpay + backend.');
    localStorage.removeItem(CART_KEY);
    updateCartCount();
    window.location.href = 'index.html';
  });
})();

// ---------- small helpers ----------
function escapeHtml(s){ return String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }

// ensure counts updated in header(s)
updateCartCount();
