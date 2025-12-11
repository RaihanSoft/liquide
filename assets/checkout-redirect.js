// Redirect standard checkout to bKash checkout
(function() {
  // Check if we're on the checkout or checkouts page
  if (window.location.pathname.includes('/checkout') || 
      window.location.pathname.includes('/checkouts/')) {
    // Redirect to bKash checkout page
    window.location.replace('/pages/bkash-checkout');
  }
})();
