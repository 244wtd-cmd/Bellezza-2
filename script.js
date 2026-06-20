// ===== Global State Management =====
const AppState = {
    products: [],
    cart: [],
    orders: [],
    customers: [],
    admins: [
        { email: 'admin@bellezza.com', role: 'manager', password: '1234' }
    ],
    currentUser: null,
    isDarkMode: localStorage.getItem('darkMode') === 'true',
    githubToken: localStorage.getItem('githubToken') || null,
    githubRepo: 'bellezza-store',
    githubUser: 'bellezza-admin'
};

// ===== Theme Management =====
function initTheme() {
    if (AppState.isDarkMode) {
        document.body.classList.add('dark-mode');
        updateThemeIcon();
    }
}

function toggleTheme() {
    AppState.isDarkMode = !AppState.isDarkMode;
    localStorage.setItem('darkMode', AppState.isDarkMode);
    document.body.classList.toggle('dark-mode');
    updateThemeIcon();
}

function updateThemeIcon() {
    const icons = document.querySelectorAll('.theme-btn');
    icons.forEach(icon => {
        const i = icon.querySelector('i');
        i.className = AppState.isDarkMode ? 'fas fa-sun' : 'fas fa-moon';
    });
}

// ===== Initialize App =====
function initApp() {
    initTheme();
    loadDataFromLocalStorage();
    loadDataFromGitHub();
    renderProducts();
    setupEventListeners();
    addSampleProducts();
    
    const themeToggles = document.querySelectorAll('.theme-btn');
    themeToggles.forEach(btn => btn.addEventListener('click', toggleTheme));
}

// ===== Sample Data =====
function addSampleProducts() {
    if (AppState.products.length === 0) {
        AppState.products = [
            {
                id: 1,
                name: 'سيروم الذهب الخالص',
                category: 'skincare',
                price: 299,
                description: 'سيروم فاخر بمستخلصات الذهب الخالص لترطيب البشرة',
                image: 'https://via.placeholder.com/300x250/d4af37/ffffff?text=Gold+Serum',
                stock: 10
            },
            {
                id: 2,
                name: 'كريم الورد الفارسي',
                category: 'skincare',
                price: 399,
                description: 'كريم ترطيب غني بخلاصات الورد الفارسي الطبيعية',
                image: 'https://via.placeholder.com/300x250/ff69b4/ffffff?text=Rose+Cream',
                stock: 15
            },
            {
                id: 3,
                name: 'أحمر الشفاه الماسي',
                category: 'makeup',
                price: 199,
                description: 'أحمر شفاه فاخر بلمعة ماسية براقة',
                image: 'https://via.placeholder.com/300x250/ffb6c1/ffffff?text=Diamond+Lipstick',
                stock: 20
            },
            {
                id: 4,
                name: 'عطر الفردوس',
                category: 'perfume',
                price: 599,
                description: 'عطر فاخر برائحة ذكية تدوم طويلاً',
                image: 'https://via.placeholder.com/300x250/daa520/ffffff?text=Paradise+Perfume',
                stock: 8
            }
        ];
        saveToLocalStorage();
    }
}

// ===== Local Storage =====
function saveToLocalStorage() {
    localStorage.setItem('bellezza_products', JSON.stringify(AppState.products));
    localStorage.setItem('bellezza_orders', JSON.stringify(AppState.orders));
    localStorage.setItem('bellezza_customers', JSON.stringify(AppState.customers));
}

function loadDataFromLocalStorage() {
    const products = localStorage.getItem('bellezza_products');
    const orders = localStorage.getItem('bellezza_orders');
    const customers = localStorage.getItem('bellezza_customers');
    
    if (products) AppState.products = JSON.parse(products);
    if (orders) AppState.orders = JSON.parse(orders);
    if (customers) AppState.customers = JSON.parse(customers);
}

// ===== GitHub Integration =====
async function loadDataFromGitHub() {
    if (!AppState.githubToken) return;
    
    try {
        const response = await fetch(
            `https://api.github.com/repos/${AppState.githubUser}/${AppState.githubRepo}/contents/data.json`,
            { headers: { Authorization: `token ${AppState.githubToken}` } }
        );
        
        if (response.ok) {
            const data = await response.json();
            const content = JSON.parse(atob(data.content));
            Object.assign(AppState, content);
        }
    } catch (error) {
        console.log('GitHub sync failed, using local data');
    }
}

