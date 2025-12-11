// bKash Checkout JavaScript

document.addEventListener('DOMContentLoaded', function() {
  loadCartItems();
  setupFormSubmission();
});

// Load cart items from Shopify cart
function loadCartItems() {
  fetch('/cart.js')
    .then(response => response.json())
    .then(cart => {
      displayCartItems(cart);
      updateTotalAmount(cart.total_price);
    })
    .catch(error => {
      console.error('Error loading cart:', error);
      showEmptyCart();
    });
}

// Display cart items
function displayCartItems(cart) {
  const cartDisplay = document.getElementById('cart-items-display');
  
  if (!cart.items || cart.items.length === 0) {
    showEmptyCart();
    return;
  }

  let cartHTML = '';
  
  cart.items.forEach(item => {
    const itemTotal = item.final_line_price;
    const formattedPrice = formatPrice(itemTotal);
    
    cartHTML += `
      <div class="cart-item">
        <img src="${item.featured_image?.url || item.image}" 
             alt="${item.product_title}" 
             class="cart-item-image">
        <div class="cart-item-details">
          <div class="cart-item-title">${item.product_title}</div>
          ${item.variant_title ? `<div class="cart-item-variant">${item.variant_title}</div>` : ''}
          <div class="cart-item-quantity">Quantity: ${item.quantity}</div>
        </div>
        <div class="cart-item-price">${formattedPrice}</div>
      </div>
    `;
  });
  
  cartDisplay.innerHTML = cartHTML;
  
  // Store cart data in hidden field
  document.getElementById('cart-data').value = JSON.stringify(cart.items);
}

// Show empty cart message
function showEmptyCart() {
  const cartDisplay = document.getElementById('cart-items-display');
  cartDisplay.innerHTML = `
    <div class="empty-cart-message">
      <svg viewBox="0 0 24 24" fill="none">
        <path d="M7 18c-1.1 0-1.99.9-1.99 2S5.9 22 7 22s2-.9 2-2-.9-2-2-2zM1 2v2h2l3.6 7.59-1.35 2.45c-.16.28-.25.61-.25.96 0 1.1.9 2 2 2h12v-2H7.42c-.14 0-.25-.11-.25-.25l.03-.12.9-1.63h7.45c.75 0 1.41-.41 1.75-1.03l3.58-6.49c.08-.14.12-.31.12-.48 0-.55-.45-1-1-1H5.21l-.94-2H1zm16 16c-1.1 0-1.99.9-1.99 2s.89 2 1.99 2 2-.9 2-2-.9-2-2-2z" fill="currentColor"/>
      </svg>
      <h3>Your cart is empty</h3>
      <p>Add some products to checkout with bKash</p>
      <a href="/collections/all" class="shop-now-btn">Shop Now</a>
    </div>
  `;
  
  // Disable form submission
  const submitBtn = document.querySelector('.submit-order-btn');
  if (submitBtn) {
    submitBtn.disabled = true;
    submitBtn.style.opacity = '0.5';
    submitBtn.style.cursor = 'not-allowed';
  }
}

// Update total amount display
function updateTotalAmount(totalPrice) {
  const formattedTotal = formatPrice(totalPrice);
  document.getElementById('cart-total-amount').textContent = formattedTotal;
  document.getElementById('payment-amount').textContent = formattedTotal;
  document.getElementById('total-amount').value = totalPrice;
}

// Format price in BDT
function formatPrice(priceInCents) {
  const price = priceInCents / 100;
  return '৳' + price.toFixed(2);
}

// Setup form submission
function setupFormSubmission() {
  const form = document.getElementById('bkash-order-form');
  
  form.addEventListener('submit', function(e) {
    e.preventDefault();
    
    if (!validateForm()) {
      return;
    }
    
    submitOrder();
  });
}

// Validate form
function validateForm() {
  const requiredFields = form.querySelectorAll('[required]');
  let isValid = true;
  
  requiredFields.forEach(field => {
    if (!field.value.trim()) {
      field.style.borderColor = '#f44336';
      isValid = false;
    } else {
      field.style.borderColor = '#E0E0E0';
    }
  });
  
  if (!isValid) {
    alert('Please fill in all required fields');
  }
  
  return isValid;
}

// Submit order
function submitOrder() {
  const form = document.getElementById('bkash-order-form');
  const submitBtn = form.querySelector('.submit-order-btn');
  
  // Disable submit button
  submitBtn.disabled = true;
  submitBtn.innerHTML = `
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" style="animation: spin 1s linear infinite;">
      <circle cx="12" cy="12" r="10" stroke="white" stroke-width="4" fill="none" opacity="0.25"/>
      <path d="M12 2a10 10 0 0 1 10 10" stroke="white" stroke-width="4" fill="none" stroke-linecap="round"/>
    </svg>
    Processing...
  `;
  
  // Collect form data
  const formData = new FormData(form);
  const orderData = {
    customer: {
      name: formData.get('name'),
      phone: formData.get('phone'),
      email: formData.get('email'),
      address: formData.get('address'),
      city: formData.get('city'),
      postal_code: formData.get('postal_code')
    },
    payment: {
      method: 'bKash',
      transaction_id: formData.get('transaction_id'),
      amount: formData.get('total_amount')
    },
    cart: JSON.parse(formData.get('cart_data')),
    notes: formData.get('notes'),
    timestamp: new Date().toISOString()
  };
  
  // Send order data to your backend/email
  // For demo, we'll use Shopify's contact form or store in localStorage
  sendOrderData(orderData)
    .then(() => {
      // Clear cart
      return fetch('/cart/clear.js', { method: 'POST' });
    })
    .then(() => {
      // Redirect to confirmation page
      const orderId = 'ORD-' + Date.now();
      localStorage.setItem('lastOrder', JSON.stringify({...orderData, orderId}));
      window.location.href = '/pages/order-confirmation?order=' + orderId;
    })
    .catch(error => {
      console.error('Error submitting order:', error);
      alert('There was an error submitting your order. Please try again or contact support.');
      
      // Re-enable submit button
      submitBtn.disabled = false;
      submitBtn.innerHTML = `
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
          <path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z" fill="white"/>
        </svg>
        Submit Order
      `;
    });
}

// Send order data (you can customize this to send to your backend)
function sendOrderData(orderData) {
  return new Promise((resolve, reject) => {
    // Option 1: Send to email via contact form
    // Option 2: Send to your backend API
    // Option 3: Store in localStorage (demo only)
    
    // For demo, we'll use localStorage
    const orders = JSON.parse(localStorage.getItem('bkashOrders') || '[]');
    orders.push(orderData);
    localStorage.setItem('bkashOrders', JSON.stringify(orders));
    
    // Simulate API call delay
    setTimeout(() => {
      resolve();
    }, 1000);
    
    // In production, you would do:
    /*
    fetch('YOUR_BACKEND_API_ENDPOINT', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(orderData)
    })
    .then(response => response.json())
    .then(data => resolve(data))
    .catch(error => reject(error));
    */
  });
}

// Add CSS for spin animation
const style = document.createElement('style');
style.textContent = `
  @keyframes spin {
    from { transform: rotate(0deg); }
    to { transform: rotate(360deg); }
  }
`;
document.head.appendChild(style);
