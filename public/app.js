(() => {
  const CART_KEY = 'quietfold_cart_v2';
  const CURRENCY_KEY = 'quietfold_currency_v2';

  const state = {
    products: [],
    currencies: {
      USD: { symbol: '$', rate: 1, label: 'USD ($)' },
      EUR: { symbol: '€', rate: 0.92, label: 'EUR (€)' },
      GBP: { symbol: '£', rate: 0.79, label: 'GBP (£)' },
    },
    shippingZones: [],
    currency: localStorage.getItem(CURRENCY_KEY) || 'USD',
    edition: 'digital', // 'digital' | 'print_and_digital'
    category: 'all',
    cart: loadCart(),
    promoCode: '',
    paypalConfigured: false,
    paypalEnv: 'live',
    deferredInstallPrompt: null,
  };

  function loadCart() {
    try {
      const raw = localStorage.getItem(CART_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed)
        ? parsed.filter((x) => x && typeof x.slug === 'string' && Number(x.qty) > 0)
        : [];
    } catch {
      return [];
    }
  }

  function saveCart() {
    try {
      localStorage.setItem(CART_KEY, JSON.stringify(state.cart));
    } catch {
      // ignore storage quota errors
    }
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function convertCents(usdCents) {
    const rate = state.currencies[state.currency]?.rate || 1;
    return Math.round(usdCents * rate);
  }

  function formatMoney(cents, currency = state.currency) {
    const symbol = state.currencies[currency]?.symbol || '$';
    const val = cents / 100;
    return val % 1 === 0 ? `${symbol}${val}` : `${symbol}${val.toFixed(2)}`;
  }

  function track(eventType, label, meta) {
    fetch('/api/track', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      keepalive: true,
      body: JSON.stringify({
        eventType,
        label: label || '',
        path: window.location.pathname + window.location.hash,
        referrer: document.referrer || '',
        meta: meta || undefined,
      }),
    }).catch(() => {});
  }

  async function bootstrap() {
    const yearEl = document.getElementById('footer-year');
    if (yearEl) yearEl.textContent = String(new Date().getFullYear());

    if (!state.currencies[state.currency]) state.currency = 'USD';
    const currSelect = document.getElementById('currency-select');
    if (currSelect) currSelect.value = state.currency;

    track('pageview', document.title);

    try {
      const res = await fetch('/api/catalog');
      const data = await res.json();
      state.products = data.products || [];
      if (data.currencies) state.currencies = data.currencies;
      state.shippingZones = data.shippingZones || [];
      state.paypalConfigured = Boolean(data.paypalConfigured);
      state.paypalEnv = data.paypalEnv || 'live';

      // Auto-select visitor country in shipping estimator & checkout if supported
      if (data.visitorCountry) {
        const known = ['US', 'GB', 'IL', 'CA', 'AU'];
        const val = known.includes(data.visitorCountry) ? data.visitorCountry : 'EU';
        const shipSel = document.getElementById('shipping-country-select');
        const chkSel = document.getElementById('checkout-country');
        if (shipSel && ['US', 'GB', 'EU', 'IL', 'CA', 'AU', 'ROW'].includes(val)) shipSel.value = val;
        if (chkSel && ['US', 'GB', 'EU', 'IL', 'CA', 'AU', 'ROW'].includes(val)) chkSel.value = val;
      }
    } catch {
      // keep resilient
    }

    renderCatalog();
    syncFreeShipLabels();
    highlightProductFromPath();
    updateCartBadge();
    refreshShippingEstimate();
    loadActivityFeed();

    // Handle PayPal return status & auto-lookup order from URL (?checkout=success&order=QF-...)
    const params = new URLSearchParams(window.location.search);
    const checkoutStatus = params.get('checkout');
    const urlOrder = params.get('order');
    const returnBanner = document.getElementById('checkout-return-banner');

    if (checkoutStatus && returnBanner) {
      if (checkoutStatus === 'success') {
        state.cart = [];
        saveCart();
        updateCartBadge();
        returnBanner.className = 'alert-success';
        returnBanner.innerHTML = `<strong>Payment confirmed!</strong> Your order ${urlOrder ? `<span class="mono">${escapeHtml(urlOrder)}</span>` : ''} is ready below with instant A4 &amp; US Letter PDF downloads.`;
      } else if (checkoutStatus === 'canceled') {
        returnBanner.className = 'alert-error';
        returnBanner.textContent = 'Checkout was canceled before payment. Your items are still saved in your cart whenever you are ready.';
      } else if (checkoutStatus === 'error') {
        returnBanner.className = 'alert-error';
        returnBanner.textContent = 'We could not verify the payment capture. Please check your order below or contact us via the Live Chat on this page.';
      } else if (checkoutStatus === 'pending') {
        returnBanner.className = 'alert-success';
        returnBanner.textContent = 'Your payment is pending confirmation. Refresh your Order ID shortly for download links.';
      }
    }

    if (urlOrder) {
      const input = document.getElementById('order-lookup-input');
      if (input) input.value = urlOrder;
      lookupOrders(urlOrder);
    }
  }

  function unitPriceUsd(p, edition = state.edition) {
    if (p.kind === 'free') return 0;
    return edition === 'print_and_digital' ? p.priceUsdCents + p.printAddonUsdCents : p.priceUsdCents;
  }

  function comparePriceUsd(p, edition = state.edition) {
    if (!p.compareAtUsdCents) return null;
    return edition === 'print_and_digital'
      ? p.compareAtUsdCents + p.printAddonUsdCents
      : p.compareAtUsdCents;
  }

  // The Complete Collection's real saving depends on the selected edition
  // (digital $39/$66 = 41%, printed $61/$88 = 31%) — always compute it live.
  function collectionSavePct() {
    const bundle = state.products.find((p) => p.slug === 'complete-collection');
    if (!bundle || !bundle.compareAtUsdCents) return null;
    const unit = unitPriceUsd(bundle);
    const cmp = comparePriceUsd(bundle);
    if (!cmp || cmp <= unit) return null;
    return Math.round((1 - unit / cmp) * 100);
  }

  // Free print-shipping thresholds are per-zone in the shipping config
  // (US/UK/EU/CA/AU $45, IL $50, ROW $55). Keep every on-page label in sync
  // with the visitor's zone so the banner never disagrees with the estimator.
  function syncFreeShipLabels() {
    if (!state.shippingZones.length) return;
    const country = document.getElementById('shipping-country-select')?.value || 'US';
    const zone = state.shippingZones.find((z) => z.code === country) || state.shippingZones[0];
    if (!zone) return;
    const label = formatMoney(convertCents(zone.freeThresholdUsdCents));
    document.querySelectorAll('.free-ship-amount').forEach((el) => {
      el.textContent = label;
    });
  }

  function renderCatalog() {
    const grid = document.getElementById('product-grid');
    if (!grid) return;

    const heroBadge = document.getElementById('hero-mode-badge');
    if (heroBadge) {
      heroBadge.textContent = `${state.currency} · ${state.edition === 'print_and_digital' ? 'Printed + PDF' : 'Instant PDF'}`;
    }

    const bundle = state.products.find((p) => p.slug === 'complete-collection');
    if (bundle) {
      const bp = document.getElementById('bundle-banner-price');
      const bc = document.getElementById('bundle-banner-compare');
      if (bp) bp.textContent = formatMoney(convertCents(unitPriceUsd(bundle)));
      if (bc && bundle.compareAtUsdCents) {
        bc.textContent = formatMoney(convertCents(comparePriceUsd(bundle)));
      }
      const savePct = collectionSavePct();
      if (savePct) {
        const heroSave = document.getElementById('hero-bundle-save');
        if (heroSave) heroSave.textContent = `${savePct}%`;
        const bannerSave = document.getElementById('bundle-banner-save');
        if (bannerSave) bannerSave.textContent = `Save ${savePct}%`;
      }
    }

    const paid = state.products.filter((p) => p.kind !== 'free');
    const filtered = paid.filter((p) => {
      if (state.category === 'all') return true;
      if (state.category === 'home') return p.category === 'home' || p.category === 'finance';
      return p.category === state.category;
    });

    grid.innerHTML = filtered
      .map((p) => {
        const priceCents = convertCents(unitPriceUsd(p));
        const cmpUsd = comparePriceUsd(p);
        const cmpCents = cmpUsd ? convertCents(cmpUsd) : null;
        const badgeClass = p.kind === 'bundle' ? 'clay' : p.bestseller ? 'sage' : '';
        // A "Save N%" badge is only true for the edition it was computed in — recompute per edition.
        const badgeText =
          p.badge && /^Save \d+%$/.test(p.badge) && cmpUsd
            ? `Save ${Math.round((1 - unitPriceUsd(p) / cmpUsd) * 100)}%`
            : p.badge;
        const isPrint = p.category === 'print';
        const metaText = isPrint
          ? p.slug === 'reset-wall-framed'
            ? 'Framed poster · Ready to hang'
            : p.kind === 'bundle'
              ? 'Set of 3 posters · Unframed'
              : 'Poster print · Unframed'
          : `${p.pageCount} ${p.pageCount === 1 ? 'page' : 'pages'} · A4 &amp; Letter`;
        const trustText = isPrint
          ? '30-day money-back · Printed &amp; shipped to your door · Secure PayPal checkout'
          : '30-day money-back · Instant A4 + Letter PDF · Secure PayPal checkout';
        return `
          <article class="product-card" data-product-slug="${escapeHtml(p.slug)}">
            <div class="product-thumb">
              <img src="${escapeHtml(p.imageUrl)}" alt="${escapeHtml(p.name)}" loading="lazy" />
              ${badgeText ? `<span class="product-badge ${badgeClass}">${escapeHtml(badgeText)}</span>` : ''}
            </div>
            <div class="product-body">
              <h3 class="product-title">${escapeHtml(p.name)}</h3>
              <p class="product-tagline">${escapeHtml(p.tagline)}</p>
              <div class="product-meta">
                <div>
                  <span class="price-now">${formatMoney(priceCents)}</span>
                  ${cmpCents ? `<span class="price-compare">${formatMoney(cmpCents)}</span>` : ''}
                </div>
                <span class="page-count">${metaText}</span>
              </div>
              <p class="product-trust">${trustText}</p>
              <div class="product-actions">
                <button type="button" class="btn btn-primary btn-sm" data-add-slug="${escapeHtml(p.slug)}">
                  Add to Cart
                </button>
                <button type="button" class="btn btn-ghost btn-sm" data-quickview="${escapeHtml(p.slug)}">
                  Details
                </button>
              </div>
            </div>
          </article>
        `;
      })
      .join('');
  }

  function highlightProductFromPath() {
    const m = window.location.pathname.match(/^\/product\/([^/]+)\/?$/);
    if (!m) return;
    const slug = decodeURIComponent(m[1]);
    const cards = document.querySelectorAll('.product-card');
    let target = null;
    cards.forEach((c) => {
      if (c.dataset.productSlug === slug) target = c;
    });
    if (!target) return;
    // ensure the shop section is visible
    const shop = document.getElementById('shop');
    if (shop) shop.scrollIntoView({ behavior: 'auto', block: 'start' });
    const doHighlight = () => {
      target.scrollIntoView({ behavior: 'smooth', block: 'center' });
      target.classList.add('product-card-highlight');
    };
    // Wait for layout/paint so scrollIntoView lands on the right spot (mobile + desktop).
    if (typeof requestAnimationFrame === 'function') {
      requestAnimationFrame(() => requestAnimationFrame(doHighlight));
    } else {
      setTimeout(doHighlight, 100);
    }
    setTimeout(() => target.classList.remove('product-card-highlight'), 4500);
    track('product_view', slug, { source: 'product_url' });
  }

  function addToCart(slug, openDrawer = true) {
    const product = state.products.find((p) => p.slug === slug);
    if (!product || product.priceUsdCents <= 0) return;

    const existing = state.cart.find((l) => l.slug === slug);
    if (existing) existing.qty = Math.min(20, existing.qty + 1);
    else state.cart.push({ slug, qty: 1 });

    saveCart();
    updateCartBadge();
    track('add_to_cart', product.slug, { edition: state.edition, currency: state.currency });

    if (openDrawer) {
      openCartDrawer();
    }
  }

  function updateQty(slug, delta) {
    const line = state.cart.find((l) => l.slug === slug);
    if (!line) return;
    line.qty += delta;
    if (line.qty <= 0) {
      state.cart = state.cart.filter((l) => l.slug !== slug);
    }
    saveCart();
    updateCartBadge();
    renderCartDrawer();
  }

  function updateCartBadge() {
    const badge = document.getElementById('cart-count-badge');
    if (!badge) return;
    const total = state.cart.reduce((s, l) => s + l.qty, 0);
    badge.textContent = String(total);
  }

  function computeCartClientTotals() {
    const items = state.cart
      .map((l) => {
        const p = state.products.find((x) => x.slug === l.slug);
        if (!p || p.priceUsdCents <= 0) return null;
        const unitUsd = unitPriceUsd(p, state.edition);
        const unitCents = convertCents(unitUsd);
        return { product: p, qty: l.qty, unitCents, lineCents: unitCents * l.qty };
      })
      .filter(Boolean);

    const subtotalCents = items.reduce((s, i) => s + i.lineCents, 0);
    const totalUnits = items.reduce((s, i) => s + i.qty, 0);
    const hasBundle = items.some((i) => i.product.slug === 'complete-collection');
    const bundleDiscountCents = totalUnits >= 2 && !hasBundle ? Math.round(subtotalCents * 0.15) : 0;

    const promo = state.promoCode.trim().toUpperCase();
    let promoDiscountCents = 0;
    let freeShipPromo = false;
    if (promo === 'WELCOME10') promoDiscountCents = Math.round((subtotalCents - bundleDiscountCents) * 0.1);
    if (promo === 'QUIET15') promoDiscountCents = Math.round((subtotalCents - bundleDiscountCents) * 0.15);
    if (promo === 'FREESHIP') freeShipPromo = true;

    const discountCents = bundleDiscountCents + promoDiscountCents;
    const country = document.getElementById('checkout-country')?.value || 'US';
    const zone =
      state.shippingZones.find((z) => z.code === country) ||
      state.shippingZones[0] || { shippingUsdCents: 690, freeThresholdUsdCents: 4500 };

    const freeThresholdCents = convertCents(zone.freeThresholdUsdCents);
    let shippingCents = 0;
    if (state.edition === 'print_and_digital' && items.length > 0) {
      const qualifies = subtotalCents - discountCents >= freeThresholdCents || freeShipPromo;
      shippingCents = qualifies ? 0 : convertCents(zone.shippingUsdCents);
    }

    const totalCents = Math.max(0, subtotalCents - discountCents + shippingCents);
    return {
      items,
      subtotalCents,
      totalUnits,
      hasBundle,
      bundleDiscountCents,
      promoDiscountCents,
      discountCents,
      shippingCents,
      freeThresholdCents,
      totalCents,
    };
  }

  function renderCartDrawer() {
    const container = document.getElementById('cart-items-container');
    const foot = document.getElementById('cart-summary-foot');
    const checkoutForm = document.getElementById('checkout-form');
    const progressBox = document.getElementById('cart-progress-box');
    const progressText = document.getElementById('cart-progress-text');
    const progressFill = document.getElementById('cart-progress-fill');
    const upsellBox = document.getElementById('cart-upsell-box');
    const upsellContent = document.getElementById('cart-upsell-content');
    const addrField = document.getElementById('checkout-address-field');
    const submitBtn = document.getElementById('checkout-submit-btn');

    if (!container || !foot) return;

    // Sync cart edition pills
    document.querySelectorAll('[data-cart-edition]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.cartEdition === state.edition);
    });

    if (addrField) {
      addrField.classList.toggle('hidden', state.edition !== 'print_and_digital');
      const addrInput = document.getElementById('checkout-address');
      if (addrInput) addrInput.required = state.edition === 'print_and_digital';
    }

    const totals = computeCartClientTotals();

    if (totals.items.length === 0) {
      container.innerHTML = `
        <div style="text-align:center;padding:30px 10px">
          <p style="font-weight:600;color:var(--ink);margin-bottom:6px">Your cart is empty</p>
          <p class="meta-text" style="margin-bottom:16px">Add any planner to download instantly or ship worldwide.</p>
          <button type="button" class="btn btn-primary btn-sm" data-add-slug="complete-collection">Add Complete Collection${collectionSavePct() ? ` (Save ${collectionSavePct()}%)` : ''}</button>
        </div>
      `;
      checkoutForm?.classList.add('hidden');
      progressBox?.classList.add('hidden');
      upsellBox?.classList.add('hidden');
      foot.innerHTML = '';
      return;
    }

    checkoutForm?.classList.remove('hidden');

    // Progress bar for Bundle Discount or Free Print Shipping
    if (progressBox && progressText && progressFill) {
      progressBox.classList.remove('hidden');
      if (state.edition === 'print_and_digital') {
        const net = totals.subtotalCents - totals.discountCents;
        const pct = Math.min(100, Math.round((net / Math.max(1, totals.freeThresholdCents)) * 100));
        progressFill.style.width = `${pct}%`;
        if (totals.shippingCents === 0) {
          progressText.textContent = 'Unlocked: FREE Worldwide Tracked Print Shipping!';
        } else {
          const rem = Math.max(0, totals.freeThresholdCents - net);
          progressText.textContent = `Add ${formatMoney(rem)} more to unlock FREE Worldwide Print Shipping`;
        }
      } else {
        if (totals.hasBundle || totals.totalUnits >= 2) {
          progressFill.style.width = '100%';
          progressText.textContent = totals.hasBundle
            ? `Maximum Savings Unlocked: Complete Collection${collectionSavePct() ? ` (${collectionSavePct()}% off)` : ''}!`
            : 'Unlocked: Automatic 15% Multi-Planner Bundle Discount!';
        } else {
          progressFill.style.width = '50%';
          progressText.textContent = 'Add 1 more planner to unlock an automatic 15% Bundle Discount';
        }
      }
    }

    container.innerHTML = totals.items
      .map(
        (i) => `
        <div class="cart-line">
          <img src="${escapeHtml(i.product.imageUrl)}" alt="${escapeHtml(i.product.name)}" />
          <div>
            <div style="font-weight:600;color:var(--ink);font-size:14.5px">${escapeHtml(i.product.name)}</div>
            <div class="meta-text" style="font-size:12.5px">${i.product.category === 'print' ? 'Poster print · Shipped to your door' : state.edition === 'print_and_digital' ? 'Printed & Bound + PDF' : 'Instant A4 + Letter PDF'}</div>
            <div class="qty-control" style="margin-top:6px">
              <button type="button" data-qty-dec="${escapeHtml(i.product.slug)}" aria-label="Decrease">−</button>
              <span class="mono" style="font-size:13px">${i.qty}</span>
              <button type="button" data-qty-inc="${escapeHtml(i.product.slug)}" aria-label="Increase">+</button>
            </div>
          </div>
          <div class="mono" style="font-weight:600;color:var(--ink)">${formatMoney(i.lineCents)}</div>
        </div>
      `
      )
      .join('');

    // Smart upsell suggestion
    if (upsellBox && upsellContent) {
      if (!totals.hasBundle) {
        const bundle = state.products.find((p) => p.slug === 'complete-collection');
        const habit = state.products.find((p) => p.slug === 'habit-tracker-pack');
        const hasHabit = totals.items.some((i) => i.product.slug === 'habit-tracker-pack');

        upsellBox.classList.remove('hidden');
        if (bundle && totals.totalUnits >= 2) {
          upsellContent.innerHTML = `
            <div style="display:flex;justify-content:space-between;align-items:center;gap:10px">
              <div style="font-size:13.5px"><strong>Upgrade to Complete Collection</strong> (all 5 planners + bonus for ${formatMoney(convertCents(unitPriceUsd(bundle)))})</div>
              <button type="button" class="btn btn-secondary btn-sm" id="upsell-swap-bundle">Upgrade</button>
            </div>
          `;
        } else if (habit && !hasHabit) {
          upsellContent.innerHTML = `
            <div style="display:flex;justify-content:space-between;align-items:center;gap:10px">
              <div style="font-size:13.5px">Add <strong>The Habit Tracker Pack</strong> (${formatMoney(convertCents(unitPriceUsd(habit)))}) &amp; trigger <strong>15% off</strong> your whole cart</div>
              <button type="button" class="btn btn-secondary btn-sm" data-add-slug="habit-tracker-pack">+ Add</button>
            </div>
          `;
        } else {
          upsellBox.classList.add('hidden');
        }
      } else {
        upsellBox.classList.add('hidden');
      }
    }

    if (submitBtn) {
      submitBtn.textContent = state.paypalConfigured
        ? `Pay ${formatMoney(totals.totalCents)} with Card or PayPal`
        : `Complete Instant Demo Order (${formatMoney(totals.totalCents)})`;
    }

    foot.innerHTML = `
      <div class="summary-row"><span>Subtotal</span><span class="mono">${formatMoney(totals.subtotalCents)}</span></div>
      ${totals.bundleDiscountCents > 0 ? `<div class="summary-row" style="color:var(--sage)"><span>Bundle Discount (15%)</span><span class="mono">-${formatMoney(totals.bundleDiscountCents)}</span></div>` : ''}
      ${totals.promoDiscountCents > 0 ? `<div class="summary-row" style="color:var(--sage)"><span>Promo (${escapeHtml(state.promoCode.toUpperCase())})</span><span class="mono">-${formatMoney(totals.promoDiscountCents)}</span></div>` : ''}
      <div class="summary-row">
        <span>${state.edition === 'print_and_digital' ? 'Global Print Shipping' : 'Digital Delivery'}</span>
        <span class="mono">${totals.shippingCents === 0 ? 'FREE' : formatMoney(totals.shippingCents)}</span>
      </div>
      <div class="summary-row summary-total">
        <span>Total (${state.currency})</span>
        <span class="mono">${formatMoney(totals.totalCents)}</span>
      </div>
    `;
  }

  function openCartDrawer() {
    const drawer = document.getElementById('cart-drawer');
    if (!drawer) return;
    drawer.classList.remove('hidden');
    renderCartDrawer();
    track('checkout_open', `items:${state.cart.length}`, { currency: state.currency, edition: state.edition });
  }

  function closeCartDrawer() {
    document.getElementById('cart-drawer')?.classList.add('hidden');
  }

  function openQuickView(slug) {
    const p = state.products.find((x) => x.slug === slug);
    const modal = document.getElementById('quickview-modal');
    const body = document.getElementById('quickview-body');
    if (!p || !modal || !body) return;

    track('product_view', p.slug);
    const digitalPrice = formatMoney(convertCents(p.priceUsdCents));
    const printPrice = formatMoney(convertCents(p.priceUsdCents + p.printAddonUsdCents));

    const savePct = p.compareAtUsdCents && p.compareAtUsdCents > p.priceUsdCents
      ? Math.round((1 - p.priceUsdCents / p.compareAtUsdCents) * 100)
      : null;
    const isPrint = p.category === 'print';
    body.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:start;gap:12px;margin-bottom:14px">
        <div>
          <p class="eyebrow" style="margin-bottom:4px">${isPrint ? 'Poster Print · The Reset Wall Collection' : `${p.pageCount} Pages · Undated A4 &amp; US Letter`}${savePct ? ` · Save ${savePct}%` : ''}</p>
          <h3 style="font-size:24px">${escapeHtml(p.name)}</h3>
        </div>
        <button type="button" id="qv-close" class="btn btn-ghost btn-sm">Close</button>
      </div>
      <img src="${escapeHtml(p.imageUrl)}" alt="${escapeHtml(p.name)}" style="width:100%;aspect-ratio:16/10;object-fit:cover;border-radius:var(--radius-md);margin-bottom:16px;border:1px solid var(--border)" />
      <p style="margin-bottom:14px">${escapeHtml(p.summary)}</p>
      <div style="margin-bottom:16px">
        <strong style="display:block;font-size:13px;margin-bottom:8px;color:var(--ink)">What's inside:</strong>
        <ul style="padding-left:18px;display:grid;gap:5px;font-size:14px;margin:0">
          ${p.includes.map((line) => `<li>${escapeHtml(line)}</li>`).join('')}
        </ul>
      </div>
      <p class="product-trust" style="margin-bottom:14px">${isPrint ? '30-day money-back · Printed &amp; shipped to your door · Secure PayPal checkout' : '30-day money-back · Instant A4 + Letter PDF · Secure PayPal checkout'}</p>
      <div style="display:flex;flex-wrap:wrap;gap:10px;padding-top:14px;border-top:1px solid var(--border)">
        ${isPrint
          ? `<button type="button" class="btn btn-primary" id="qv-add-print">Add to Cart (${digitalPrice})</button>`
          : `<button type="button" class="btn btn-primary" id="qv-add-digital">Add Digital PDF (${digitalPrice})</button>
        <button type="button" class="btn btn-clay" id="qv-add-printed">Add Printed + PDF (${printPrice})</button>`}
      </div>
    `;

    modal.classList.remove('hidden');
    document.getElementById('qv-close')?.addEventListener('click', () => modal.classList.add('hidden'));
    document.getElementById('qv-add-digital')?.addEventListener('click', () => {
      state.edition = 'digital';
      syncEditionUI();
      modal.classList.add('hidden');
      addToCart(p.slug, true);
    });
    document.getElementById('qv-add-printed')?.addEventListener('click', () => {
      state.edition = 'print_and_digital';
      syncEditionUI();
      modal.classList.add('hidden');
      addToCart(p.slug, true);
    });
    document.getElementById('qv-add-print')?.addEventListener('click', () => {
      modal.classList.add('hidden');
      addToCart(p.slug, true);
    });
  }

  function syncEditionUI() {
    document.querySelectorAll('[data-edition]').forEach((b) => {
      b.classList.toggle('active', b.dataset.edition === state.edition);
    });
    renderCatalog();
    renderCartDrawer();
  }

  async function refreshShippingEstimate() {
    const country = document.getElementById('shipping-country-select')?.value || 'US';
    const mode = document.getElementById('shipping-mode-select')?.value || 'print_and_digital';
    const arrivalEl = document.getElementById('est-arrival');
    const costEl = document.getElementById('est-cost');
    const hubEl = document.getElementById('est-hub');
    const carrierEl = document.getElementById('est-carrier');
    const taxEl = document.getElementById('est-tax-note');

    if (mode === 'digital') {
      if (arrivalEl) arrivalEl.textContent = 'Instant (< 10 sec)';
      if (costEl) costEl.textContent = 'FREE';
      if (hubEl) hubEl.textContent = 'Cloudflare Edge PDF';
      if (carrierEl) carrierEl.textContent = 'Direct Link + Email';
      if (taxEl) taxEl.textContent = 'Includes both A4 & US Letter undated PDFs. Secure Visa, Mastercard & PayPal checkout.';
      return;
    }

    try {
      const totals = computeCartClientTotals();
      const res = await fetch(
        `/api/shipping/estimate?country=${encodeURIComponent(country)}&currency=${encodeURIComponent(state.currency)}&subtotalCents=${totals.subtotalCents}`
      );
      const data = await res.json();
      if (arrivalEl) arrivalEl.textContent = `${data.estimatedWindow.earliest} – ${data.estimatedWindow.latest}`;
      if (costEl) {
        costEl.textContent =
          data.shippingCents === 0
            ? 'FREE (Qualified!)'
            : `${formatMoney(data.shippingCents)} (Free over ${formatMoney(data.freeThresholdCents)})`;
      }
      if (hubEl) hubEl.textContent = data.zone.hub;
      if (carrierEl) carrierEl.textContent = data.zone.carrier;
      if (taxEl) taxEl.textContent = data.zone.taxNote;
    } catch {
      // ignore
    }
  }

  async function loadActivityFeed() {
    const box = document.getElementById('activity-feed');
    if (!box) return;
    try {
      const res = await fetch('/api/activity');
      const data = await res.json();
      const list = (data.activity || []).slice(0, 8);
      // Honest social proof only: with no real orders yet, hide the section entirely.
      const section = document.getElementById('activity-section');
      if (section && list.length === 0) {
        section.classList.add('hidden');
        return;
      }
      box.innerHTML = list
        .map(
          (a) => `
          <div class="activity-card">
            <div style="font-weight:600;color:var(--ink);margin-bottom:3px">${escapeHtml(a.customer_label)} &middot; ${escapeHtml(a.location_label)}</div>
            <div style="color:var(--ink-body);margin-bottom:4px">${escapeHtml(a.product_name)}</div>
            <div class="meta-text" style="font-size:12px">${a.fulfillment_type === 'print_and_digital' ? 'Printed &amp; Bound + PDF' : 'Instant PDF Download'}</div>
          </div>
        `
        )
        .join('');
    } catch {
      // ignore
    }
  }

  async function lookupOrders(query) {
    const errEl = document.getElementById('order-lookup-error');
    const outEl = document.getElementById('order-lookup-results');
    if (!outEl || !errEl) return;

    errEl.classList.add('hidden');
    outEl.innerHTML = '<p class="meta-text">Searching orders...</p>';

    const q = query.trim();
    const isEmail = q.includes('@');
    const endpoint = isEmail
      ? `/api/orders?email=${encodeURIComponent(q)}`
      : `/api/orders/${encodeURIComponent(q)}`;

    try {
      const res = await fetch(endpoint);
      const data = await res.json();
      if (!res.ok) {
        outEl.innerHTML = '';
        errEl.textContent = data.error || 'No order found.';
        errEl.classList.remove('hidden');
        return;
      }

      const orders = isEmail ? data.orders || [] : data.order ? [data.order] : [];
      if (orders.length === 0) {
        outEl.innerHTML = '<p class="meta-text">No orders found for that email address yet.</p>';
        return;
      }

      outEl.innerHTML = orders
        .map((o) => {
          const itemsStr = (o.items || []).map((i) => `${i.name}${i.qty > 1 ? ` ×${i.qty}` : ''}`).join(', ');
          return `
            <div class="panel" style="margin-bottom:14px;padding:18px">
              <div style="display:flex;flex-wrap:wrap;justify-content:space-between;gap:10px;align-items:center;margin-bottom:10px">
                <div>
                  <span class="mono" style="font-weight:700;color:var(--ink)">${escapeHtml(o.id)}</span>
                  <span class="meta-text" style="margin-left:8px">${escapeHtml(String(o.created_at || '').slice(0, 10))}</span>
                </div>
                <span class="status-badge ${escapeHtml(o.status)}">${escapeHtml(o.status)}</span>
              </div>
              <p style="font-size:14.5px;margin-bottom:6px"><strong>Items:</strong> ${escapeHtml(itemsStr || 'Quietfold Planners')}</p>
              <p class="meta-text" style="margin-bottom:10px">
                <strong>Total:</strong> ${formatMoney(o.amount_cents, o.currency)} ${escapeHtml(o.currency)} &middot;
                <strong>Edition:</strong> ${o.fulfillment_type === 'print_and_digital' ? `Printed & Bound (${escapeHtml(o.shipping_country)}) + PDF` : 'Instant Digital PDF'}
              </p>
              ${
                o.tracking_number
                  ? `<div style="padding:10px 12px;background:var(--bg);border:1px solid var(--border);border-radius:var(--radius-sm);margin-bottom:12px;font-size:13.5px">
                      <strong>Tracking (${escapeHtml(o.tracking_carrier || 'Courier')}):</strong>
                      <span class="mono">${escapeHtml(o.tracking_number)}</span>
                      ${o.tracking_url ? ` &middot; <a href="${escapeHtml(o.tracking_url)}" target="_blank" rel="noopener" style="color:var(--clay);text-decoration:underline;font-weight:600">Track Parcel &rarr;</a>` : ''}
                    </div>`
                  : ''
              }
              ${
                o.downloadLinks
                  ? `<div style="display:flex;flex-wrap:wrap;gap:8px">
                      <a href="${escapeHtml(o.downloadLinks.a4)}" class="btn btn-primary btn-sm">Download A4 PDF</a>
                      <a href="${escapeHtml(o.downloadLinks.letter)}" class="btn btn-secondary btn-sm">Download US Letter PDF</a>
                    </div>`
                  : '<p class="meta-text" style="font-size:13px">PDF download links unlock automatically once payment clears.</p>'
              }
            </div>
          `;
        })
        .join('');
    } catch {
      outEl.innerHTML = '';
      errEl.textContent = 'Unable to look up orders right now.';
      errEl.classList.remove('hidden');
    }
  }

  // Event listeners
  document.addEventListener('click', (e) => {
    const target = e.target instanceof Element ? e.target : null;
    if (!target) return;

    const addBtn = target.closest('[data-add-slug]');
    if (addBtn) {
      addToCart(addBtn.dataset.addSlug, true);
      return;
    }

    const qvBtn = target.closest('[data-quickview]');
    if (qvBtn) {
      openQuickView(qvBtn.dataset.quickview);
      return;
    }

    const decBtn = target.closest('[data-qty-dec]');
    if (decBtn) {
      updateQty(decBtn.dataset.qtyDec, -1);
      return;
    }

    const incBtn = target.closest('[data-qty-inc]');
    if (incBtn) {
      updateQty(incBtn.dataset.qtyInc, 1);
      return;
    }

    if (target.closest('#upsell-swap-bundle')) {
      state.cart = [{ slug: 'complete-collection', qty: 1 }];
      saveCart();
      updateCartBadge();
      renderCartDrawer();
      track('click', 'upsell_swap_complete_collection');
      return;
    }

    const edBtn = target.closest('[data-edition], [data-cart-edition]');
    if (edBtn) {
      state.edition = edBtn.dataset.edition || edBtn.dataset.cartEdition;
      syncEditionUI();
      track('click', `edition_${state.edition}`);
      return;
    }

    const catBtn = target.closest('[data-category]');
    if (catBtn) {
      state.category = catBtn.dataset.category;
      document.querySelectorAll('[data-category]').forEach((b) => {
        b.classList.toggle('active', b.dataset.category === state.category);
      });
      renderCatalog();
      return;
    }

    const openChatEl = target.closest('[data-open-chat]');
    if (openChatEl) {
      e.preventDefault();
      const source = openChatEl.dataset.openChat || 'floating_whatsapp_fab';
      if (source === 'floating_whatsapp_fab') toggleChatWidget(source);
      else openChatWidget(source);
      return;
    }

    const quickChatEl = target.closest('[data-chat-quick]');
    if (quickChatEl) {
      const q = quickChatEl.dataset.chatQuick || '';
      if (q) sendChatMessage(q, 'Quick Topic');
      return;
    }

    const trackEl = target.closest('[data-track]');
    if (trackEl) {
      track('click', trackEl.dataset.track);
    }
  });

  document.getElementById('currency-select')?.addEventListener('change', (e) => {
    state.currency = e.target.value;
    localStorage.setItem(CURRENCY_KEY, state.currency);
    renderCatalog();
    syncFreeShipLabels();
    renderCartDrawer();
    refreshShippingEstimate();
    track('click', `currency_${state.currency}`);
  });

  document.getElementById('open-cart-btn')?.addEventListener('click', openCartDrawer);
  document.getElementById('close-cart-btn')?.addEventListener('click', closeCartDrawer);
  document.getElementById('cart-drawer')?.addEventListener('click', (e) => {
    if (e.target.id === 'cart-drawer') closeCartDrawer();
  });
  document.getElementById('quickview-modal')?.addEventListener('click', (e) => {
    if (e.target.id === 'quickview-modal') e.target.classList.add('hidden');
  });

  document.getElementById('hero-bundle-btn')?.addEventListener('click', () => addToCart('complete-collection', true));
  document.getElementById('bundle-banner-cta')?.addEventListener('click', () => addToCart('complete-collection', true));

  document.getElementById('shipping-country-select')?.addEventListener('change', () => {
    syncFreeShipLabels();
    refreshShippingEstimate();
  });
  document.getElementById('shipping-mode-select')?.addEventListener('change', refreshShippingEstimate);
  document.getElementById('est-switch-printed-btn')?.addEventListener('click', () => {
    state.edition = 'print_and_digital';
    syncEditionUI();
    window.location.hash = '#shop';
  });

  document.getElementById('checkout-country')?.addEventListener('change', renderCartDrawer);
  document.getElementById('apply-promo-btn')?.addEventListener('click', () => {
    state.promoCode = document.getElementById('checkout-promo')?.value || '';
    renderCartDrawer();
  });

  // Checkout submit
  document.getElementById('checkout-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const errEl = document.getElementById('checkout-error');
    const okEl = document.getElementById('checkout-success-box');
    const btn = document.getElementById('checkout-submit-btn');

    errEl?.classList.add('hidden');
    okEl?.classList.add('hidden');
    if (btn) btn.disabled = true;

    const payload = {
      items: state.cart,
      currency: state.currency,
      customerEmail: document.getElementById('checkout-email')?.value || '',
      customerName: document.getElementById('checkout-name')?.value || '',
      fulfillmentType: state.edition,
      shippingCountry: document.getElementById('checkout-country')?.value || 'US',
      shippingAddress: document.getElementById('checkout-address')?.value || '',
      promoCode: state.promoCode || document.getElementById('checkout-promo')?.value || '',
    };

    try {
      const res = await fetch('/api/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Checkout failed.');

      if (data.mode === 'paypal' && data.checkoutUrl) {
        window.location.href = data.checkoutUrl;
      } else {
        // Automatic Demo/Sandbox checkout completed — deliver real PDFs immediately
        state.cart = [];
        saveCart();
        updateCartBadge();

        if (okEl) {
          okEl.innerHTML = `
            <strong>Order ${escapeHtml(data.orderId)} Confirmed!</strong><br/>
            <span>${escapeHtml(data.message || 'Your printable PDFs are ready.')}</span>
            <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px">
              <a href="${escapeHtml(data.downloadLinks.a4)}" class="btn btn-primary btn-sm">Download A4 PDF</a>
              <a href="${escapeHtml(data.downloadLinks.letter)}" class="btn btn-secondary btn-sm">Download Letter PDF</a>
            </div>
          `;
          okEl.classList.remove('hidden');
        }
        const lookupInput = document.getElementById('order-lookup-input');
        if (lookupInput) lookupInput.value = data.orderId;
        lookupOrders(data.orderId);
        loadActivityFeed();
      }
    } catch (err) {
      if (errEl) {
        errEl.textContent = err instanceof Error ? err.message : 'Unable to process checkout.';
        errEl.classList.remove('hidden');
      }
    } finally {
      if (btn) btn.disabled = false;
    }
  });

  // Free checklist newsletter
  document.getElementById('newsletter-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = document.getElementById('newsletter-email')?.value || '';
    const fb = document.getElementById('newsletter-feedback');
    try {
      const res = await fetch('/api/newsletter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Subscription failed.');
      if (fb) {
        fb.className = 'alert-success';
        fb.innerHTML = `Ready! <a href="${escapeHtml(data.freeLinks.a4)}" style="text-decoration:underline;font-weight:700">Download A4 PDF</a> &middot; <a href="${escapeHtml(data.freeLinks.letter)}" style="text-decoration:underline;font-weight:700">Download US Letter PDF</a>`;
      }
    } catch (err) {
      if (fb) {
        fb.className = 'alert-error';
        fb.textContent = err instanceof Error ? err.message : 'Error subscribing.';
      }
    }
  });

  // AI Merchandising & Ad Studio
  document.getElementById('ai-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const errEl = document.getElementById('ai-error');
    const btn = document.getElementById('ai-submit-btn');
    const badge = document.getElementById('ai-provider-badge');

    errEl?.classList.add('hidden');
    if (btn) {
      btn.disabled = true;
      btn.textContent = 'Generating with AI Pipeline...';
    }
    if (badge) badge.textContent = 'Running...';

    try {
      const res = await fetch('/api/ai/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          productSlug: document.getElementById('ai-product-select')?.value || '',
          customProductName: document.getElementById('ai-custom-name')?.value || '',
          targetMarket: document.getElementById('ai-market')?.value || 'Global',
          contentType: document.getElementById('ai-content-type')?.value || 'full_kit',
          targetAudience: document.getElementById('ai-audience')?.value || '',
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'AI generation failed.');

      const kit = data.kit;
      if (badge) badge.textContent = `Provider: ${data.provider}`;
      const hl = document.getElementById('ai-out-headline');
      const desc = document.getElementById('ai-out-desc');
      if (hl) hl.textContent = kit.headline;
      if (desc) desc.textContent = kit.productDescription;

      document.getElementById('ai-out-sections')?.classList.remove('hidden');
      document.getElementById('ai-meta-ad').textContent = `Meta Ad: "${kit.ads.metaHeadline}" — ${kit.ads.metaPrimary}`;
      document.getElementById('ai-tiktok-ad').textContent = `TikTok Hook: ${kit.ads.tiktokHook}`;
      document.getElementById('ai-pinterest-ad').textContent = `Pinterest Pin: ${kit.ads.pinterestPin}`;
      document.getElementById('ai-seo-title').textContent = kit.seoGeo.seoTitle;
      document.getElementById('ai-geo-summary').textContent = kit.seoGeo.geoSummary;
      document.getElementById('ai-keywords').innerHTML = (kit.seoGeo.targetKeywords || [])
        .map((kw) => `<span class="kw-chip">${escapeHtml(kw)}</span>`)
        .join('');
    } catch (err) {
      if (errEl) {
        errEl.textContent = err instanceof Error ? err.message : 'Unable to generate.';
        errEl.classList.remove('hidden');
      }
      if (badge) badge.textContent = 'Error';
    } finally {
      if (btn) {
        btn.disabled = false;
        btn.textContent = 'Generate Merchandising & Ad Kit';
      }
    }
  });

  // Order lookup
  document.getElementById('order-lookup-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const q = document.getElementById('order-lookup-input')?.value || '';
    if (q.trim()) lookupOrders(q);
  });

  // Contact form
  document.getElementById('contact-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const fb = document.getElementById('contact-feedback');
    const btn = document.getElementById('contact-submit-btn');
    if (btn) btn.disabled = true;

    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: document.getElementById('contact-name')?.value || '',
          email: document.getElementById('contact-email')?.value || '',
          subject: document.getElementById('contact-subject')?.value || 'Storefront Inquiry',
          orderId: document.getElementById('contact-order-id')?.value || '',
          message: document.getElementById('contact-message')?.value || '',
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Unable to send message.');
      if (fb) {
        fb.className = 'alert-success';
        fb.textContent = 'Message sent! We have saved your inquiry and emailed our studio team.';
      }
      e.target.reset();
    } catch (err) {
      if (fb) {
        fb.className = 'alert-error';
        fb.textContent = err instanceof Error ? err.message : 'Unable to send message.';
      }
    } finally {
      if (btn) btn.disabled = false;
    }
  });

  // On-Page Local Chat Widget (stays 100% inside the page — never redirects away)
  const CHAT_STORAGE_KEY = 'quietfold_chat_v1';
  const CHAT_CONTACT_KEY = 'quietfold_chat_contact_v1';
  const chatWidget = document.getElementById('qf-chat-widget');
  const chatMessagesEl = document.getElementById('chat-messages');
  const chatFabBtn = document.getElementById('chat-fab-btn');
  const chatContactInput = document.getElementById('chat-contact-input');
  const chatMessageInput = document.getElementById('chat-message-input');
  const chatSendBtn = document.getElementById('chat-send-btn');

  let chatMessages = loadChatHistory();
  if (chatContactInput) {
    chatContactInput.value = localStorage.getItem(CHAT_CONTACT_KEY) || '';
    chatContactInput.addEventListener('change', () => {
      try {
        localStorage.setItem(CHAT_CONTACT_KEY, chatContactInput.value.trim());
      } catch {
        // ignore
      }
    });
  }

  function nowTimeLabel() {
    return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }

  function loadChatHistory() {
    try {
      const raw = localStorage.getItem(CHAT_STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : null;
      if (Array.isArray(parsed) && parsed.length > 0) return parsed.slice(-30);
    } catch {
      // ignore
    }
    return [
      {
        role: 'bot',
        text: 'Hi! Welcome to Quietfold Studio. Ask anything about our A4 & US Letter printable planners, worldwide print delivery, or your order — right here on this page.',
        time: nowTimeLabel(),
      },
    ];
  }

  function saveChatHistory() {
    try {
      localStorage.setItem(CHAT_STORAGE_KEY, JSON.stringify(chatMessages.slice(-30)));
    } catch {
      // ignore
    }
  }

  function renderChatMessages() {
    if (!chatMessagesEl) return;
    chatMessagesEl.innerHTML = chatMessages
      .map(
        (m) => `
        <div class="chat-bubble ${m.role === 'user' ? 'user' : 'bot'}">
          <div>${escapeHtml(m.text)}</div>
          <span class="chat-time">${escapeHtml(m.time || '')}</span>
        </div>
      `
      )
      .join('');
    chatMessagesEl.scrollTop = chatMessagesEl.scrollHeight;
  }

  function openChatWidget(source) {
    mobileDrawer?.classList.add('hidden');
    if (!chatWidget) return;
    chatWidget.classList.remove('hidden');
    chatFabBtn?.setAttribute('aria-expanded', 'true');
    renderChatMessages();
    chatMessageInput?.focus();
    track('whatsapp_click', source || 'chat_open');
  }

  function closeChatWidget() {
    chatWidget?.classList.add('hidden');
    chatFabBtn?.setAttribute('aria-expanded', 'false');
  }

  function toggleChatWidget(source) {
    if (!chatWidget) return;
    if (chatWidget.classList.contains('hidden')) openChatWidget(source);
    else closeChatWidget();
  }

  async function sendChatMessage(text, topic) {
    const clean = String(text || '').trim();
    if (!clean) return;

    const contact = chatContactInput?.value?.trim() || '';
    if (contact) {
      try {
        localStorage.setItem(CHAT_CONTACT_KEY, contact);
      } catch {
        // ignore
      }
    }

    chatMessages.push({ role: 'user', text: clean, time: nowTimeLabel() });
    saveChatHistory();
    renderChatMessages();

    if (chatSendBtn) chatSendBtn.disabled = true;
    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: clean,
          contact,
          topic: topic || 'On-Page Chat',
        }),
      });
      const data = await res.json();
      const replyText =
        res.ok && data.reply
          ? data.reply
          : 'Received! Our team has been notified and will get right back to you.';
      chatMessages.push({ role: 'bot', text: replyText, time: nowTimeLabel() });
      saveChatHistory();
      renderChatMessages();
    } catch {
      chatMessages.push({
        role: 'bot',
        text: 'Thanks for your message! Please leave your email or phone above and try once more if your connection dropped.',
        time: nowTimeLabel(),
      });
      saveChatHistory();
      renderChatMessages();
    } finally {
      if (chatSendBtn) chatSendBtn.disabled = false;
    }
  }

  document.getElementById('chat-close-btn')?.addEventListener('click', closeChatWidget);
  document.getElementById('chat-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const msg = chatMessageInput?.value?.trim() || '';
    if (!msg) return;
    if (chatMessageInput) chatMessageInput.value = '';
    await sendChatMessage(msg, 'Direct Chat');
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && chatWidget && !chatWidget.classList.contains('hidden')) {
      closeChatWidget();
    }
  });

  // Mobile Menu Drawer
  const mobileDrawer = document.getElementById('mobile-nav-drawer');
  document.getElementById('mobile-menu-open')?.addEventListener('click', () => mobileDrawer?.classList.remove('hidden'));
  document.getElementById('mobile-menu-close')?.addEventListener('click', () => mobileDrawer?.classList.add('hidden'));
  mobileDrawer?.addEventListener('click', (e) => {
    if (e.target === mobileDrawer || e.target.closest('.mobile-nav-link')) {
      mobileDrawer.classList.add('hidden');
    }
  });

  // PWA Service Worker & Install App (Android native prompt + iOS Add to Home Screen guide)
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('/sw.js').catch(() => {});
    });
  }

  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    state.deferredInstallPrompt = e;
  });

  async function triggerInstallApp() {
    track('click', 'pwa_install_trigger');
    mobileDrawer?.classList.add('hidden');
    if (state.deferredInstallPrompt) {
      state.deferredInstallPrompt.prompt();
      try {
        await state.deferredInstallPrompt.userChoice;
      } catch {
        // ignore
      }
      state.deferredInstallPrompt = null;
      return;
    }
    document.getElementById('ios-install-modal')?.classList.remove('hidden');
  }

  document.getElementById('install-app-btn')?.addEventListener('click', triggerInstallApp);
  document.getElementById('install-app-mobile')?.addEventListener('click', triggerInstallApp);
  document.getElementById('ios-install-close')?.addEventListener('click', () => {
    document.getElementById('ios-install-modal')?.classList.add('hidden');
  });
  document.getElementById('ios-install-done')?.addEventListener('click', () => {
    document.getElementById('ios-install-modal')?.classList.add('hidden');
  });

  bootstrap();
})();