async function saveToGitHub() {
    if (!AppState.githubToken) {
        AppState.githubToken = prompt('أدخل GitHub Personal Access Token:');
        if (!AppState.githubToken) return;
        localStorage.setItem('githubToken', AppState.githubToken);
    }

    try {
        const content = btoa(JSON.stringify({
            products: AppState.products,
            orders: AppState.orders,
            customers: AppState.customers
        }, null, 2));

        const message = `Backup - ${new Date().toLocaleString('ar-EG')}`;
        
        // Try to get existing file SHA
        let sha = null;
        try {
            const getResponse = await fetch(
                `https://api.github.com/repos/${AppState.githubUser}/${AppState.githubRepo}/contents/data.json`,
                { headers: { Authorization: `token ${AppState.githubToken}` } }
            );
            if (getResponse.ok) {
                const data = await getResponse.json();
                sha = data.sha;
            }
        } catch (e) {}

        const response = await fetch(
            `https://api.github.com/repos/${AppState.githubUser}/${AppState.githubRepo}/contents/data.json`,
            {
                method: 'PUT',
                headers: {
                    Authorization: `token ${AppState.githubToken}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    message,
                    content,
                    ...(sha && { sha })
                })
            }
        );

        if (response.ok) {
            alert('✅ تم حفظ البيانات على GitHub بنجاح');
        }
    } catch (error) {
        alert('❌ خطأ في حفظ البيانات على GitHub: ' + error.message);
    }
}

// ===== Products Management =====
function renderProducts(filter = {}) {
    const container = document.getElementById('products-container');
    let filtered = [...AppState.products];

    // Search filter
    const searchInput = document.getElementById('search');
    if (searchInput && searchInput.value) {
        filtered = filtered.filter(p => 
            p.name.includes(searchInput.value) || 
            p.description.includes(searchInput.value)
        );
    }

    // Category filter
    const categorySelect = document.getElementById('category-filter');
    if (categorySelect && categorySelect.value) {
        filtered = filtered.filter(p => p.category === categorySelect.value);
    }

    container.innerHTML = filtered.map(product => `
        <div class="product-card">
            <img src="${product.image}" alt="${product.name}" class="product-image" 
                 onerror="this.src='https://via.placeholder.com/300x250/d4af37/ffffff?text=${product.name}'">
            <div class="product-info">
                <div class="product-category">${getCategoryName(product.category)}</div>
                <h3 class="product-name">${product.name}</h3>
                <p class="product-desc">${product.description}</p>
                <div class="product-price">${product.price} ر.س</div>
                <div class="product-footer">
                    <button class="btn btn-primary btn-sm" onclick="addToCart(${product.id})">
                        <i class="fas fa-shopping-cart"></i> أضف للسلة
                    </button>
                    ${product.stock <= 0 ? '<span style="color: red; text-align: center; flex: 1;">غير متوفر</span>' : `<span style="color: #666; text-align: center; flex: 1;">متوفر: ${product.stock}</span>`}
                </div>
            </div>
        </div>
    `).join('');
}

function getCategoryName(category) {
    const names = {
        'skincare': '💆 العناية بالبشرة',
        'makeup': '💄 الماكياج',
        'perfume': '🌸 العطور'
    };
    return names[category] || category;
}

// ===== Cart Management =====
function addToCart(productId) {
    const product = AppState.products.find(p => p.id === productId);
    if (!product || product.stock <= 0) {
        alert('عذراً، المنتج غير متوفر');
        return;
    }

    const existingItem = AppState.cart.find(item => item.id === productId);
    if (existingItem) {
        existingItem.quantity++;
    } else {
        AppState.cart.push({ ...product, quantity: 1 });
    }

    updateCartUI();
    showNotification('✅ تم إضافة المنتج للسلة');
}

function updateCartUI() {
    const cartCount = document.getElementById('cart-count');
    cartCount.textContent = AppState.cart.reduce((sum, item) => sum + item.quantity, 0);
    renderCartItems();
}

function renderCartItems() {
    const container = document.getElementById('cart-items');
    if (AppState.cart.length === 0) {
        container.innerHTML = '<div class="empty-state"><p>السلة فارغة</p></div>';
        return;
    }

    let total = 0;
    container.innerHTML = AppState.cart.map(item => {
        const itemTotal = item.price * item.quantity;
        total += itemTotal;
        return `
            <div class="cart-item">
                <div class="cart-item-info">
                    <div class="cart-item-name">${item.name}</div>
                    <div class="cart-item-price">${itemTotal} ر.س</div>
                </div>
                <div class="cart-item-controls">
                    <button class="quantity-btn" onclick="updateQuantity(${item.id}, -1)">−</button>
                    <span style="min-width: 30px; text-align: center;">${item.quantity}</span>
                    <button class="quantity-btn" onclick="updateQuantity(${item.id}, 1)">+</button>
                    <button class="remove-btn" onclick="removeFromCart(${item.id})">حذف</button>
                </div>
            </div>
        `;
    }).join('');

    document.getElementById('cart-total').textContent = `${total} ر.س`;
}

function updateQuantity(productId, change) {
    const item = AppState.cart.find(i => i.id === productId);
    if (item) {
        item.quantity += change;
        if (item.quantity <= 0) {
            removeFromCart(productId);
        } else {
            updateCartUI();
        }
    }
}

function removeFromCart(productId) {
    AppState.cart = AppState.cart.filter(item => item.id !== productId);
    updateCartUI();
}

function toggleCart() {
    const modal = document.getElementById('cart-modal');
    modal.classList.toggle('hidden');
}

// ===== Checkout =====
function proceedToCheckout() {
    if (AppState.cart.length === 0) {
        alert('السلة فارغة');
        return;
    }

    const total = AppState.cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    document.getElementById('order-total').textContent = `${total} ر.س`;
    
    document.getElementById('cart-modal').classList.add('hidden');
    document.getElementById('checkout-modal').classList.remove('hidden');
}

function closeCheckout() {
    document.getElementById('checkout-modal').classList.add('hidden');
}

// ===== Order Processing =====
document.addEventListener('DOMContentLoaded', function() {
    const checkoutForm = document.getElementById('checkout-form');
    if (checkoutForm) {
        checkoutForm.addEventListener('submit', async function(e) {
            e.preventDefault();
            
            const order = {
                id: 'ORD-' + Date.now(),
                date: new Date().toLocaleString('ar-EG'),
                customer: {
                    name: document.getElementById('customer-name').value,
                    email: document.getElementById('customer-email').value,
                    phone: document.getElementById('customer-phone').value,
                    address: document.getElementById('customer-address').value
                },
                items: AppState.cart,
                total: AppState.cart.reduce((sum, item) => sum + (item.price * item.quantity), 0),
                paymentMethod: document.getElementById('payment-method').value,
                status: 'pending'
            };

            AppState.orders.push(order);
            
            // Add/Update customer in CRM
            let customer = AppState.customers.find(c => c.email === order.customer.email);
            if (customer) {
                customer.orders = (customer.orders || 0) + 1;
                customer.totalSpent = (customer.totalSpent || 0) + order.total;
                customer.lastOrderDate = order.date;
            } else {
                AppState.customers.push({
                    ...order.customer,
                    orders: 1,
                    totalSpent: order.total,
                    registeredDate: order.date,
                    lastOrderDate: order.date
                });
            }

            // Update product stock
            AppState.cart.forEach(item => {
                const product = AppState.products.find(p => p.id === item.id);
                if (product) product.stock -= item.quantity;
            });

            saveToLocalStorage();

            // Send notifications
            await sendWhatsAppNotification(order);
            await sendEmailNotification(order);
            await saveToGitHub();

            // Clear cart
            AppState.cart = [];
            updateCartUI();
            closeCheckout();

            alert('✅ تم تأكيد طلبك بنجاح!\nرقم الطلب: ' + order.id);
            
            // Reset form
            checkoutForm.reset();
        });
    }

    // Setup search and filter
    const searchInput = document.getElementById('search');
    const categoryFilter = document.getElementById('category-filter');
    
    if (searchInput) searchInput.addEventListener('input', () => renderProducts());
    if (categoryFilter) categoryFilter.addEventListener('change', () => renderProducts());

    // Cart button
    const cartBtn = document.getElementById('cart-btn');
    if (cartBtn) cartBtn.addEventListener('click', toggleCart);
});

// ===== Notifications =====
async function sendWhatsAppNotification(order) {
    try {
        // Using WhatsApp Business API (requires setup)
        const message = encodeURIComponent(`
🎉 شكراً لطلبك!
📦 رقم الطلب: ${order.id}
💰 الإجمالي: ${order.total} ر.س
📍 ${order.customer.address}

سيتم التواصل معك قريباً
        `);
        
        // Direct WhatsApp link (for now)
        const whatsappUrl = `https://wa.me/201151310805?text=${message}`;
        console.log('WhatsApp notification URL:', whatsappUrl);
        
    } catch (error) {
        console.error('WhatsApp error:', error);
    }
}

async function sendEmailNotification(order) {
    try {
        // Using EmailJS or similar service
        // This is a placeholder - implement with actual email service
        console.log('Email would be sent to:', order.customer.email);
        console.log('Order details:', order);
        
        // You can use FormSubmit, EmailJS, or other free email services
        const formData = new FormData();
        formData.append('email_to', order.customer.email);
        formData.append('order_id', order.id);
        formData.append('order_total', order.total);
        formData.append('customer_name', order.customer.name);
        
    } catch (error) {
        console.error('Email error:', error);
    }
}

function showNotification(message) {
    const notif = document.createElement('div');
    notif.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        background: #4caf50;
        color: white;
        padding: 15px 20px;
        border-radius: 8px;
        z-index: 9999;
        animation: slideUp 0.3s ease;
    `;
    notif.textContent = message;
    document.body.appendChild(notif);
    
    setTimeout(() => notif.remove(), 3000);
}

// ===== Orders Display =====
function displayOrders() {
    const container = document.getElementById('orders-container');
    if (!container) return;

    if (AppState.orders.length === 0) {
        container.innerHTML = '<div class="empty-state"><i class="fas fa-box"></i><p>لا توجد طلبات حتى الآن</p></div>';
        return;
    }

    container.innerHTML = AppState.orders.map(order => `
        <div class="order-card">
            <div class="order-header">
                <div>
                    <div class="order-id">الطلب: ${order.id}</div>
                    <small>${order.date}</small>
                </div>
                <span class="order-status status-${order.status}">${getStatusName(order.status)}</span>
            </div>
            <div class="order-items">
                ${order.items.map(item => `
                    <div class="order-item-row">
                        <span>${item.name}</span>
                        <span>${item.quantity} × ${item.price} = ${item.quantity * item.price} ر.س</span>
                    </div>
                `).join('')}
            </div>
            <div class="order-total">الإجمالي: ${order.total} ر.س</div>
            <p><strong>العميل:</strong> ${order.customer.name}</p>
            <p><strong>الهاتف:</strong> ${order.customer.phone}</p>
        </div>
    `).join('');
}

function getStatusName(status) {
    const names = {
        'pending': '⏳ قيد الانتظار',
        'processing': '🔄 قيد المعالجة',
        'completed': '✅ مكتمل',
        'cancelled': '❌ ملغي'
    };
    return names[status] || status;
}

// ===== CRM Display =====
function displayCustomerInfo() {
    const container = document.getElementById('customer-info');
    if (!container) return;

    if (AppState.customers.length === 0) {
        container.innerHTML = '<p>لا توجد بيانات عملاء</p>';
        return;
    }

    container.innerHTML = AppState.customers.map(customer => `
        <div class="crm-card" style="margin-bottom: 15px;">
            <p><strong>الاسم:</strong> ${customer.name}</p>
            <p><strong>البريد:</strong> ${customer.email}</p>
            <p><strong>الهاتف:</strong> ${customer.phone}</p>
            <p><strong>عدد الطلبات:</strong> ${customer.orders}</p>
            <p><strong>إجمالي المبيعات:</strong> ${customer.totalSpent} ر.س</p>
            <p><strong>تاريخ التسجيل:</strong> ${customer.registeredDate}</p>
        </div>
    `).join('');
}

// ===== Tab Navigation =====
function switchTab(tabName) {
    document.querySelectorAll('.tab-content').forEach(tab => {
        tab.classList.remove('active');
    });
    document.getElementById(tabName).classList.add('active');

    document.querySelectorAll('.menu-item').forEach(item => {
        item.classList.remove('active');
    });
    event.target.closest('.menu-item').classList.add('active');
}

function scrollTo(sectionId) {
    const section = document.getElementById(sectionId);
    if (section) {
        section.scrollIntoView({ behavior: 'smooth' });
    }
}

// ===== Setup Event Listeners =====
function setupEventListeners() {
    // Orders section toggle
    document.addEventListener('click', function(e) {
        if (e.target.matches('a[href="#orders"]')) {
            document.getElementById('orders-section').classList.remove('hidden');
            document.getElementById('crm-section').classList.add('hidden');
            displayOrders();
        }
        if (e.target.matches('a[href="#crm-section"]')) {
            document.getElementById('crm-section').classList.remove('hidden');
            document.getElementById('orders-section').classList.add('hidden');
            displayCustomerInfo();
        }
    });
}

// Initialize on page load
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initApp);
} else {
    initApp();
}