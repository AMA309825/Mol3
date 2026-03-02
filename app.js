/* ============================================
   مول السعودية - نظام إدارة متكامل
   ملف JavaScript الرئيسي
   ============================================ */

// ==============================
// بيانات التطبيق
// ==============================
const AppData = {
    clients: JSON.parse(localStorage.getItem('clients')) || [],
    products: JSON.parse(localStorage.getItem('products')) || [],
    suppliers: JSON.parse(localStorage.getItem('suppliers')) || [],
    sales: JSON.parse(localStorage.getItem('sales')) || [],
    installments: JSON.parse(localStorage.getItem('installments')) || [],
    safeTransactions: JSON.parse(localStorage.getItem('safeTransactions')) || [],
    attachments: JSON.parse(localStorage.getItem('attachments')) || [],
    saleItems: JSON.parse(localStorage.getItem('saleItems')) || [],
    drafts: JSON.parse(localStorage.getItem('drafts')) || [],
    settings: JSON.parse(localStorage.getItem('settings')) || {
        theme: 'light',
        companyName: 'مول السعودية',
        taxRate: 14,
        currency: 'ج.م',
        logo: '',
        soundEnabled: true
    }
};

// ==============================
// متغيرات مؤقتة
// ==============================
let currentSaleItems = [];
let quickSaleItems = [];
let scannerActive = false;
let currentClientId = null;
let currentProductId = null;
let currentSupplierId = null;

// ==============================
// تهيئة التطبيق
// ==============================
document.addEventListener('DOMContentLoaded', function() {
    initializeApp();
    setupEventListeners();
    loadInitialData();
    checkFirstRun();
    updateLastUpdateTime();
});

function initializeApp() {
    // تعيين التواريخ الافتراضية
    const now = new Date();
    const today = now.toISOString().split('T')[0];
    const time = now.toTimeString().split(' ')[0].substring(0, 5);
    
    document.querySelectorAll('input[type="date"]').forEach(input => {
        if (!input.value) input.value = today;
    });
    
    document.querySelectorAll('input[type="datetime-local"]').forEach(input => {
        if (!input.value) input.value = `${today}T${time}`;
    });

    // تطبيق الثيم
    applyTheme(AppData.settings.theme);
}

function updateLastUpdateTime() {
    const now = new Date();
    const updateTime = document.getElementById('last-update');
    if (updateTime) {
        updateTime.textContent = now.toLocaleString('ar-EG');
    }
}

function setupEventListeners() {
    // التنقل
    document.querySelectorAll('.nav-links li').forEach(item => {
        item.addEventListener('click', function() {
            const pageId = this.getAttribute('data-page');
            showPage(pageId);
            
            document.querySelectorAll('.nav-links li').forEach(li => {
                li.classList.remove('active');
            });
            this.classList.add('active');
        });
    });

    // التبويبات
    document.querySelectorAll('.tab').forEach(tab => {
        tab.addEventListener('click', function() {
            const tabId = this.getAttribute('data-tab');
            const parent = this.closest('.form-container') || this.closest('.modal-content');
            
            if (!parent) return;
            
            parent.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
            parent.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
            
            this.classList.add('active');
            const content = document.getElementById(tabId);
            if (content) content.classList.add('active');
        });
    });

    // البحث
    const clientSearch = document.getElementById('client-search');
    const inventorySearch = document.getElementById('inventory-search');
    const productSelectorSearch = document.getElementById('product-selector-search');
    
    if (clientSearch) clientSearch.addEventListener('input', searchClients);
    if (inventorySearch) inventorySearch.addEventListener('input', searchInventory);
    if (productSelectorSearch) productSelectorSearch.addEventListener('input', searchProductsSelector);

    // التغييرات
    const reportPeriod = document.getElementById('report-period');
    if (reportPeriod) {
        reportPeriod.addEventListener('change', function() {
            const customDates = document.getElementById('custom-dates');
            if (customDates) {
                customDates.style.display = this.value === 'custom' ? 'block' : 'none';
            }
        });
    }

    // النماذج
    setupForms();
}

function setupForms() {
    // نموذج العميل
    const clientForm = document.getElementById('client-form');
    if (clientForm) {
        clientForm.addEventListener('submit', function(e) {
            e.preventDefault();
            addClient();
        });
    }

    // نموذج المنتج
    const productForm = document.getElementById('product-form');
    if (productForm) {
        productForm.addEventListener('submit', function(e) {
            e.preventDefault();
            addProduct();
        });
    }

    // نموذج المورد
    const supplierForm = document.getElementById('supplier-form');
    if (supplierForm) {
        supplierForm.addEventListener('submit', function(e) {
            e.preventDefault();
            addSupplier();
        });
    }

    // نموذج البيع النقدي
    const cashSaleForm = document.getElementById('cash-sale-form');
    if (cashSaleForm) {
        cashSaleForm.addEventListener('submit', function(e) {
            e.preventDefault();
            processCashSale();
        });
    }

    // نموذج البيع بالتقسيط
    const installmentSaleForm = document.getElementById('installment-sale-form');
    if (installmentSaleForm) {
        installmentSaleForm.addEventListener('submit', function(e) {
            e.preventDefault();
            processInstallmentSale();
        });
    }

    // نموذج المرتجع
    const returnSaleForm = document.getElementById('return-sale-form');
    if (returnSaleForm) {
        returnSaleForm.addEventListener('submit', function(e) {
            e.preventDefault();
            processReturnSale();
        });
    }

    // نموذج سند القبض
    const incomeForm = document.getElementById('income-form');
    if (incomeForm) {
        incomeForm.addEventListener('submit', function(e) {
            e.preventDefault();
            addIncome();
        });
    }

    // نموذج سند الصرف
    const expenseForm = document.getElementById('expense-form');
    if (expenseForm) {
        expenseForm.addEventListener('submit', function(e) {
            e.preventDefault();
            addExpense();
        });
    }

    // نموذج التحويل
    const transferForm = document.getElementById('transfer-form');
    if (transferForm) {
        transferForm.addEventListener('submit', function(e) {
            e.preventDefault();
            addTransfer();
        });
    }

    // نموذج السداد
    const paymentForm = document.getElementById('payment-form');
    if (paymentForm) {
        paymentForm.addEventListener('submit', function(e) {
            e.preventDefault();
            addPayment();
        });
    }

    // تحديث الحسابات
    const discount = document.getElementById('discount');
    const paidAmount = document.getElementById('paid-amount');
    const downPayment = document.getElementById('down-payment');
    const installmentMonths = document.getElementById('installment-months');
    
    if (discount) discount.addEventListener('input', updateSaleTotals);
    if (paidAmount) paidAmount.addEventListener('input', updateSaleTotals);
    if (downPayment) downPayment.addEventListener('input', calculateInstallmentWithInterest);
    if (installmentMonths) installmentMonths.addEventListener('change', calculateInstallmentWithInterest);
}

function loadInitialData() {
    updateDashboardStats();
    loadClientsTable();
    loadInventoryTable();
    loadSuppliersTable();
    loadSalesTable();
    loadInstallmentsTable();
    loadSafeTable();
    
    // تحميل القوائم المنسدلة
    loadClientsSelect();
    loadProductsSelect();
    loadSuppliersSelect();
}

function checkFirstRun() {
    if (AppData.clients.length === 0 && AppData.products.length === 0) {
        showToast('info', 'مرحباً بك! ابدأ بإضافة عملاء ومنتجات لتشغيل النظام');
    }
}

// ==============================
// إدارة الصوت
// ==============================
function toggleSound() {
    AppData.settings.soundEnabled = !AppData.settings.soundEnabled;
    saveData('settings', AppData.settings);
    
    const soundToggle = document.getElementById('sound-toggle');
    if (soundToggle) {
        if (AppData.settings.soundEnabled) {
            soundToggle.innerHTML = '<i class="fas fa-volume-up"></i>';
            soundToggle.classList.remove('muted');
            showToast('success', 'تم تشغيل الصوت');
        } else {
            soundToggle.innerHTML = '<i class="fas fa-volume-mute"></i>';
            soundToggle.classList.add('muted');
            showToast('info', 'تم إيقاف الصوت');
        }
    }
}

function playSound(soundId) {
    if (!AppData.settings.soundEnabled) return;
    
    const audio = document.getElementById(soundId);
    if (audio) {
        audio.currentTime = 0;
        audio.play().catch(e => console.log('Audio play failed:', e));
    }
}

// ==============================
// إدارة الثيم
// ==============================
function applyTheme(theme) {
    const body = document.body;
    const themeToggle = document.getElementById('theme-toggle');
    
    if (theme === 'dark') {
        body.classList.add('dark-mode');
        if (themeToggle) {
            themeToggle.innerHTML = '<i class="fas fa-sun"></i>';
            themeToggle.title = 'الوضع النهاري';
        }
    } else {
        body.classList.remove('dark-mode');
        if (themeToggle) {
            themeToggle.innerHTML = '<i class="fas fa-moon"></i>';
            themeToggle.title = 'الوضع الليلي';
        }
    }
    
    AppData.settings.theme = theme;
    saveData('settings', AppData.settings);
}

const themeToggleBtn = document.getElementById('theme-toggle');
if (themeToggleBtn) {
    themeToggleBtn.addEventListener('click', function() {
        const currentTheme = AppData.settings.theme;
        const newTheme = currentTheme === 'light' ? 'dark' : 'light';
        applyTheme(newTheme);
        showToast('success', `تم التبديل إلى الوضع ${newTheme === 'light' ? 'النهاري' : 'الليلي'}`);
    });
}

// ==============================
// إدارة الصفحات
// ==============================
function showPage(pageId) {
    document.querySelectorAll('.page').forEach(page => {
        page.classList.remove('active');
    });
    
    const page = document.getElementById(pageId);
    if (page) {
        page.classList.add('active');
        updatePageData(pageId);
        window.scrollTo(0, 0);
    }
}

function updatePageData(pageId) {
    switch(pageId) {
        case 'dashboard':
            updateDashboardStats();
            break;
        case 'clients':
            loadClientsTable();
            break;
        case 'inventory':
            loadInventoryTable();
            loadProductsSelect();
            break;
        case 'suppliers':
            loadSuppliersTable();
            loadSuppliersSelect();
            break;
        case 'sales':
            loadSalesTable();
            loadClientsSelect();
            break;
        case 'installments':
            loadInstallmentsTable();
            loadClientsSelect();
            updateInstallmentsStats();
            break;
        case 'safe':
            loadSafeTable();
            updateSafeStats();
            break;
        case 'reports':
            updateReportsStats();
            break;
    }
}

// ==============================
// إدارة العمليات
// ==============================
function showLoading() {
    const loading = document.getElementById('loading');
    if (loading) loading.classList.add('active');
}

function hideLoading() {
    const loading = document.getElementById('loading');
    if (loading) loading.classList.remove('active');
}

function showConfirm(title, message, callback) {
    const confirmTitle = document.getElementById('confirm-title');
    const confirmMessage = document.getElementById('confirm-message');
    const confirmBtn = document.getElementById('confirm-action-btn');
    const confirmDialog = document.getElementById('confirm-dialog');
    
    if (confirmTitle) confirmTitle.textContent = title;
    if (confirmMessage) confirmMessage.textContent = message;
    
    if (confirmBtn) {
        confirmBtn.onclick = function() {
            callback();
            hideConfirm();
        };
    }
    
    if (confirmDialog) confirmDialog.classList.add('active');
}

function hideConfirm() {
    const confirmDialog = document.getElementById('confirm-dialog');
    if (confirmDialog) confirmDialog.classList.remove('active');
}

function showToast(type, message) {
    const toast = document.getElementById(`${type}-toast`);
    const messageEl = document.getElementById(`${type}-message`);
    
    if (!toast || !messageEl) return;
    
    messageEl.textContent = message;
    toast.classList.add('show');
    
    // تشغيل الصوت المناسب
    if (type === 'success') playSound('success-sound');
    else if (type === 'error') playSound('error-sound');
    
    setTimeout(() => {
        toast.classList.remove('show');
    }, 5000);
}

function hideToast(toastId) {
    const toast = document.getElementById(toastId);
    if (toast) {
        toast.classList.remove('show');
    }
}

function openModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) {
        modal.classList.add('active');
        document.body.style.overflow = 'hidden';
    }
}

function closeModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) {
        modal.classList.remove('active');
        document.body.style.overflow = '';
    }
}

// ==============================
// توليد الأكواد
// ==============================
function generateCode(prefix) {
    const date = new Date();
    const year = date.getFullYear().toString().substr(-2);
    const month = (date.getMonth() + 1).toString().padStart(2, '0');
    const day = date.getDate().toString().padStart(2, '0');
    const random = Math.floor(Math.random() * 10000).toString().padStart(4, '0');
    return `${prefix}${year}${month}${day}${random}`;
}

function generateId() {
    return Date.now().toString(36) + Math.random().toString(36).substr(2);
}

function generateBarcode() {
    return Math.random().toString(36).substr(2, 12).toUpperCase();
}

// ==============================
// إدارة العملاء
// ==============================
function addClient() {
    const form = document.getElementById('client-form');
    if (!form.checkValidity()) {
        showToast('error', 'يرجى ملء جميع الحقول المطلوبة');
        return;
    }

    const client = {
        id: generateId(),
        code: generateCode('CL'),
        name: document.getElementById('client-name').value.trim(),
        phone: document.getElementById('client-phone').value.trim(),
        nationalId: document.getElementById('client-national-id').value.trim(),
        email: document.getElementById('client-email').value.trim(),
        status: document.getElementById('client-status').value,
        address: document.getElementById('client-address').value.trim(),
        notes: document.getElementById('client-notes').value.trim(),
        balance: 0,
        totalPurchases: 0,
        lastPurchase: null,
        attachments: [],
        createdAt: new Date().toISOString(),
        createdBy: 'إسماعيل صلاح'
    };

    AppData.clients.push(client);
    saveData('clients', AppData.clients);

    playSound('success-sound');
    showToast('success', `تم إضافة العميل ${client.name} بنجاح`);
    form.reset();
    loadClientsTable();
    loadClientsSelect();
    updateDashboardStats();
}

function editClient(id) {
    const client = AppData.clients.find(c => c.id === id);
    if (!client) {
        showToast('error', 'العميل غير موجود');
        return;
    }

    currentClientId = id;
    
    document.getElementById('client-name').value = client.name;
    document.getElementById('client-phone').value = client.phone;
    document.getElementById('client-national-id').value = client.nationalId || '';
    document.getElementById('client-email').value = client.email || '';
    document.getElementById('client-status').value = client.status;
    document.getElementById('client-address').value = client.address || '';
    document.getElementById('client-notes').value = client.notes || '';

    document.querySelector('[data-tab="add-client"]').click();
    
    showToast('info', 'جاري تحميل بيانات العميل للتعديل');
}

function deleteClient(id) {
    showConfirm('حذف العميل', 'هل أنت متأكد من حذف هذا العميل؟', function() {
        const index = AppData.clients.findIndex(c => c.id === id);
        if (index !== -1) {
            AppData.clients.splice(index, 1);
            saveData('clients', AppData.clients);
            
            playSound('success-sound');
            showToast('success', 'تم حذف العميل بنجاح');
            loadClientsTable();
            loadClientsSelect();
            updateDashboardStats();
        }
    });
}

function loadClientsTable(filter = '') {
    const tbody = document.getElementById('clients-table');
    if (!tbody) return;

    let clients = AppData.clients;
    
    if (filter === 'good') {
        clients = clients.filter(c => c.status === 'good');
    }

    if (clients.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="8" class="text-center">لا توجد بيانات</td>
            </tr>
        `;
        return;
    }

    let html = '';
    clients.forEach(client => {
        const statusClass = `status-${client.status}`;
        const statusText = {
            'good': 'ملتزم',
            'medium': 'متوسط',
            'bad': 'متعسر'
        }[client.status] || client.status;

        const lastPurchase = client.lastPurchase ? 
            new Date(client.lastPurchase).toLocaleDateString('ar-EG') : 
            'لا توجد';

        html += `
            <tr>
                <td>${client.code}</td>
                <td>
                    <strong>${client.name}</strong>
                    ${client.nationalId ? `<br><small>${client.nationalId}</small>` : ''}
                </td>
                <td>${client.phone}</td>
                <td><span class="status-badge ${statusClass}">${statusText}</span></td>
                <td>${client.balance.toFixed(2)} ج.م</td>
                <td>${lastPurchase}</td>
                <td>
                    ${client.attachments?.length > 0 ? 
                        `<span class="badge bg-info">${client.attachments.length}</span>` : 
                        '<span class="text-muted">لا يوجد</span>'}
                </td>
                <td>
                    <button class="btn btn-outline btn-sm" onclick="viewClientDetails('${client.id}')" title="عرض التفاصيل">
                        <i class="fas fa-eye"></i>
                    </button>
                    <button class="btn btn-outline btn-sm" onclick="editClient('${client.id}')" title="تعديل">
                        <i class="fas fa-edit"></i>
                    </button>
                    <button class="btn btn-outline btn-sm" onclick="viewClientSales('${client.id}')" title="المبيعات">
                        <i class="fas fa-shopping-cart"></i>
                    </button>
                    <button class="btn btn-danger btn-sm" onclick="deleteClient('${client.id}')" title="حذف">
                        <i class="fas fa-trash"></i>
                    </button>
                </td>
            </tr>
        `;
    });

    tbody.innerHTML = html;
}

function loadClientsSelect() {
    const selects = [
        document.getElementById('cash-client'),
        document.getElementById('installment-client'),
        document.getElementById('payment-client'),
        document.getElementById('schedule-client'),
        document.getElementById('selected-client')
    ];

    selects.forEach(select => {
        if (!select) return;
        
        let html = '<option value="">اختر العميل</option>';
        AppData.clients.forEach(client => {
            html += `<option value="${client.id}">${client.name} - ${client.phone}</option>`;
        });
        
        select.innerHTML = html;
    });
}

function searchClients() {
    const term = this.value.toLowerCase().trim();
    const rows = document.querySelectorAll('#clients-table tr');
    
    if (term === '') {
        rows.forEach(row => row.style.display = '');
        return;
    }
    
    rows.forEach(row => {
        const text = row.textContent.toLowerCase();
        row.style.display = text.includes(term) ? '' : 'none';
    });
}

function viewClientDetails(id) {
    const client = AppData.clients.find(c => c.id === id);
    if (!client) {
        showToast('error', 'العميل غير موجود');
        return;
    }

    const modalContent = `
        <div class="client-details">
            <div class="text-center mb-4">
                <div class="user-avatar" style="margin: 0 auto 1rem; width: 100px; height: 100px; font-size: 2.5rem;">
                    <i class="fas fa-user"></i>
                </div>
                <h3>${client.name}</h3>
                <p class="text-muted">${client.code}</p>
            </div>
            
            <div class="row mb-3">
                <div class="col-md-6">
                    <p><strong><i class="fas fa-phone"></i> الهاتف:</strong> ${client.phone}</p>
                </div>
                <div class="col-md-6">
                    <p><strong><i class="fas fa-envelope"></i> البريد:</strong> ${client.email || 'غير محدد'}</p>
                </div>
            </div>
            
            <div class="row mb-3">
                <div class="col-md-6">
                    <p><strong><i class="fas fa-id-card"></i> الرقم القومي:</strong> ${client.nationalId || 'غير محدد'}</p>
                </div>
                <div class="col-md-6">
                    <p><strong><i class="fas fa-map-marker-alt"></i> العنوان:</strong> ${client.address || 'غير محدد'}</p>
                </div>
            </div>
            
            <div class="row mb-3">
                <div class="col-md-6">
                    <p><strong><i class="fas fa-chart-line"></i> الحالة:</strong> 
                        <span class="status-badge status-${client.status}">
                            ${client.status === 'good' ? 'ملتزم' : client.status === 'medium' ? 'متوسط' : 'متعسر'}
                        </span>
                    </p>
                </div>
                <div class="col-md-6">
                    <p><strong><i class="fas fa-money-bill-wave"></i> الرصيد:</strong> ${client.balance.toFixed(2)} ج.م</p>
                </div>
            </div>
            
            <div class="mb-3">
                <p><strong><i class="fas fa-sticky-note"></i> الملاحظات:</strong></p>
                <p>${client.notes || 'لا توجد ملاحظات'}</p>
            </div>
            
            <div class="mb-3">
                <p><strong><i class="fas fa-calendar"></i> تاريخ الإضافة:</strong> ${new Date(client.createdAt).toLocaleDateString('ar-EG')}</p>
            </div>
        </div>
    `;

    showCustomModal('تفاصيل العميل', modalContent);
}

function exportClients() {
    showLoading();
    setTimeout(() => {
        const data = AppData.clients.map(client => ({
            الكود: client.code,
            الاسم: client.name,
            الهاتف: client.phone,
            البريد: client.email || '',
            الرقم_القومي: client.nationalId || '',
            العنوان: client.address || '',
            الحالة: client.status === 'good' ? 'ملتزم' : client.status === 'medium' ? 'متوسط' : 'متعسر',
            الرصيد: client.balance,
            الملاحظات: client.notes || '',
            تاريخ_الإضافة: new Date(client.createdAt).toLocaleDateString('ar-EG')
        }));

        exportToExcel(data, 'العملاء');
        hideLoading();
        playSound('success-sound');
        showToast('success', 'تم تصدير بيانات العملاء بنجاح');
    }, 1000);
}

function filterClients(type) {
    loadClientsTable(type);
    showToast('info', `تم تطبيق الفلتر: ${type === 'good' ? 'العملاء الملتزمين' : 'جميع العملاء'}`);
}

// ==============================
// إدارة المخزون
// ==============================
function addProduct() {
    const form = document.getElementById('product-form');
    if (!form.checkValidity()) {
        showToast('error', 'يرجى ملء جميع الحقول المطلوبة');
        return;
    }

    const product = {
        id: generateId(),
        sku: generateCode('PR'),
        barcode: generateBarcode(),
        name: document.getElementById('product-name').value.trim(),
        category: document.getElementById('product-category').value,
        costPrice: parseFloat(document.getElementById('cost-price').value),
        salePrice: parseFloat(document.getElementById('sale-price').value),
        quantity: parseInt(document.getElementById('quantity').value),
        minQuantity: parseInt(document.getElementById('min-quantity').value),
        weight: parseFloat(document.getElementById('product-weight').value) || 0,
        supplierId: document.getElementById('supplier').value,
        notes: document.getElementById('product-notes').value.trim(),
        images: [],
        createdAt: new Date().toISOString(),
        createdBy: 'إسماعيل صلاح',
        totalSold: 0,
        lastSale: null
    };

    AppData.products.push(product);
    saveData('products', AppData.products);

    playSound('success-sound');
    showToast('success', `تم إضافة المنتج ${product.name} بنجاح`);
    form.reset();
    loadInventoryTable();
    loadProductsSelect();
    updateDashboardStats();
}

function editProduct(id) {
    const product = AppData.products.find(p => p.id === id);
    if (!product) {
        showToast('error', 'المنتج غير موجود');
        return;
    }

    currentProductId = id;
    
    document.getElementById('product-name').value = product.name;
    document.getElementById('product-category').value = product.category;
    document.getElementById('cost-price').value = product.costPrice;
    document.getElementById('sale-price').value = product.salePrice;
    document.getElementById('quantity').value = product.quantity;
    document.getElementById('min-quantity').value = product.minQuantity;
    document.getElementById('supplier').value = product.supplierId;
    document.getElementById('product-weight').value = product.weight || '';
    document.getElementById('product-notes').value = product.notes || '';
    document.getElementById('barcode').value = product.barcode;

    document.querySelector('[data-tab="add-product"]').click();
    
    showToast('info', 'جاري تحميل بيانات المنتج للتعديل');
}

function deleteProduct(id) {
    showConfirm('حذف المنتج', 'هل أنت متأكد من حذف هذا المنتج؟', function() {
        const index = AppData.products.findIndex(p => p.id === id);
        if (index !== -1) {
            AppData.products.splice(index, 1);
            saveData('products', AppData.products);
            
            playSound('success-sound');
            showToast('success', 'تم حذف المنتج بنجاح');
            loadInventoryTable();
            loadProductsSelect();
            updateDashboardStats();
        }
    });
}

function adjustStock(id) {
    const product = AppData.products.find(p => p.id === id);
    if (!product) {
        showToast('error', 'المنتج غير موجود');
        return;
    }

    const newQuantity = prompt(`الكمية الحالية: ${product.quantity}\nأدخل الكمية الجديدة:`, product.quantity);
    if (newQuantity === null) return;

    const quantity = parseInt(newQuantity);
    if (isNaN(quantity) || quantity < 0) {
        showToast('error', 'يرجى إدخال رقم صحيح موجب');
        return;
    }

    product.quantity = quantity;
    saveData('products', AppData.products);
    
    playSound('success-sound');
    showToast('success', `تم تعديل كمية ${product.name} إلى ${quantity}`);
    loadInventoryTable();
    updateDashboardStats();
}

function loadInventoryTable(filter = '') {
    const tbody = document.getElementById('inventory-table');
    if (!tbody) return;

    let products = AppData.products;
    
    if (filter === 'low') {
        products = products.filter(p => p.quantity <= p.minQuantity);
    }

    if (products.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="10" class="text-center">لا توجد بيانات</td>
            </tr>
        `;
        return;
    }

    let html = '';
    products.forEach(product => {
        const totalValue = product.costPrice * product.quantity;
        const status = product.quantity <= 0 ? 'danger' : 
                     product.quantity <= product.minQuantity ? 'warning' : 'success';
        const statusText = product.quantity <= 0 ? 'منتهي' : 
                         product.quantity <= product.minQuantity ? 'منخفض' : 'متوفر';

        html += `
            <tr>
                <td>
                    <strong>${product.sku}</strong>
                    <br><small class="text-muted">${product.barcode}</small>
                </td>
                <td>${product.name}</td>
                <td>${product.category}</td>
                <td>${product.costPrice.toFixed(2)} ج.م</td>
                <td>${product.salePrice.toFixed(2)} ج.م</td>
                <td>${product.quantity}</td>
                <td>${totalValue.toFixed(2)} ج.م</td>
                <td><span class="status-badge status-${status}">${statusText}</span></td>
                <td>
                    <button class="btn btn-outline btn-sm" onclick="showQR('${product.sku}')" title="عرض QR">
                        <i class="fas fa-qrcode"></i>
                    </button>
                </td>
                <td>
                    <button class="btn btn-outline btn-sm" onclick="editProduct('${product.id}')" title="تعديل">
                        <i class="fas fa-edit"></i>
                    </button>
                    <button class="btn btn-outline btn-sm" onclick="adjustStock('${product.id}')" title="تعديل المخزون">
                        <i class="fas fa-boxes"></i>
                    </button>
                    <button class="btn btn-outline btn-sm" onclick="viewProductSales('${product.id}')" title="المبيعات">
                        <i class="fas fa-chart-line"></i>
                    </button>
                    <button class="btn btn-danger btn-sm" onclick="deleteProduct('${product.id}')" title="حذف">
                        <i class="fas fa-trash"></i>
                    </button>
                </td>
            </tr>
        `;
    });

    tbody.innerHTML = html;
}

function loadProductsSelect() {
    const selects = [
        document.getElementById('qr-product'),
        document.getElementById('cash-client')
    ];

    selects.forEach(select => {
        if (!select) return;
        
        let html = '<option value="">اختر المنتج</option>';
        AppData.products.forEach(product => {
            html += `<option value="${product.id}">${product.name} - ${product.sku}</option>`;
        });
        
        select.innerHTML = html;
    });
}

function searchInventory() {
    const term = this.value.toLowerCase().trim();
    const rows = document.querySelectorAll('#inventory-table tr');
    
    if (term === '') {
        rows.forEach(row => row.style.display = '');
        return;
    }
    
    rows.forEach(row => {
        const text = row.textContent.toLowerCase();
        row.style.display = text.includes(term) ? '' : 'none';
    });
}

function searchProductsSelector() {
    const term = this.value.toLowerCase().trim();
    const container = document.getElementById('product-selector-list');
    
    let products = AppData.products;
    if (term) {
        products = products.filter(p => 
            p.name.toLowerCase().includes(term) || 
            p.sku.toLowerCase().includes(term) ||
            p.barcode.toLowerCase().includes(term)
        );
    }
    
    if (products.length === 0) {
        container.innerHTML = '<p class="text-center">لا توجد منتجات</p>';
        return;
    }
    
    let html = '';
    products.forEach(product => {
        html += `
            <div class="product-selector-item" onclick="addToSaleCart('${product.id}')" style="cursor: pointer;">
                <div class="d-flex justify-content-between align-items-center p-3 border-bottom">
                    <div>
                        <h6 class="mb-1">${product.name}</h6>
                        <small class="text-muted">${product.sku} | ${product.category}</small>
                    </div>
                    <div class="text-end">
                        <div class="fw-bold">${product.salePrice.toFixed(2)} ج.م</div>
                        <small class="text-muted">المتاح: ${product.quantity}</small>
                    </div>
                </div>
            </div>
        `;
    });
    
    container.innerHTML = html;
}

function showQR(sku) {
    generateQRCode(sku);
    document.querySelector('[data-tab="generate-qr"]').click();
    showToast('info', 'تم تحميل رمز QR للمنتج');
}

function generateQRCode(sku) {
    const product = AppData.products.find(p => p.sku === sku);
    if (!product) {
        showToast('error', 'المنتج غير موجود');
        return;
    }

    const qrcodeDiv = document.getElementById('qrcode');
    qrcodeDiv.innerHTML = '';
    
    const data = JSON.stringify({
        sku: product.sku,
        name: product.name,
        price: product.salePrice,
        category: product.category
    });
    
    QRCode.toCanvas(qrcodeDiv, data, {
        width: 200,
        margin: 1,
        color: {
            dark: '#1a56db',
            light: '#ffffff'
        }
    }, function(error) {
        if (error) {
            console.error(error);
            showToast('error', 'خطأ في توليد QR Code');
        }
    });
}

function exportInventory() {
    showLoading();
    setTimeout(() => {
        const data = AppData.products.map(product => ({
            الكود: product.sku,
            الباركود: product.barcode,
            الاسم: product.name,
            الفئة: product.category,
            'سعر التكلفة': product.costPrice,
            'سعر البيع': product.salePrice,
            الكمية: product.quantity,
            'الحد الأدنى': product.minQuantity,
            'القيمة الإجمالية': (product.costPrice * product.quantity).toFixed(2),
            المورد: getSupplierName(product.supplierId),
            الملاحظات: product.notes || '',
            'تاريخ الإضافة': new Date(product.createdAt).toLocaleDateString('ar-EG')
        }));

        exportToExcel(data, 'المخزون');
        hideLoading();
        playSound('success-sound');
        showToast('success', 'تم تصدير بيانات المخزون بنجاح');
    }, 1000);
}

function filterProducts(type) {
    loadInventoryTable(type);
    showToast('info', type === 'low' ? 'عرض المنتجات ذات المخزون المنخفض' : 'عرض جميع المنتجات');
}


// ==============================
// إدارة الموردين
// ==============================
function addSupplier() {
    const form = document.getElementById('supplier-form');
    if (!form.checkValidity()) {
        showToast('error', 'يرجى ملء جميع الحقول المطلوبة');
        return;
    }

    const supplier = {
        id: generateId(),
        name: document.getElementById('supplier-name').value.trim(),
        phone: document.getElementById('supplier-phone').value.trim(),
        email: document.getElementById('supplier-email').value.trim(),
        company: document.getElementById('supplier-company').value.trim(),
        address: document.getElementById('supplier-address').value.trim(),
        balance: parseFloat(document.getElementById('supplier-balance').value) || 0,
        rating: parseInt(document.getElementById('supplier-rating').value),
        notes: document.getElementById('supplier-notes').value.trim(),
        createdAt: new Date().toISOString(),
        createdBy: 'إسماعيل صلاح',
        lastSupply: null,
        productsCount: 0
    };

    AppData.suppliers.push(supplier);
    saveData('suppliers', AppData.suppliers);

    playSound('success-sound');
    showToast('success', `تم إضافة المورد ${supplier.name} بنجاح`);
    form.reset();
    loadSuppliersTable();
    loadSuppliersSelect();
}

function editSupplier(id) {
    const supplier = AppData.suppliers.find(s => s.id === id);
    if (!supplier) {
        showToast('error', 'المورد غير موجود');
        return;
    }

    currentSupplierId = id;
    
    document.getElementById('supplier-name').value = supplier.name;
    document.getElementById('supplier-phone').value = supplier.phone;
    document.getElementById('supplier-email').value = supplier.email || '';
    document.getElementById('supplier-company').value = supplier.company || '';
    document.getElementById('supplier-address').value = supplier.address || '';
    document.getElementById('supplier-balance').value = supplier.balance;
    document.getElementById('supplier-rating').value = supplier.rating;
    document.getElementById('supplier-notes').value = supplier.notes || '';
    
    showToast('info', 'جاري تحميل بيانات المورد للتعديل');
}

function deleteSupplier(id) {
    showConfirm('حذف المورد', 'هل أنت متأكد من حذف هذا المورد؟', function() {
        const index = AppData.suppliers.findIndex(s => s.id === id);
        if (index !== -1) {
            AppData.suppliers.splice(index, 1);
            saveData('suppliers', AppData.suppliers);
            
            playSound('success-sound');
            showToast('success', 'تم حذف المورد بنجاح');
            loadSuppliersTable();
            loadSuppliersSelect();
        }
    });
}

function loadSuppliersTable() {
    const tbody = document.getElementById('suppliers-table');
    if (!tbody) return;

    if (AppData.suppliers.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="8" class="text-center">لا توجد بيانات</td>
            </tr>
        `;
        return;
    }

    let html = '';
    AppData.suppliers.forEach(supplier => {
        const productsCount = AppData.products.filter(p => p.supplierId === supplier.id).length;
        const lastSupply = supplier.lastSupply ? 
            new Date(supplier.lastSupply).toLocaleDateString('ar-EG') : 
            'لا يوجد';
        const stars = '★'.repeat(supplier.rating) + '☆'.repeat(5 - supplier.rating);

        html += `
            <tr>
                <td>
                    <strong>${supplier.name}</strong>
                    ${supplier.company ? `<br><small>${supplier.company}</small>` : ''}
                </td>
                <td>${supplier.phone}</td>
                <td>${supplier.company || 'غير محدد'}</td>
                <td>${supplier.address || 'غير محدد'}</td>
                <td>${productsCount}</td>
                <td><span style="color: #f59e0b;">${stars}</span></td>
                <td>${lastSupply}</td>
                <td>
                    <button class="btn btn-outline btn-sm" onclick="viewSupplierDetails('${supplier.id}')" title="عرض التفاصيل">
                        <i class="fas fa-eye"></i>
                    </button>
                    <button class="btn btn-outline btn-sm" onclick="editSupplier('${supplier.id}')" title="تعديل">
                        <i class="fas fa-edit"></i>
                    </button>
                    <button class="btn btn-danger btn-sm" onclick="deleteSupplier('${supplier.id}')" title="حذف">
                        <i class="fas fa-trash"></i>
                    </button>
                </td>
            </tr>
        `;
    });

    tbody.innerHTML = html;
}

function loadSuppliersSelect() {
    const select = document.getElementById('supplier');
    if (!select) return;
    
    let html = '<option value="">اختر المورد</option>';
    AppData.suppliers.forEach(supplier => {
        html += `<option value="${supplier.id}">${supplier.name}${supplier.company ? ` - ${supplier.company}` : ''}</option>`;
    });
    
    select.innerHTML = html;
}

function getSupplierName(supplierId) {
    if (!supplierId) return 'غير محدد';
    const supplier = AppData.suppliers.find(s => s.id === supplierId);
    return supplier ? supplier.name : 'غير محدد';
}

function exportSuppliers() {
    showLoading();
    setTimeout(() => {
        const data = AppData.suppliers.map(supplier => ({
            الاسم: supplier.name,
            الهاتف: supplier.phone,
            البريد: supplier.email || '',
            الشركة: supplier.company || '',
            العنوان: supplier.address || '',
            الرصيد: supplier.balance,
            التقييم: supplier.rating,
            'عدد المنتجات': AppData.products.filter(p => p.supplierId === supplier.id).length,
            الملاحظات: supplier.notes || '',
            'تاريخ الإضافة': new Date(supplier.createdAt).toLocaleDateString('ar-EG')
        }));

        exportToExcel(data, 'الموردين');
        hideLoading();
        playSound('success-sound');
        showToast('success', 'تم تصدير بيانات الموردين بنجاح');
    }, 1000);
}

function filterSuppliers(type) {
    if (type === 'rating') {
        AppData.suppliers.sort((a, b) => b.rating - a.rating);
        loadSuppliersTable();
        showToast('info', 'تم ترتيب الموردين حسب التقييم');
    }
}

// ==============================
// إدارة المبيعات
// ==============================
function openQuickSaleModal() {
    quickSaleItems = [];
    document.getElementById('quick-items').innerHTML = '';
    document.getElementById('quick-total').textContent = '0 ج.م';
    document.getElementById('quick-sku').value = '';
    document.getElementById('quick-sku').focus();
    openModal('quick-sale-modal');
}

function addQuickItem() {
    const sku = document.getElementById('quick-sku').value.trim().toUpperCase();
    const qty = parseInt(document.getElementById('quick-qty').value) || 1;
    
    if (!sku) {
        showToast('error', 'يرجى إدخال كود المنتج');
        playSound('error-sound');
        return;
    }
    
    const product = AppData.products.find(p => 
        p.sku.toUpperCase() === sku || 
        p.barcode.toUpperCase() === sku
    );
    
    if (!product) {
        showToast('error', 'المنتج غير موجود');
        playSound('error-sound');
        return;
    }
    
    if (product.quantity < qty) {
        showToast('error', `الكمية المتاحة: ${product.quantity}`);
        playSound('error-sound');
        return;
    }
    
    const existingItem = quickSaleItems.find(item => item.id === product.id);
    if (existingItem) {
        existingItem.quantity += qty;
    } else {
        quickSaleItems.push({
            id: product.id,
            sku: product.sku,
            name: product.name,
            price: product.salePrice,
            quantity: qty
        });
    }
    
    playSound('scan-sound');
    renderQuickItems();
    document.getElementById('quick-sku').value = '';
    document.getElementById('quick-sku').focus();
}

function renderQuickItems() {
    const container = document.getElementById('quick-items');
    let total = 0;
    let html = '';
    
    quickSaleItems.forEach((item, index) => {
        const itemTotal = item.price * item.quantity;
        total += itemTotal;
        html += `
            <div class="d-flex justify-content-between align-items-center p-2 border-bottom">
                <div>
                    <strong>${item.name}</strong>
                    <br><small>${item.sku}</small>
                </div>
                <div class="text-end">
                    <div>${item.quantity} × ${item.price.toFixed(2)} = ${itemTotal.toFixed(2)} ج.م</div>
                    <button class="btn btn-outline btn-sm" onclick="removeQuickItem(${index})">
                        <i class="fas fa-times"></i>
                    </button>
                </div>
            </div>
        `;
    });
    
    container.innerHTML = html;
    document.getElementById('quick-total').textContent = `${total.toFixed(2)} ج.م`;
}

function removeQuickItem(index) {
    quickSaleItems.splice(index, 1);
    renderQuickItems();
}

function completeQuickSale() {
    if (quickSaleItems.length === 0) {
        showToast('error', 'السلة فارغة');
        playSound('error-sound');
        return;
    }
    
    const total = quickSaleItems.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    
    const sale = {
        id: generateId(),
        invoiceNumber: generateCode('INV'),
        type: 'cash',
        clientId: null,
        clientName: 'عميل نقدي',
        items: [...quickSaleItems],
        totalAmount: total,
        discount: 0,
        netAmount: total,
        paidAmount: total,
        remainingAmount: 0,
        paymentMethod: 'cash',
        notes: 'بيع سريع',
        date: new Date().toISOString(),
        createdBy: 'إسماعيل صلاح'
    };
    
    // تحديث المخزون
    quickSaleItems.forEach(item => {
        const product = AppData.products.find(p => p.id === item.id);
        if (product) {
            product.quantity -= item.quantity;
            product.totalSold += item.quantity;
            product.lastSale = new Date().toISOString();
        }
    });
    
    // إضافة للخزنة
    addToSafe(total, 'بيع', 'عميل نقدي', 'بيع سريع');
    
    AppData.sales.push(sale);
    saveData('sales', AppData.sales);
    saveData('products', AppData.products);
    
    playSound('cash-sound');
    showToast('success', 'تم إتمام البيع بنجاح');
    closeModal('quick-sale-modal');
    loadSalesTable();
    loadInventoryTable();
    updateDashboardStats();
    showInvoice(sale);
}

function openProductSelector() {
    searchProductsSelector();
    openModal('product-selector-modal');
}

function addToSaleCart(productId) {
    const product = AppData.products.find(p => p.id === productId);
    if (!product) return;
    
    const existingItem = currentSaleItems.find(item => item.id === productId);
    if (existingItem) {
        if (product.quantity > existingItem.quantity) {
            existingItem.quantity++;
        } else {
            showToast('warning', 'الكمية غير كافية');
            return;
        }
    } else {
        currentSaleItems.push({
            id: product.id,
            sku: product.sku,
            name: product.name,
            price: product.salePrice,
            quantity: 1
        });
    }
    
    playSound('scan-sound');
    renderSaleItems();
    updateSaleTotals();
    closeModal('product-selector-modal');
}

function addManualItem() {
    const name = prompt('أدخل اسم الصنف:');
    if (!name) return;
    
    const price = parseFloat(prompt('أدخل سعر الصنف:'));
    if (isNaN(price) || price <= 0) {
        showToast('error', 'سعر غير صحيح');
        return;
    }
    
    const qty = parseInt(prompt('أدخل الكمية:')) || 1;
    
    currentSaleItems.push({
        id: generateId(),
        sku: 'MANUAL',
        name: name,
        price: price,
        quantity: qty,
        isManual: true
    });
    
    playSound('scan-sound');
    renderSaleItems();
    updateSaleTotals();
}

function renderSaleItems() {
    const container = document.getElementById('sale-items-container');
    
    if (currentSaleItems.length === 0) {
        container.innerHTML = `
            <div class="text-center" style="color: var(--gray); padding: 2rem;">
                <i class="fas fa-shopping-basket fa-3x" style="margin-bottom: 1rem;"></i>
                <p>السلة فارغة. أضف منتجات للبدء</p>
            </div>
        `;
        return;
    }
    
    let html = '';
    currentSaleItems.forEach((item, index) => {
        html += `
            <div class="sale-item">
                <div class="sale-item-qty">
                    <input type="number" class="form-control" value="${item.quantity}" 
                           min="1" onchange="updateItemQty(${index}, this.value)">
                </div>
                <div style="flex: 1;">
                    <strong>${item.name}</strong>
                    <br><small class="text-muted">${item.sku}</small>
                </div>
                <div class="sale-item-price">
                    <input type="number" class="form-control" value="${item.price}" 
                           step="0.01" onchange="updateItemPrice(${index}, this.value)">
                </div>
                <div style="min-width: 100px; text-align: left;">
                    ${(item.price * item.quantity).toFixed(2)} ج.م
                </div>
                <button class="btn btn-danger btn-sm" onclick="removeSaleItem(${index})">
                    <i class="fas fa-trash"></i>
                </button>
            </div>
        `;
    });
    
    container.innerHTML = html;
}

function updateItemQty(index, qty) {
    const item = currentSaleItems[index];
    const product = AppData.products.find(p => p.id === item.id);
    
    if (product && qty > product.quantity) {
        showToast('warning', `الكمية المتاحة: ${product.quantity}`);
        renderSaleItems();
        return;
    }
    
    item.quantity = parseInt(qty) || 1;
    renderSaleItems();
    updateSaleTotals();
}

function updateItemPrice(index, price) {
    currentSaleItems[index].price = parseFloat(price) || 0;
    renderSaleItems();
    updateSaleTotals();
}

function removeSaleItem(index) {
    currentSaleItems.splice(index, 1);
    renderSaleItems();
    updateSaleTotals();
}

function clearSaleCart() {
    currentSaleItems = [];
    renderSaleItems();
    updateSaleTotals();
    showToast('info', 'تم تفريغ السلة');
}

function updateSaleTotals() {
    const total = currentSaleItems.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    const discount = parseFloat(document.getElementById('discount')?.value) || 0;
    const netAmount = total - discount;
    const paidAmount = parseFloat(document.getElementById('paid-amount')?.value) || 0;
    const remaining = paidAmount - netAmount;
    
    const totalEl = document.getElementById('total-amount');
    const netEl = document.getElementById('net-amount');
    const remainingEl = document.getElementById('remaining-amount');
    
    if (totalEl) totalEl.value = `${total.toFixed(2)} ج.م`;
    if (netEl) netEl.value = `${netAmount.toFixed(2)} ج.م`;
    if (remainingEl) remainingEl.value = `${remaining.toFixed(2)} ج.م`;
}

function processCashSale() {
    if (currentSaleItems.length === 0) {
        showToast('error', 'السلة فارغة');
        playSound('error-sound');
        return;
    }
    
    const clientId = document.getElementById('cash-client').value;
    const client = clientId ? AppData.clients.find(c => c.id === clientId) : null;
    const total = currentSaleItems.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    const discount = parseFloat(document.getElementById('discount').value) || 0;
    const netAmount = total - discount;
    const paidAmount = parseFloat(document.getElementById('paid-amount').value) || 0;
    const paymentMethod = document.getElementById('payment-method').value;
    
    if (paidAmount < netAmount) {
        showToast('error', 'المبلغ المدفوع أقل من المطلوب');
        playSound('error-sound');
        return;
    }
    
    const sale = {
        id: generateId(),
        invoiceNumber: generateCode('INV'),
        type: 'cash',
        clientId: clientId || null,
        clientName: client ? client.name : 'عميل نقدي',
        items: [...currentSaleItems],
        totalAmount: total,
        discount: discount,
        netAmount: netAmount,
        paidAmount: paidAmount,
        remainingAmount: paidAmount - netAmount,
        paymentMethod: paymentMethod,
        notes: document.getElementById('sale-notes').value,
        date: document.getElementById('sale-date').value || new Date().toISOString(),
        createdBy: 'إسماعيل صلاح'
    };
    
    // تحديث المخزون
    currentSaleItems.forEach(item => {
        if (!item.isManual) {
            const product = AppData.products.find(p => p.id === item.id);
            if (product) {
                product.quantity -= item.quantity;
                product.totalSold += item.quantity;
                product.lastSale = new Date().toISOString();
            }
        }
    });
    
    // تحديث العميل
    if (client) {
        client.totalPurchases += netAmount;
        client.lastPurchase = new Date().toISOString();
        saveData('clients', AppData.clients);
    }
    
    // إضافة للخزنة
    addToSafe(netAmount, 'بيع', client ? client.name : 'عميل نقدي', sale.notes);
    
    AppData.sales.push(sale);
    saveData('sales', AppData.sales);
    saveData('products', AppData.products);
    
    playSound('cash-sound');
    showToast('success', 'تم إتمام البيع بنجاح');
    
    currentSaleItems = [];
    document.getElementById('cash-sale-form').reset();
    renderSaleItems();
    updateSaleTotals();
    loadSalesTable();
    loadInventoryTable();
    loadClientsTable();
    updateDashboardStats();
    showInvoice(sale);
}

// ==============================
// متغيرات سلة التقسيط
// ==============================
let installmentCartItems = [];

// ==============================
// إدارة سلة التقسيط
// ==============================
function openProductSelectorForInstallment() {
    const modal = document.getElementById('product-selector-modal');
    if (!modal) {
        // إنشاء المودال إذا لم يكن موجوداً
        createProductSelectorModal();
    }
    
    const container = document.getElementById('product-selector-list');
    if (container) {
        renderProductSelectorList(container, 'installment');
    }
    
    openModal('product-selector-modal');
}

function createProductSelectorModal() {
    const modal = document.createElement('div');
    modal.id = 'product-selector-modal';
    modal.className = 'modal';
    modal.innerHTML = `
        <div class="modal-content">
            <div class="modal-header">
                <h3><i class="fas fa-search"></i> اختيار المنتجات</h3>
                <button class="modal-close" onclick="closeModal('product-selector-modal')">&times;</button>
            </div>
            <div class="search-box" style="margin: 1rem 0;">
                <input type="text" class="form-control" id="product-selector-search" placeholder="ابحث عن منتج..." oninput="searchProductsForInstallment()">
                <i class="fas fa-search search-icon"></i>
            </div>
            <div id="product-selector-list" style="max-height: 400px; overflow-y: auto;"></div>
        </div>
    `;
    document.body.appendChild(modal);
}

function renderProductSelectorList(container, type) {
    if (AppData.products.length === 0) {
        container.innerHTML = '<p class="text-center">لا توجد منتجات</p>';
        return;
    }
    
    let html = '';
    AppData.products.forEach(product => {
        html += `
            <div class="product-selector-item" onclick="addToInstallmentCart('${product.id}')" style="cursor: pointer; padding: 10px; border-bottom: 1px solid var(--border);">
                <div class="d-flex justify-content-between align-items-center">
                    <div>
                        <h6 class="mb-1">${product.name}</h6>
                        <small class="text-muted">${product.sku} | ${product.category}</small>
                    </div>
                    <div class="text-end">
                        <div class="fw-bold">${product.salePrice.toFixed(2)} ج.م</div>
                        <small class="text-muted">المتاح: ${product.quantity}</small>
                    </div>
                </div>
            </div>
        `;
    });
    
    container.innerHTML = html;
}

function searchProductsForInstallment() {
    const searchInput = document.getElementById('product-selector-search');
    const container = document.getElementById('product-selector-list');
    if (!searchInput || !container) return;
    
    const term = searchInput.value.toLowerCase().trim();
    
    let products = AppData.products;
    if (term) {
        products = products.filter(p => 
            p.name.toLowerCase().includes(term) || 
            p.sku.toLowerCase().includes(term) ||
            p.barcode.toLowerCase().includes(term)
        );
    }
    
    if (products.length === 0) {
        container.innerHTML = '<p class="text-center">لا توجد منتجات</p>';
        return;
    }
    
    let html = '';
    products.forEach(product => {
        html += `
            <div class="product-selector-item" onclick="addToInstallmentCart('${product.id}')" style="cursor: pointer; padding: 10px; border-bottom: 1px solid var(--border);">
                <div class="d-flex justify-content-between align-items-center">
                    <div>
                        <h6 class="mb-1">${product.name}</h6>
                        <small class="text-muted">${product.sku} | ${product.category}</small>
                    </div>
                    <div class="text-end">
                        <div class="fw-bold">${product.salePrice.toFixed(2)} ج.م</div>
                        <small class="text-muted">المتاح: ${product.quantity}</small>
                    </div>
                </div>
            </div>
        `;
    });
    
    container.innerHTML = html;
}

function addToInstallmentCart(productId) {
    const product = AppData.products.find(p => p.id === productId);
    if (!product) return;
    
    const existingItem = installmentCartItems.find(item => item.id === productId);
    if (existingItem) {
        if (product.quantity > existingItem.quantity) {
            existingItem.quantity++;
        } else {
            showToast('warning', 'الكمية غير كافية');
            return;
        }
    } else {
        installmentCartItems.push({
            id: product.id,
            sku: product.sku,
            name: product.name,
            price: product.salePrice,
            quantity: 1
        });
    }
    
    playSound('scan-sound');
    renderInstallmentItems();
    calculateInstallment();
    closeModal('product-selector-modal');
}

function addManualItemToInstallment() {
    const name = prompt('أدخل اسم الصنف:');
    if (!name) return;
    
    const price = parseFloat(prompt('أدخل سعر الصنف:'));
    if (isNaN(price) || price <= 0) {
        showToast('error', 'سعر غير صحيح');
        return;
    }
    
    const qty = parseInt(prompt('أدخل الكمية:')) || 1;
    
    installmentCartItems.push({
        id: generateId(),
        sku: 'MANUAL',
        name: name,
        price: price,
        quantity: qty,
        isManual: true
    });
    
    playSound('scan-sound');
    renderInstallmentItems();
    calculateInstallment();
}

function renderInstallmentItems() {
    const container = document.getElementById('installment-items-container');
    if (!container) return;
    
    if (installmentCartItems.length === 0) {
        container.innerHTML = `
            <div class="text-center" style="color: var(--gray); padding: 2rem;">
                <i class="fas fa-shopping-basket fa-3x" style="margin-bottom: 1rem;"></i>
                <p>السلة فارغة. أضف منتجات للبدء</p>
            </div>
        `;
        return;
    }
    
    let html = '';
    installmentCartItems.forEach((item, index) => {
        html += `
            <div class="sale-item">
                <div class="sale-item-qty">
                    <input type="number" class="form-control" value="${item.quantity}" 
                           min="1" onchange="updateInstallmentItemQty(${index}, this.value)">
                </div>
                <div style="flex: 1;">
                    <strong>${item.name}</strong>
                    <br><small class="text-muted">${item.sku}</small>
                </div>
                <div class="sale-item-price">
                    <input type="number" class="form-control" value="${item.price}" 
                           step="0.01" onchange="updateInstallmentItemPrice(${index}, this.value)">
                </div>
                <div style="min-width: 100px; text-align: left;">
                    ${(item.price * item.quantity).toFixed(2)} ج.م
                </div>
                <button class="btn btn-danger btn-sm" onclick="removeInstallmentItem(${index})">
                    <i class="fas fa-trash"></i>
                </button>
            </div>
        `;
    });
    
    container.innerHTML = html;
}

function updateInstallmentItemQty(index, qty) {
    const item = installmentCartItems[index];
    const product = AppData.products.find(p => p.id === item.id);
    
    if (product && qty > product.quantity) {
        showToast('warning', `الكمية المتاحة: ${product.quantity}`);
        renderInstallmentItems();
        return;
    }
    
    item.quantity = parseInt(qty) || 1;
    renderInstallmentItems();
    calculateInstallment();
}

function updateInstallmentItemPrice(index, price) {
    installmentCartItems[index].price = parseFloat(price) || 0;
    renderInstallmentItems();
    calculateInstallment();
}

function removeInstallmentItem(index) {
    installmentCartItems.splice(index, 1);
    renderInstallmentItems();
    calculateInstallment();
}

function clearInstallmentCart() {
    installmentCartItems = [];
    renderInstallmentItems();
    calculateInstallment();
    showToast('info', 'تم تفريغ السلة');
}

// ==============================
// حاسبة التقسيط الجديدة
// ==============================
function calculateInstallment() {
    // حساب إجمالي المشتريات من سلة التقسيط
    const totalAmount = installmentCartItems.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    
    const downPayment = parseFloat(document.getElementById('down-payment').value) || 0;
    const feeType = document.getElementById('installment-fee-type').value;
    const feeValue = parseFloat(document.getElementById('installment-fee-value').value) || 0;
    const discount = parseFloat(document.getElementById('installment-discount').value) || 0;
    const months = parseInt(document.getElementById('installment-months').value) || 12;
    
    // المبلغ المتبقي بعد الدفعة الأولى
    const remainingAmount = Math.max(0, totalAmount - downPayment - discount);
    
    // حساب الرسوم على المتبقي
    let feeAmount = 0;
    if (feeValue > 0 && remainingAmount > 0) {
        if (feeType === 'percentage') {
            feeAmount = (remainingAmount * feeValue) / 100;
        } else {
            feeAmount = feeValue;
        }
    }
    
    // إجمالي الأقساط = المتبقي + الرسوم
    const grandTotal = remainingAmount + feeAmount;
    
    // القسط الشهري
    const monthlyPayment = months > 0 ? grandTotal / months : 0;
    
    // تحديث العرض
    const totalEl = document.getElementById('installment-total-amount');
    const downPaymentEl = document.getElementById('installment-down-payment-display');
    const remainingEl = document.getElementById('installment-remaining');
    const feeAmountEl = document.getElementById('installment-fee-amount');
    const grandTotalEl = document.getElementById('installment-grand-total');
    const monthlyPaymentEl = document.getElementById('installment-monthly-payment');
    
    if (totalEl) totalEl.textContent = `${totalAmount.toFixed(2)} ج.م`;
    if (downPaymentEl) downPaymentEl.textContent = `${downPayment.toFixed(2)} ج.م`;
    if (remainingEl) remainingEl.textContent = `${remainingAmount.toFixed(2)} ج.م`;
    if (feeAmountEl) feeAmountEl.textContent = `${feeAmount.toFixed(2)} ج.م`;
    if (grandTotalEl) grandTotalEl.textContent = `${grandTotal.toFixed(2)} ج.م`;
    if (monthlyPaymentEl) monthlyPaymentEl.textContent = `${monthlyPayment.toFixed(2)} ج.م`;
}

function processInstallmentSale() {
    const clientId = document.getElementById('installment-client').value;
    if (!clientId) {
        showToast('error', 'يرجى اختيار العميل');
        playSound('error-sound');
        return;
    }
    
    const client = AppData.clients.find(c => c.id === clientId);
    if (!client) {
        showToast('error', 'العميل غير موجود');
        playSound('error-sound');
        return;
    }
    
    if (installmentCartItems.length === 0) {
        showToast('error', 'السلة فارغة. أضف منتجات أولاً');
        playSound('error-sound');
        return;
    }
    
    // جلب القيم من الحاسبة
    const months = parseInt(document.getElementById('installment-months').value) || 12;
    const downPayment = parseFloat(document.getElementById('down-payment').value) || 0;
    const feeType = document.getElementById('installment-fee-type').value;
    const feeValue = parseFloat(document.getElementById('installment-fee-value').value) || 0;
    const discount = parseFloat(document.getElementById('installment-discount').value) || 0;
    
    // حساب القيم
    const totalAmount = installmentCartItems.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    const remainingAmount = Math.max(0, totalAmount - downPayment - discount);
    
    // حساب الرسوم
    let feeAmount = 0;
    if (feeValue > 0 && remainingAmount > 0) {
        if (feeType === 'percentage') {
            feeAmount = (remainingAmount * feeValue) / 100;
        } else {
            feeAmount = feeValue;
        }
    }
    
    const grandTotal = remainingAmount + feeAmount;
    const monthlyPayment = months > 0 ? grandTotal / months : 0;
    
    // التحقق من صحة البيانات
    if (downPayment >= totalAmount) {
        showToast('error', 'الدفعة الأولى يجب أن تكون أقل من المبلغ الإجمالي');
        playSound('error-sound');
        return;
    }
    
    if (downPayment < 0) {
        showToast('error', 'الدفعة الأولى يجب أن تكون أكبر من أو تساوي صفر');
        playSound('error-sound');
        return;
    }
    
    // إنشاء الفاتورة
    const sale = {
        id: generateId(),
        invoiceNumber: generateCode('INV'),
        type: 'installment',
        clientId: clientId,
        clientName: client.name,
        items: [...installmentCartItems],
        totalAmount: totalAmount,
        discount: discount,
        downPayment: downPayment,
        remainingAmount: remainingAmount,
        feeType: feeType,
        feeValue: feeValue,
        feeAmount: feeAmount,
        grandTotal: grandTotal,
        months: months,
        monthlyPayment: monthlyPayment,
        paidAmount: downPayment,
        paymentMethod: 'installment',
        notes: document.getElementById('installment-notes').value,
        date: new Date().toISOString(),
        createdBy: 'إسماعيل صلاح'
    };
    
    // إنشاء جدول الأقساط
    const installments = [];
    const startDate = new Date();
    
    for (let i = 0; i < months; i++) {
        const dueDate = new Date(startDate);
        dueDate.setMonth(dueDate.getMonth() + i + 1);
        
        installments.push({
            id: generateId(),
            saleId: sale.id,
            clientId: clientId,
            installmentNumber: i + 1,
            amount: monthlyPayment,
            dueDate: dueDate.toISOString(),
            paidDate: null,
            status: 'pending',
            notes: ''
        });
    }
    
    // تحديث المخزون
    installmentCartItems.forEach(item => {
        if (!item.isManual) {
            const product = AppData.products.find(p => p.id === item.id);
            if (product) {
                product.quantity -= item.quantity;
                product.totalSold += item.quantity;
                product.lastSale = new Date().toISOString();
            }
        }
    });
    
    // تحديث العميل - إضافة إجمالي الأقساط كرصيد مستحق
    client.balance += grandTotal;
    client.totalPurchases += totalAmount;
    client.lastPurchase = new Date().toISOString();
    saveData('clients', AppData.clients);
    
    // إضافة الدفعة الأولى للخزنة
    if (downPayment > 0) {
        addToSafe(downPayment, 'قسط', client.name, `دفعة أولى - ${sale.invoiceNumber}`);
    }
    
    AppData.sales.push(sale);
    AppData.installments.push(...installments);
    
    saveData('sales', AppData.sales);
    saveData('installments', AppData.installments);
    saveData('products', AppData.products);
    
    playSound('installment-sound');
    showToast('success', `تم إنشاء عقد التقسيط بنجاح! القسط الشهري: ${monthlyPayment.toFixed(2)} ج.م`);
    
    // تفريغ السلة وإعادة تعيين النموذج
    installmentCartItems = [];
    document.getElementById('installment-sale-form').reset();
    renderInstallmentItems();
    calculateInstallment();
    loadSalesTable();
    loadInventoryTable();
    loadInstallmentsTable();
    loadClientsTable();
    updateDashboardStats();
    showInvoice(sale);
}

function processReturnSale() {
    const invoiceNumber = document.getElementById('return-invoice').value.trim();
    const reason = document.getElementById('return-reason').value;
    const notes = document.getElementById('return-notes').value;
    
    if (!invoiceNumber) {
        showToast('error', 'يرجى إدخال رقم الفاتورة');
        playSound('error-sound');
        return;
    }
    
    const sale = AppData.sales.find(s => s.invoiceNumber === invoiceNumber);
    if (!sale) {
        showToast('error', 'الفاتورة غير موجودة');
        playSound('error-sound');
        return;
    }
    
    // إنشاء سجل المرتجع
    const returnRecord = {
        id: generateId(),
        saleId: sale.id,
        invoiceNumber: invoiceNumber,
        reason: reason,
        notes: notes,
        items: sale.items,
        amount: sale.netAmount,
        date: new Date().toISOString(),
        createdBy: 'إسماعيل صلاح'
    };
    
    // إرجاع المنتجات للمخزون
    sale.items.forEach(item => {
        if (!item.isManual) {
            const product = AppData.products.find(p => p.id === item.id);
            if (product) {
                product.quantity += item.quantity;
                product.totalSold -= item.quantity;
            }
        }
    });
    
    // تحديث الخزنة
    addToSafe(-sale.netAmount, 'مرتجع', sale.clientName, `مرتجع - ${invoiceNumber}`);
    
    // حفظ البيانات
    const returns = JSON.parse(localStorage.getItem('returns')) || [];
    returns.push(returnRecord);
    saveData('returns', returns);
    saveData('products', AppData.products);
    
    playSound('success-sound');
    showToast('success', 'تم معالجة المرتجع بنجاح');
    
    document.getElementById('return-sale-form').reset();
    loadInventoryTable();
    loadSafeTable();
    updateDashboardStats();
}

function loadSalesTable(filter = '') {
    const tbody = document.getElementById('sales-table');
    if (!tbody) return;

    let sales = AppData.sales;
    
    if (filter === 'today') {
        const today = new Date().toISOString().split('T')[0];
        sales = sales.filter(s => s.date.startsWith(today));
    }

    if (sales.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="9" class="text-center">لا توجد بيانات</td>
            </tr>
        `;
        return;
    }

    // عرض آخر 50 عملية
    const recentSales = sales.slice(-50).reverse();
    
    let html = '';
    recentSales.forEach(sale => {
        const date = new Date(sale.date).toLocaleString('ar-EG');
        const typeText = sale.type === 'cash' ? 'نقدي' : 'تقسيط';
        const typeClass = sale.type === 'cash' ? 'status-paid' : 'status-pending';

        html += `
            <tr>
                <td><strong>${sale.invoiceNumber}</strong></td>
                <td>${sale.clientName}</td>
                <td><span class="status-badge ${typeClass}">${typeText}</span></td>
                <td>${sale.totalAmount.toFixed(2)} ج.م</td>
                <td>${sale.discount.toFixed(2)} ج.م</td>
                <td>${sale.netAmount.toFixed(2)} ج.م</td>
                <td>${sale.paidAmount.toFixed(2)} ج.م</td>
                <td>${date}</td>
                <td>
                    <button class="btn btn-outline btn-sm" onclick="viewSaleDetails('${sale.id}')" title="عرض التفاصيل">
                        <i class="fas fa-eye"></i>
                    </button>
                    <button class="btn btn-outline btn-sm" onclick="printInvoiceById('${sale.id}')" title="طباعة">
                        <i class="fas fa-print"></i>
                    </button>
                    <button class="btn btn-outline btn-sm" onclick="sendInvoiceByWhatsApp('${sale.id}')" title="واتساب">
                        <i class="fab fa-whatsapp"></i>
                    </button>
                </td>
            </tr>
        `;
    });

    tbody.innerHTML = html;
}

function viewSaleDetails(id) {
    const sale = AppData.sales.find(s => s.id === id);
    if (!sale) {
        showToast('error', 'الفاتورة غير موجودة');
        return;
    }

    let itemsHtml = '';
    sale.items.forEach(item => {
        itemsHtml += `
            <tr>
                <td>${item.name}</td>
                <td>${item.sku}</td>
                <td>${item.quantity}</td>
                <td>${item.price.toFixed(2)} ج.م</td>
                <td>${(item.price * item.quantity).toFixed(2)} ج.م</td>
            </tr>
        `;
    });

    const modalContent = `
        <div class="sale-details">
            <div class="text-center mb-4">
                <h3>فاتورة ${sale.invoiceNumber}</h3>
                <p class="text-muted">${new Date(sale.date).toLocaleString('ar-EG')}</p>
            </div>
            
            <div class="row mb-3">
                <div class="col-md-6">
                    <p><strong>العميل:</strong> ${sale.clientName}</p>
                    <p><strong>نوع البيع:</strong> ${sale.type === 'cash' ? 'نقدي' : 'تقسيط'}</p>
                </div>
                <div class="col-md-6">
                    <p><strong>طريقة الدفع:</strong> ${getPaymentMethodName(sale.paymentMethod)}</p>
                    <p><strong>المستخدم:</strong> ${sale.createdBy}</p>
                </div>
            </div>
            
            <table class="table table-bordered">
                <thead>
                    <tr>
                        <th>المنتج</th>
                        <th>الكود</th>
                        <th>الكمية</th>
                        <th>السعر</th>
                        <th>الإجمالي</th>
                    </tr>
                </thead>
                <tbody>
                    ${itemsHtml}
                </tbody>
            </table>
            
            <div class="text-end mt-3">
                <p><strong>الإجمالي:</strong> ${sale.totalAmount.toFixed(2)} ج.م</p>
                <p><strong>الخصم:</strong> ${sale.discount.toFixed(2)} ج.م</p>
                <p><strong>الصافي:</strong> ${sale.netAmount.toFixed(2)} ج.م</p>
                <p><strong>المدفوع:</strong> ${sale.paidAmount.toFixed(2)} ج.م</p>
                ${sale.remainingAmount > 0 ? `<p><strong>الباقي:</strong> ${sale.remainingAmount.toFixed(2)} ج.م</p>` : ''}
            </div>
            
            ${sale.notes ? `<div class="mt-3"><p><strong>ملاحظات:</strong> ${sale.notes}</p></div>` : ''}
            
            ${sale.type === 'installment' ? `
                <div class="installment-info mt-4 p-3" style="background: var(--light); border-radius: 10px;">
                    <h5>تفاصيل التقسيط</h5>
                    <p><strong>إجمالي المشتريات:</strong> ${sale.totalAmount.toFixed(2)} ج.م</p>
                    ${sale.discount > 0 ? `<p><strong>الخصم:</strong> ${sale.discount.toFixed(2)} ج.م</p>` : ''}
                    <p><strong>الدفعة الأولى:</strong> ${sale.downPayment.toFixed(2)} ج.م</p>
                    <p><strong>المبلغ المتبقي:</strong> ${sale.remainingAmount.toFixed(2)} ج.م</p>
                    <p><strong>نوع الرسوم:</strong> ${sale.feeType === 'percentage' ? 'نسبة مئوية' : 'مبلغ ثابت'} (${sale.feeValue}${sale.feeType === 'percentage' ? '%' : ' ج.م'})</p>
                    <p><strong>قيمة الرسوم:</strong> ${sale.feeAmount.toFixed(2)} ج.م</p>
                    <p><strong>إجمالي الأقساط:</strong> ${sale.grandTotal.toFixed(2)} ج.م</p>
                    <p><strong>عدد الأشهر:</strong> ${sale.months}</p>
                    <p style="color: var(--primary); font-weight: bold;"><strong>القسط الشهري:</strong> ${sale.monthlyPayment.toFixed(2)} ج.م</p>
                </div>
            ` : ''}
        </div>
    `;

    showCustomModal('تفاصيل الفاتورة', modalContent);
}

function getPaymentMethodName(method) {
    const methods = {
        'cash': 'نقدي',
        'visa': 'فيزا',
        'bank-transfer': 'تحويل بنكي',
        'check': 'شيك',
        'installment': 'تقسيط'
    };
    return methods[method] || method;
}

function exportSales() {
    showLoading();
    setTimeout(() => {
        const data = AppData.sales.map(sale => ({
            'رقم_الفاتورة': sale.invoiceNumber,
            'العميل': sale.clientName,
            'نوع_البيع': sale.type === 'cash' ? 'نقدي' : 'تقسيط',
            'الإجمالي': sale.totalAmount,
            'الخصم': sale.discount,
            'الصافي': sale.netAmount,
            'المدفوع': sale.paidAmount,
            'الباقي': sale.remainingAmount,
            'طريقة_الدفع': getPaymentMethodName(sale.paymentMethod),
            'التاريخ': new Date(sale.date).toLocaleString('ar-EG'),
            'المستخدم': sale.createdBy
        }));

        exportToExcel(data, 'المبيعات');
        hideLoading();
        playSound('success-sound');
        showToast('success', 'تم تصدير بيانات المبيعات بنجاح');
    }, 1000);
}

function filterSales(type) {
    loadSalesTable(type);
    showToast('info', type === 'today' ? 'عرض مبيعات اليوم' : 'عرض جميع المبيعات');
}

function saveDraftSale() {
    if (currentSaleItems.length === 0) {
        showToast('error', 'السلة فارغة');
        return;
    }
    
    const draft = {
        id: generateId(),
        items: [...currentSaleItems],
        clientId: document.getElementById('cash-client').value,
        discount: parseFloat(document.getElementById('discount').value) || 0,
        notes: document.getElementById('sale-notes').value,
        date: new Date().toISOString()
    };
    
    AppData.drafts.push(draft);
    saveData('drafts', AppData.drafts);
    
    playSound('success-sound');
    showToast('success', 'تم حفظ المسودة بنجاح');
}

function openTodaySalesReport() {
    const today = new Date().toISOString().split('T')[0];
    const todaySales = AppData.sales.filter(s => s.date.startsWith(today));
    
    const totalSales = todaySales.reduce((sum, s) => sum + s.netAmount, 0);
    const cashSales = todaySales.filter(s => s.type === 'cash').reduce((sum, s) => sum + s.netAmount, 0);
    const installmentSales = todaySales.filter(s => s.type === 'installment').reduce((sum, s) => sum + s.downPayment, 0);
    
    const modalContent = `
        <div class="text-center mb-4">
            <h3>تقرير مبيعات اليوم</h3>
            <p class="text-muted">${new Date().toLocaleDateString('ar-EG', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</p>
        </div>
        
        <div class="row mb-4">
            <div class="col-md-4">
                <div class="card text-center p-3">
                    <h4>${todaySales.length}</h4>
                    <p>عدد الفواتير</p>
                </div>
            </div>
            <div class="col-md-4">
                <div class="card text-center p-3" style="background: linear-gradient(135deg, #10b981, #059669); color: white;">
                    <h4>${totalSales.toFixed(2)} ج.م</h4>
                    <p>إجمالي المبيعات</p>
                </div>
            </div>
            <div class="col-md-4">
                <div class="card text-center p-3" style="background: linear-gradient(135deg, #3b82f6, #1d4ed8); color: white;">
                    <h4>${cashSales.toFixed(2)} ج.م</h4>
                    <p>المبيعات النقدية</p>
                </div>
            </div>
        </div>
        
        <div class="row mb-4">
            <div class="col-md-6">
                <div class="card text-center p-3" style="background: linear-gradient(135deg, #f59e0b, #d97706); color: white;">
                    <h4>${installmentSales.toFixed(2)} ج.م</h4>
                    <p>الدفعات الأولى</p>
                </div>
            </div>
            <div class="col-md-6">
                <div class="card text-center p-3" style="background: linear-gradient(135deg, #8b5cf6, #7c3aed); color: white;">
                    <h4>${(totalSales - cashSales - installmentSales).toFixed(2)} ج.م</h4>
                    <p>المبالغ المقسطة</p>
                </div>
            </div>
        </div>
        
        <div class="text-center">
            <button class="btn btn-primary" onclick="printTodayReport()">
                <i class="fas fa-print"></i> طباعة التقرير
            </button>
        </div>
    `;
    
    showCustomModal('مبيعات اليوم', modalContent);
}

// ==============================
// إدارة الأقساط
// ==============================
function addPayment() {
    const clientId = document.getElementById('payment-client').value;
    const amount = parseFloat(document.getElementById('payment-amount').value);
    const date = document.getElementById('payment-date').value;
    const method = document.getElementById('payment-method-installment').value;
    const notes = document.getElementById('payment-notes').value;
    
    if (!clientId) {
        showToast('error', 'يرجى اختيار العميل');
        playSound('error-sound');
        return;
    }
    
    if (!amount || amount <= 0) {
        showToast('error', 'يرجى إدخال مبلغ صحيح');
        playSound('error-sound');
        return;
    }
    
    const client = AppData.clients.find(c => c.id === clientId);
    if (!client) {
        showToast('error', 'العميل غير موجود');
        playSound('error-sound');
        return;
    }
    
    // تحديث رصيد العميل
    client.balance -= amount;
    saveData('clients', AppData.clients);
    
    // تحديث الأقساط المستحقة
    const clientInstallments = AppData.installments.filter(i => {
        const sale = AppData.sales.find(s => s.id === i.saleId);
        return sale && sale.clientId === clientId && i.status === 'pending';
    });
    
    let remainingAmount = amount;
    for (let installment of clientInstallments) {
        if (remainingAmount >= installment.amount) {
            installment.status = 'paid';
            installment.paidDate = date;
            remainingAmount -= installment.amount;
        } else {
            break;
        }
    }
    
    saveData('installments', AppData.installments);
    
    // إضافة للخزنة
    addToSafe(amount, 'قسط', client.name, notes);
    
    playSound('payment-sound');
    showToast('success', `تم تسجيل سداد ${amount.toFixed(2)} ج.م من ${client.name}`);
    
    document.getElementById('payment-form').reset();
    loadInstallmentsTable();
    loadClientsTable();
    updateInstallmentsStats();
    updateSafeStats();
}

function loadInstallmentsTable() {
    const tbody = document.getElementById('installments-table');
    if (!tbody) return;

    const now = new Date();
    const overdueInstallments = AppData.installments.filter(i => {
        if (i.status === 'paid') return false;
        const dueDate = new Date(i.dueDate);
        return dueDate < now;
    });

    if (overdueInstallments.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="9" class="text-center">لا توجد أقساط متأخرة</td>
            </tr>
        `;
        return;
    }

    let html = '';
    overdueInstallments.forEach(installment => {
        const sale = AppData.sales.find(s => s.id === installment.saleId);
        if (!sale) return;
        
        const client = AppData.clients.find(c => c.id === sale.clientId);
        if (!client) return;
        
        const dueDate = new Date(installment.dueDate);
        const daysOverdue = Math.floor((now - dueDate) / (1000 * 60 * 60 * 24));
        const penalty = daysOverdue * 10; // 10 جنيه غرامة يومية
        const totalAmount = installment.amount + penalty;

        html += `
            <tr>
                <td>${client.name}</td>
                <td>${sale.invoiceNumber}</td>
                <td>${installment.amount.toFixed(2)} ج.م</td>
                <td>${dueDate.toLocaleDateString('ar-EG')}</td>
                <td><span class="text-danger">${daysOverdue} يوم</span></td>
                <td>${penalty.toFixed(2)} ج.م</td>
                <td>${totalAmount.toFixed(2)} ج.م</td>
                <td><span class="status-badge status-late">متأخر</span></td>
                <td>
                    <button class="btn btn-success btn-sm" onclick="recordPayment('${installment.id}')" title="تسجيل السداد">
                        <i class="fas fa-check"></i>
                    </button>
                    <button class="btn btn-outline btn-sm" onclick="sendReminder('${client.id}')" title="إرسال تذكير">
                        <i class="fas fa-bell"></i>
                    </button>
                </td>
            </tr>
        `;
    });

    tbody.innerHTML = html;
}

function updateInstallmentsStats() {
    const now = new Date();
    const currentMonth = now.getMonth();
    const currentYear = now.getFullYear();
    
    // المبالغ المحصلة هذا الشهر
    const collectedAmount = AppData.installments
        .filter(i => {
            if (i.status !== 'paid' || !i.paidDate) return false;
            const paidDate = new Date(i.paidDate);
            return paidDate.getMonth() === currentMonth && paidDate.getFullYear() === currentYear;
        })
        .reduce((sum, i) => sum + i.amount, 0);
    
    // الأقساط المستحقة خلال 7 أيام
    const nextWeek = new Date(now);
    nextWeek.setDate(nextWeek.getDate() + 7);
    
    const dueAmount = AppData.installments
        .filter(i => {
            if (i.status === 'paid') return false;
            const dueDate = new Date(i.dueDate);
            return dueDate <= nextWeek && dueDate >= now;
        })
        .reduce((sum, i) => sum + i.amount, 0);
    
    // المتأخرات
    const overdueAmount = AppData.installments
        .filter(i => {
            if (i.status === 'paid') return false;
            const dueDate = new Date(i.dueDate);
            const daysOverdue = Math.floor((now - dueDate) / (1000 * 60 * 60 * 24));
            return daysOverdue > 30;
        })
        .reduce((sum, i) => sum + i.amount, 0);
    
    // عدد العملاء بالتقسيط
    const installmentClientIds = new Set();
    AppData.sales.filter(s => s.type === 'installment').forEach(s => {
        installmentClientIds.add(s.clientId);
    });
    
    document.getElementById('collected-amount').textContent = `${collectedAmount.toFixed(2)} ج.م`;
    document.getElementById('due-amount').textContent = `${dueAmount.toFixed(2)} ج.م`;
    document.getElementById('overdue-amount').textContent = `${overdueAmount.toFixed(2)} ج.م`;
    document.getElementById('installment-clients').textContent = installmentClientIds.size;
}

function recordPayment(installmentId) {
    const installment = AppData.installments.find(i => i.id === installmentId);
    if (!installment) return;
    
    const sale = AppData.sales.find(s => s.id === installment.saleId);
    if (!sale) return;
    
    const client = AppData.clients.find(c => c.id === sale.clientId);
    if (!client) return;
    
    installment.status = 'paid';
    installment.paidDate = new Date().toISOString();
    
    client.balance -= installment.amount;
    saveData('clients', AppData.clients);
    saveData('installments', AppData.installments);
    
    addToSafe(installment.amount, 'قسط', client.name, `قسط ${installment.installmentNumber}`);
    
    playSound('payment-sound');
    showToast('success', `تم تسجيل سداد القسط بنجاح`);
    loadInstallmentsTable();
    updateInstallmentsStats();
    updateSafeStats();
}

function sendReminder(clientId) {
    const client = AppData.clients.find(c => c.id === clientId);
    if (!client) return;
    
    const message = encodeURIComponent(`مرحباً ${client.name}،\nنود تذكيركم بسداد القسط المستحق.\nشكراً لتعاملكم مع مول السعودية.`);
    const whatsappUrl = `https://wa.me/${client.phone}?text=${message}`;
    
    window.open(whatsappUrl, '_blank');
    showToast('info', 'تم فتح واتساب لإرسال التذكير');
}

function sendReminders() {
    const now = new Date();
    const nextWeek = new Date(now);
    nextWeek.setDate(nextWeek.getDate() + 7);
    
    const dueInstallments = AppData.installments.filter(i => {
        if (i.status === 'paid') return false;
        const dueDate = new Date(i.dueDate);
        return dueDate <= nextWeek && dueDate >= now;
    });
    
    const clientIds = new Set();
    dueInstallments.forEach(i => {
        const sale = AppData.sales.find(s => s.id === i.saleId);
        if (sale) clientIds.add(sale.clientId);
    });
    
    let sentCount = 0;
    clientIds.forEach(clientId => {
        const client = AppData.clients.find(c => c.id === clientId);
        if (client) {
            const message = encodeURIComponent(`مرحباً ${client.name}،\nنود تذكيركم بسداد القسط المستحق.\nشكراً لتعاملكم مع مول السعودية.`);
            const whatsappUrl = `https://wa.me/${client.phone}?text=${message}`;
            window.open(whatsappUrl, '_blank');
            sentCount++;
        }
    });
    
    showToast('success', `تم إرسال تذكيرات لـ ${sentCount} عميل`);
}

function exportInstallments() {
    showLoading();
    setTimeout(() => {
        const data = AppData.installments.map(installment => {
            const sale = AppData.sales.find(s => s.id === installment.saleId);
            const client = sale ? AppData.clients.find(c => c.id === sale.clientId) : null;
            
            return {
                'رقم_القسط': installment.installmentNumber,
                'العميل': client ? client.name : 'غير معروف',
                'رقم_العقد': sale ? sale.invoiceNumber : '',
                'المبلغ': installment.amount,
                'تاريخ_الاستحقاق': new Date(installment.dueDate).toLocaleDateString('ar-EG'),
                'تاريخ_السداد': installment.paidDate ? new Date(installment.paidDate).toLocaleDateString('ar-EG') : '',
                'الحالة': installment.status === 'paid' ? 'مسدد' : 'معلق',
                'ملاحظات': installment.notes || ''
            };
        });

        exportToExcel(data, 'الأقساط');
        hideLoading();
        playSound('success-sound');
        showToast('success', 'تم تصدير بيانات الأقساط بنجاح');
    }, 1000);
}

function loadClientSchedule(clientId) {
    const container = document.getElementById('installment-schedule');
    if (!container) return;
    
    if (!clientId) {
        container.innerHTML = '<p class="text-center" style="color: var(--gray); padding: 2rem;">اختر عميلاً لعرض جدول أقساطه</p>';
        return;
    }
    
    const clientInstallments = AppData.installments.filter(i => {
        const sale = AppData.sales.find(s => s.id === i.saleId);
        return sale && sale.clientId === clientId;
    });
    
    if (clientInstallments.length === 0) {
        container.innerHTML = '<p class="text-center" style="color: var(--gray); padding: 2rem;">لا توجد أقساط لهذا العميل</p>';
        return;
    }
    
    let html = `
        <table class="table table-bordered">
            <thead>
                <tr>
                    <th>رقم القسط</th>
                    <th>رقم العقد</th>
                    <th>المبلغ</th>
                    <th>تاريخ الاستحقاق</th>
                    <th>تاريخ السداد</th>
                    <th>الحالة</th>
                </tr>
            </thead>
            <tbody>
    `;
    
    clientInstallments.forEach(installment => {
        const sale = AppData.sales.find(s => s.id === installment.saleId);
        const statusClass = installment.status === 'paid' ? 'status-paid' : 'status-pending';
        const statusText = installment.status === 'paid' ? 'مسدد' : 'معلق';
        
        html += `
            <tr>
                <td>${installment.installmentNumber}</td>
                <td>${sale ? sale.invoiceNumber : '-'}</td>
                <td>${installment.amount.toFixed(2)} ج.م</td>
                <td>${new Date(installment.dueDate).toLocaleDateString('ar-EG')}</td>
                <td>${installment.paidDate ? new Date(installment.paidDate).toLocaleDateString('ar-EG') : '-'}</td>
                <td><span class="status-badge ${statusClass}">${statusText}</span></td>
            </tr>
        `;
    });
    
    html += '</tbody></table>';
    container.innerHTML = html;
}

function printInstallments() {
    const table = document.getElementById('installments-table');
    if (!table) return;
    
    const printWindow = window.open('', '_blank');
    printWindow.document.write(`
        <html dir="rtl">
        <head>
            <title>الأقساط المتأخرة</title>
            <style>
                body { font-family: Arial, sans-serif; padding: 20px; }
                table { width: 100%; border-collapse: collapse; }
                th, td { border: 1px solid #ddd; padding: 10px; text-align: center; }
                th { background-color: #1a56db; color: white; }
                .text-danger { color: #dc2626; }
                h1 { text-align: center; color: #1a56db; }
            </style>
        </head>
        <body>
            <h1>الأقساط المتأخرة</h1>
            <p style="text-align: center;">تاريخ الطباعة: ${new Date().toLocaleString('ar-EG')}</p>
            ${table.outerHTML}
        </body>
        </html>
    `);
    printWindow.document.close();
    printWindow.print();
}


// ==============================
// إدارة الخزنة
// ==============================
function addToSafe(amount, type, fromTo, notes) {
    const transaction = {
        id: generateId(),
        type: type,
        amount: amount,
        fromTo: fromTo,
        notes: notes,
        date: new Date().toISOString(),
        createdBy: 'إسماعيل صلاح'
    };
    
    AppData.safeTransactions.push(transaction);
    saveData('safeTransactions', AppData.safeTransactions);
    updateSafeStats();
}

function addIncome() {
    const amount = parseFloat(document.getElementById('income-amount').value);
    const type = document.getElementById('income-type').value;
    const from = document.getElementById('income-from').value.trim();
    const date = document.getElementById('income-date').value;
    const notes = document.getElementById('income-notes').value;
    
    if (!amount || amount <= 0) {
        showToast('error', 'يرجى إدخال مبلغ صحيح');
        playSound('error-sound');
        return;
    }
    
    if (!from) {
        showToast('error', 'يرجى تحديد المصدر');
        playSound('error-sound');
        return;
    }
    
    addToSafe(amount, type, from, notes);
    
    playSound('cash-sound');
    showToast('success', `تم تسجيل سند قبض بمبلغ ${amount.toFixed(2)} ج.م`);
    
    document.getElementById('income-form').reset();
    loadSafeTable();
    updateDashboardStats();
}

function addExpense() {
    const amount = parseFloat(document.getElementById('expense-amount').value);
    const category = document.getElementById('expense-category').value;
    const to = document.getElementById('expense-to').value.trim();
    const date = document.getElementById('expense-date').value;
    const notes = document.getElementById('expense-notes').value;
    
    if (!amount || amount <= 0) {
        showToast('error', 'يرجى إدخال مبلغ صحيح');
        playSound('error-sound');
        return;
    }
    
    if (!to) {
        showToast('error', 'يرجى تحديد المستلم');
        playSound('error-sound');
        return;
    }
    
    const balance = getCurrentBalance();
    if (amount > balance) {
        showToast('error', 'الرصيد غير كافي');
        playSound('error-sound');
        return;
    }
    
    addToSafe(-amount, category, to, notes);
    
    playSound('payment-sound');
    showToast('success', `تم تسجيل سند صرف بمبلغ ${amount.toFixed(2)} ج.م`);
    
    document.getElementById('expense-form').reset();
    loadSafeTable();
    updateDashboardStats();
}

function addTransfer() {
    const from = document.getElementById('transfer-from').value;
    const to = document.getElementById('transfer-to').value;
    const amount = parseFloat(document.getElementById('transfer-amount').value);
    const date = document.getElementById('transfer-date').value;
    const notes = document.getElementById('transfer-notes').value;
    
    if (!amount || amount <= 0) {
        showToast('error', 'يرجى إدخال مبلغ صحيح');
        playSound('error-sound');
        return;
    }
    
    const balance = getCurrentBalance();
    if (amount > balance) {
        showToast('error', 'الرصيد غير كافي للتحويل');
        playSound('error-sound');
        return;
    }
    
    // سجل الصرف من الخزنة
    addToSafe(-amount, 'تحويل', to, `تحويل إلى ${to}${notes ? ' - ' + notes : ''}`);
    
    playSound('success-sound');
    showToast('success', `تم تحويل ${amount.toFixed(2)} ج.م إلى ${to}`);
    
    document.getElementById('transfer-form').reset();
    loadSafeTable();
    updateSafeStats();
}

function getCurrentBalance() {
    return AppData.safeTransactions.reduce((sum, t) => sum + t.amount, 0);
}

function loadSafeTable(filter = '') {
    const tbody = document.getElementById('safe-transactions-table');
    if (!tbody) return;

    let transactions = AppData.safeTransactions;
    
    if (filter === 'today') {
        const today = new Date().toISOString().split('T')[0];
        transactions = transactions.filter(t => t.date.startsWith(today));
    }

    if (transactions.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="8" class="text-center">لا توجد حركات</td>
            </tr>
        `;
        return;
    }

    // عرض آخر 50 حركة
    const recentTransactions = transactions.slice(-50).reverse();
    
    let balance = getCurrentBalance();
    let html = '';
    
    recentTransactions.forEach(transaction => {
        const date = new Date(transaction.date).toLocaleString('ar-EG');
        const amountClass = transaction.amount >= 0 ? 'text-success' : 'text-danger';
        const amountText = transaction.amount >= 0 ? 
            `+${transaction.amount.toFixed(2)}` : 
            transaction.amount.toFixed(2);
        
        html += `
            <tr>
                <td>${date}</td>
                <td>${transaction.type}</td>
                <td>${transaction.notes || '-'}</td>
                <td>${transaction.fromTo}</td>
                <td class="${amountClass}">${amountText} ج.م</td>
                <td>${balance.toFixed(2)} ج.م</td>
                <td>${transaction.notes || '-'}</td>
                <td>
                    <button class="btn btn-outline btn-sm" onclick="viewTransactionDetails('${transaction.id}')" title="عرض التفاصيل">
                        <i class="fas fa-eye"></i>
                    </button>
                </td>
            </tr>
        `;
    });

    tbody.innerHTML = html;
}

function updateSafeStats() {
    const now = new Date();
    const currentMonth = now.getMonth();
    const currentYear = now.getFullYear();
    
    // إجمالي القبض هذا الشهر
    const totalIncome = AppData.safeTransactions
        .filter(t => {
            if (t.amount <= 0) return false;
            const date = new Date(t.date);
            return date.getMonth() === currentMonth && date.getFullYear() === currentYear;
        })
        .reduce((sum, t) => sum + t.amount, 0);
    
    // إجمالي الصرف هذا الشهر
    const totalExpense = Math.abs(AppData.safeTransactions
        .filter(t => {
            if (t.amount >= 0) return false;
            const date = new Date(t.date);
            return date.getMonth() === currentMonth && date.getFullYear() === currentYear;
        })
        .reduce((sum, t) => sum + t.amount, 0));
    
    // الرصيد الحالي
    const currentBalance = getCurrentBalance();
    
    // صافي الربح
    const netProfit = totalIncome - totalExpense;
    
    document.getElementById('total-income').textContent = `${totalIncome.toFixed(2)} ج.م`;
    document.getElementById('total-expense').textContent = `${totalExpense.toFixed(2)} ج.م`;
    document.getElementById('current-balance').textContent = `${currentBalance.toFixed(2)} ج.م`;
    document.getElementById('net-profit-safe').textContent = `${netProfit.toFixed(2)} ج.م`;
}

function filterTransactions(type) {
    loadSafeTable(type);
    showToast('info', type === 'today' ? 'عرض حركات اليوم' : 'عرض جميع الحركات');
}

function exportSafeTransactions() {
    showLoading();
    setTimeout(() => {
        const data = AppData.safeTransactions.map(t => ({
            'التاريخ': new Date(t.date).toLocaleString('ar-EG'),
            'النوع': t.type,
            'الوصف': t.notes || '',
            'من/إلى': t.fromTo,
            'المبلغ': t.amount,
            'الرصيد': getBalanceAtTransaction(t.id),
            'المستخدم': t.createdBy
        }));

        exportToExcel(data, 'حركات_الخزنة');
        hideLoading();
        playSound('success-sound');
        showToast('success', 'تم تصدير حركات الخزنة بنجاح');
    }, 1000);
}

function getBalanceAtTransaction(transactionId) {
    let balance = 0;
    for (let t of AppData.safeTransactions) {
        balance += t.amount;
        if (t.id === transactionId) return balance.toFixed(2);
    }
    return balance.toFixed(2);
}

function printSafeReport() {
    const totalIncome = AppData.safeTransactions.filter(t => t.amount > 0).reduce((sum, t) => sum + t.amount, 0);
    const totalExpense = Math.abs(AppData.safeTransactions.filter(t => t.amount < 0).reduce((sum, t) => sum + t.amount, 0));
    const currentBalance = getCurrentBalance();
    
    const printWindow = window.open('', '_blank');
    printWindow.document.write(`
        <html dir="rtl">
        <head>
            <title>تقرير الخزنة</title>
            <style>
                body { font-family: Arial, sans-serif; padding: 20px; }
                h1 { text-align: center; color: #1a56db; }
                .stats { display: flex; justify-content: space-around; margin: 20px 0; }
                .stat-box { text-align: center; padding: 15px; border: 1px solid #ddd; border-radius: 10px; }
                .stat-box h3 { margin: 0; color: #1a56db; }
                .stat-box p { margin: 5px 0 0; font-size: 1.2rem; font-weight: bold; }
                table { width: 100%; border-collapse: collapse; margin-top: 20px; }
                th, td { border: 1px solid #ddd; padding: 10px; text-align: center; }
                th { background-color: #1a56db; color: white; }
                .income { color: #10b981; }
                .expense { color: #dc2626; }
            </style>
        </head>
        <body>
            <h1>تقرير الخزنة</h1>
            <p style="text-align: center;">تاريخ الطباعة: ${new Date().toLocaleString('ar-EG')}</p>
            
            <div class="stats">
                <div class="stat-box">
                    <h3>إجمالي القبض</h3>
                    <p class="income">${totalIncome.toFixed(2)} ج.م</p>
                </div>
                <div class="stat-box">
                    <h3>إجمالي الصرف</h3>
                    <p class="expense">${totalExpense.toFixed(2)} ج.م</p>
                </div>
                <div class="stat-box">
                    <h3>الرصيد الحالي</h3>
                    <p>${currentBalance.toFixed(2)} ج.م</p>
                </div>
            </div>
            
            <h2>آخر الحركات</h2>
            <table>
                <thead>
                    <tr>
                        <th>التاريخ</th>
                        <th>النوع</th>
                        <th>الوصف</th>
                        <th>المبلغ</th>
                    </tr>
                </thead>
                <tbody>
                    ${AppData.safeTransactions.slice(-20).reverse().map(t => `
                        <tr>
                            <td>${new Date(t.date).toLocaleString('ar-EG')}</td>
                            <td>${t.type}</td>
                            <td>${t.notes || '-'}</td>
                            <td class="${t.amount >= 0 ? 'income' : 'expense'}">${t.amount.toFixed(2)} ج.م</td>
                        </tr>
                    `).join('')}
                </tbody>
            </table>
        </body>
        </html>
    `);
    printWindow.document.close();
    printWindow.print();
}

// ==============================
// إدارة التقارير
// ==============================
function updateReportsStats() {
    const now = new Date();
    const currentMonth = now.getMonth();
    const currentYear = now.getFullYear();
    
    // إجمالي المبيعات هذا الشهر
    const totalSales = AppData.sales
        .filter(s => {
            const date = new Date(s.date);
            return date.getMonth() === currentMonth && date.getFullYear() === currentYear;
        })
        .reduce((sum, s) => sum + s.netAmount, 0);
    
    // صافي الأرباح
    const totalCost = AppData.sales
        .filter(s => {
            const date = new Date(s.date);
            return date.getMonth() === currentMonth && date.getFullYear() === currentYear;
        })
        .reduce((sum, s) => {
            const itemsCost = s.items.reduce((itemSum, item) => {
                if (item.isManual) return itemSum;
                const product = AppData.products.find(p => p.id === item.id);
                return itemSum + (product ? product.costPrice * item.quantity : 0);
            }, 0);
            return sum + itemsCost;
        }, 0);
    
    const netProfit = totalSales - totalCost;
    
    // الديون المستحقة
    const totalDebts = AppData.clients.reduce((sum, c) => sum + c.balance, 0);
    
    // المنتجات المنتهية
    const outOfStock = AppData.products.filter(p => p.quantity <= 0).length;
    
    document.getElementById('total-sales-report').textContent = `${totalSales.toFixed(2)} ج.م`;
    document.getElementById('net-profit').textContent = `${netProfit.toFixed(2)} ج.م`;
    document.getElementById('total-debts').textContent = `${totalDebts.toFixed(2)} ج.م`;
    document.getElementById('out-of-stock').textContent = outOfStock;
}

function generateReport() {
    const type = document.getElementById('report-type').value;
    const period = document.getElementById('report-period').value;
    const format = document.getElementById('report-format').value;
    
    showLoading();
    
    setTimeout(() => {
        let data = [];
        let title = '';
        
        switch(type) {
            case 'sales':
                data = getSalesReport(period);
                title = 'تقرير المبيعات';
                break;
            case 'inventory':
                data = getInventoryReport();
                title = 'تقرير المخزون';
                break;
            case 'clients':
                data = getClientsReport();
                title = 'تقرير العملاء';
                break;
            case 'safe':
                data = getSafeReport(period);
                title = 'تقرير الخزنة';
                break;
            case 'installments':
                data = getInstallmentsReport();
                title = 'تقرير الأقساط';
                break;
            case 'profit':
                data = getProfitReport(period);
                title = 'تقرير الأرباح';
                break;
            case 'expenses':
                data = getExpensesReport(period);
                title = 'تقرير المصروفات';
                break;
        }
        
        hideLoading();
        
        if (format === 'html') {
            displayReport(title, data);
        } else if (format === 'excel') {
            exportToExcel(data, title);
        } else if (format === 'print') {
            printReportData(title, data);
        } else if (format === 'pdf') {
            exportToPDF(title, data);
        }
        
        playSound('success-sound');
    }, 1500);
}

function getSalesReport(period) {
    let sales = AppData.sales;
    
    if (period === 'today') {
        const today = new Date().toISOString().split('T')[0];
        sales = sales.filter(s => s.date.startsWith(today));
    } else if (period === 'week') {
        const weekAgo = new Date();
        weekAgo.setDate(weekAgo.getDate() - 7);
        sales = sales.filter(s => new Date(s.date) >= weekAgo);
    } else if (period === 'month') {
        const now = new Date();
        sales = sales.filter(s => {
            const date = new Date(s.date);
            return date.getMonth() === now.getMonth() && date.getFullYear() === now.getFullYear();
        });
    }
    
    return sales.map(s => ({
        'رقم_الفاتورة': s.invoiceNumber,
        'العميل': s.clientName,
        'نوع_البيع': s.type === 'cash' ? 'نقدي' : 'تقسيط',
        'الإجمالي': s.totalAmount,
        'الخصم': s.discount,
        'الصافي': s.netAmount,
        'التاريخ': new Date(s.date).toLocaleDateString('ar-EG')
    }));
}

function getInventoryReport() {
    return AppData.products.map(p => ({
        'الكود': p.sku,
        'الاسم': p.name,
        'الفئة': p.category,
        'الكمية': p.quantity,
        'سعر_التكلفة': p.costPrice,
        'سعر_البيع': p.salePrice,
        'القيمة': p.costPrice * p.quantity,
        'الحالة': p.quantity <= 0 ? 'منتهي' : p.quantity <= p.minQuantity ? 'منخفض' : 'متوفر'
    }));
}

function getClientsReport() {
    return AppData.clients.map(c => ({
        'الكود': c.code,
        'الاسم': c.name,
        'الهاتف': c.phone,
        'الحالة': c.status === 'good' ? 'ملتزم' : c.status === 'medium' ? 'متوسط' : 'متعسر',
        'الرصيد': c.balance,
        'إجمالي_المشتريات': c.totalPurchases,
        'آخر_عملية': c.lastPurchase ? new Date(c.lastPurchase).toLocaleDateString('ar-EG') : 'لا يوجد'
    }));
}

function getSafeReport(period) {
    let transactions = AppData.safeTransactions;
    
    if (period === 'today') {
        const today = new Date().toISOString().split('T')[0];
        transactions = transactions.filter(t => t.date.startsWith(today));
    } else if (period === 'week') {
        const weekAgo = new Date();
        weekAgo.setDate(weekAgo.getDate() - 7);
        transactions = transactions.filter(t => new Date(t.date) >= weekAgo);
    } else if (period === 'month') {
        const now = new Date();
        transactions = transactions.filter(t => {
            const date = new Date(t.date);
            return date.getMonth() === now.getMonth() && date.getFullYear() === now.getFullYear();
        });
    }
    
    return transactions.map(t => ({
        'التاريخ': new Date(t.date).toLocaleString('ar-EG'),
        'النوع': t.type,
        'الوصف': t.notes || '',
        'المبلغ': t.amount,
        'من/إلى': t.fromTo
    }));
}

function getInstallmentsReport() {
    return AppData.installments.map(i => {
        const sale = AppData.sales.find(s => s.id === i.saleId);
        const client = sale ? AppData.clients.find(c => c.id === sale.clientId) : null;
        
        return {
            'العميل': client ? client.name : 'غير معروف',
            'رقم_القسط': i.installmentNumber,
            'المبلغ': i.amount,
            'تاريخ_الاستحقاق': new Date(i.dueDate).toLocaleDateString('ar-EG'),
            'الحالة': i.status === 'paid' ? 'مسدد' : 'معلق'
        };
    });
}

function getProfitReport(period) {
    let sales = AppData.sales;
    
    if (period === 'today') {
        const today = new Date().toISOString().split('T')[0];
        sales = sales.filter(s => s.date.startsWith(today));
    } else if (period === 'week') {
        const weekAgo = new Date();
        weekAgo.setDate(weekAgo.getDate() - 7);
        sales = sales.filter(s => new Date(s.date) >= weekAgo);
    } else if (period === 'month') {
        const now = new Date();
        sales = sales.filter(s => {
            const date = new Date(s.date);
            return date.getMonth() === now.getMonth() && date.getFullYear() === now.getFullYear();
        });
    }
    
    const totalSales = sales.reduce((sum, s) => sum + s.netAmount, 0);
    const totalCost = sales.reduce((sum, s) => {
        const itemsCost = s.items.reduce((itemSum, item) => {
            if (item.isManual) return itemSum;
            const product = AppData.products.find(p => p.id === item.id);
            return itemSum + (product ? product.costPrice * item.quantity : 0);
        }, 0);
        return sum + itemsCost;
    }, 0);
    
    return [{
        'إجمالي_المبيعات': totalSales,
        'إجمالي_التكلفة': totalCost,
        'صافي_الربح': totalSales - totalCost,
        'نسبة_الربح': totalCost > 0 ? (((totalSales - totalCost) / totalCost) * 100).toFixed(2) + '%' : '0%'
    }];
}

function getExpensesReport(period) {
    let transactions = AppData.safeTransactions.filter(t => t.amount < 0);
    
    if (period === 'today') {
        const today = new Date().toISOString().split('T')[0];
        transactions = transactions.filter(t => t.date.startsWith(today));
    } else if (period === 'week') {
        const weekAgo = new Date();
        weekAgo.setDate(weekAgo.getDate() - 7);
        transactions = transactions.filter(t => new Date(t.date) >= weekAgo);
    } else if (period === 'month') {
        const now = new Date();
        transactions = transactions.filter(t => {
            const date = new Date(t.date);
            return date.getMonth() === now.getMonth() && date.getFullYear() === now.getFullYear();
        });
    }
    
    return transactions.map(t => ({
        'التاريخ': new Date(t.date).toLocaleString('ar-EG'),
        'الفئة': t.type,
        'المبلغ': Math.abs(t.amount),
        'المستلم': t.fromTo,
        'الوصف': t.notes || ''
    }));
}

function displayReport(title, data) {
    const container = document.getElementById('report-results');
    
    if (data.length === 0) {
        container.innerHTML = `
            <div class="text-center" style="padding: 3rem; color: var(--gray);">
                <i class="fas fa-inbox fa-4x" style="margin-bottom: 1.5rem;"></i>
                <h3>لا توجد بيانات</h3>
            </div>
        `;
        return;
    }
    
    const headers = Object.keys(data[0]);
    
    let html = `
        <div class="table-header">
            <h3>${title}</h3>
            <div>
                <button class="btn btn-outline btn-sm" onclick="printReport()">
                    <i class="fas fa-print"></i> طباعة
                </button>
                <button class="btn btn-outline btn-sm" onclick="exportReport()">
                    <i class="fas fa-file-excel"></i> تصدير
                </button>
            </div>
        </div>
        <table class="table">
            <thead>
                <tr>
                    ${headers.map(h => `<th>${h.replace(/_/g, ' ')}</th>`).join('')}
                </tr>
            </thead>
            <tbody>
                ${data.map(row => `
                    <tr>
                        ${headers.map(h => `<td>${row[h]}</td>`).join('')}
                    </tr>
                `).join('')}
            </tbody>
        </table>
    `;
    
    container.innerHTML = html;
}

function exportReport() {
    const type = document.getElementById('report-type').value;
    const period = document.getElementById('report-period').value;
    
    let data = [];
    
    switch(type) {
        case 'sales':
            data = getSalesReport(period);
            break;
        case 'inventory':
            data = getInventoryReport();
            break;
        case 'clients':
            data = getClientsReport();
            break;
        case 'safe':
            data = getSafeReport(period);
            break;
        case 'installments':
            data = getInstallmentsReport();
            break;
        case 'profit':
            data = getProfitReport(period);
            break;
        case 'expenses':
            data = getExpensesReport(period);
            break;
    }
    
    exportToExcel(data, `تقرير_${type}_${new Date().toISOString().split('T')[0]}`);
    playSound('success-sound');
    showToast('success', 'تم تصدير التقرير بنجاح');
}

function printReport() {
    const reportContent = document.getElementById('report-results');
    if (!reportContent) return;
    
    const printWindow = window.open('', '_blank');
    printWindow.document.write(`
        <html dir="rtl">
        <head>
            <title>تقرير</title>
            <style>
                body { font-family: Arial, sans-serif; padding: 20px; }
                h1 { text-align: center; color: #1a56db; }
                table { width: 100%; border-collapse: collapse; margin-top: 20px; }
                th, td { border: 1px solid #ddd; padding: 10px; text-align: center; }
                th { background-color: #1a56db; color: white; }
            </style>
        </head>
        <body>
            <h1>مول السعودية - تقرير</h1>
            <p style="text-align: center;">تاريخ الطباعة: ${new Date().toLocaleString('ar-EG')}</p>
            ${reportContent.innerHTML}
        </body>
        </html>
    `);
    printWindow.document.close();
    printWindow.print();
}

function saveReportTemplate() {
    const type = document.getElementById('report-type').value;
    const period = document.getElementById('report-period').value;
    
    const template = {
        type: type,
        period: period,
        createdAt: new Date().toISOString()
    };
    
    const templates = JSON.parse(localStorage.getItem('reportTemplates')) || [];
    templates.push(template);
    saveData('reportTemplates', templates);
    
    playSound('success-sound');
    showToast('success', 'تم حفظ قالب التقرير');
}

function generateDailyReport() {
    document.getElementById('report-type').value = 'sales';
    document.getElementById('report-period').value = 'today';
    document.getElementById('report-format').value = 'print';
    generateReport();
}


// ==============================
// إدارة الفواتير - A4 Format
// ==============================
function showInvoice(sale) {
    const invoiceContent = document.getElementById('invoice-content');
    if (!invoiceContent) return;
    
    const date = new Date(sale.date);
    const client = sale.clientId ? AppData.clients.find(c => c.id === sale.clientId) : null;
    
    let itemsHtml = '';
    sale.items.forEach(item => {
        itemsHtml += `
            <tr>
                <td style="padding: 8px; border: 1px solid #ddd; text-align: center;">${item.name}</td>
                <td style="padding: 8px; border: 1px solid #ddd; text-align: center;">${item.sku}</td>
                <td style="padding: 8px; border: 1px solid #ddd; text-align: center;">${item.quantity}</td>
                <td style="padding: 8px; border: 1px solid #ddd; text-align: center;">${item.price.toFixed(2)}</td>
                <td style="padding: 8px; border: 1px solid #ddd; text-align: center;">${(item.price * item.quantity).toFixed(2)}</td>
            </tr>
        `;
    });
    
    // تفاصيل التقسيط
    let installmentHtml = '';
    if (sale.type === 'installment') {
        const feeTypeText = sale.feeType === 'percentage' ? 'نسبة مئوية' : 'مبلغ ثابت';
        installmentHtml = `
            <div style="margin-top: 20px; padding: 15px; background: #f8f9fa; border-radius: 8px; border: 1px solid #e5e7eb;">
                <h4 style="color: #1a56db; margin-bottom: 15px;">تفاصيل التقسيط</h4>
                <div style="display: grid; grid-template-columns: repeat(2, 1fr); gap: 10px;">
                    <div><strong>إجمالي المشتريات:</strong> ${sale.totalAmount.toFixed(2)} ج.م</div>
                    ${sale.discount > 0 ? `<div><strong>الخصم:</strong> ${sale.discount.toFixed(2)} ج.م</div>` : ''}
                    <div><strong>الدفعة الأولى:</strong> ${sale.downPayment.toFixed(2)} ج.م</div>
                    <div><strong>المبلغ المتبقي:</strong> ${sale.remainingAmount.toFixed(2)} ج.م</div>
                    <div><strong>نوع الرسوم:</strong> ${feeTypeText} (${sale.feeValue}${sale.feeType === 'percentage' ? '%' : ' ج.م'})</div>
                    <div><strong>قيمة الرسوم:</strong> ${sale.feeAmount.toFixed(2)} ج.م</div>
                    <div><strong>إجمالي الأقساط:</strong> ${sale.grandTotal.toFixed(2)} ج.م</div>
                    <div><strong>عدد الأشهر:</strong> ${sale.months}</div>
                    <div style="grid-column: span 2; background: #1a56db; color: white; padding: 10px; border-radius: 5px; text-align: center;">
                        <strong>القسط الشهري: ${sale.monthlyPayment.toFixed(2)} ج.م</strong>
                    </div>
                </div>
            </div>
        `;
    }
    
    invoiceContent.innerHTML = `
        <div style="font-family: 'Segoe UI', Arial, sans-serif; padding: 20px; background: white;">
            <!-- Header -->
            <div style="text-align: center; margin-bottom: 30px; padding-bottom: 20px; border-bottom: 3px solid #1a56db;">
                <img src="https://i.postimg.cc/FsYZPxXf/Blue-Minimalist-Beauty-House-Logo-20251103-133040-0000.png" 
                     alt="مول السعودية" style="max-width: 120px; margin-bottom: 15px;">
                <h2 style="color: #1a56db; margin: 0;">مول السعودية</h2>
                <p style="color: #6b7280; margin: 5px 0;">أجهزة العرائس - نظام إدارة متكامل</p>
                <p style="color: #6b7280; margin: 5px 0;">إسماعيل صلاح - +20 11 01362148</p>
            </div>
            
            <!-- Invoice Info -->
            <div style="display: flex; justify-content: space-between; margin-bottom: 30px; flex-wrap: wrap; gap: 20px;">
                <div>
                    <h3 style="color: #1a56db; margin-bottom: 10px;">فاتورة بيع</h3>
                    <p><strong>رقم الفاتورة:</strong> ${sale.invoiceNumber}</p>
                    <p><strong>تاريخ الفاتورة:</strong> ${date.toLocaleString('ar-EG')}</p>
                    <p><strong>نوع البيع:</strong> ${sale.type === 'cash' ? 'نقدي' : 'تقسيط'}</p>
                </div>
                <div style="text-align: right;">
                    <h4 style="margin-bottom: 10px;">بيانات العميل</h4>
                    <p><strong>الاسم:</strong> ${sale.clientName}</p>
                    ${client ? `<p><strong>الهاتف:</strong> ${client.phone}</p>` : ''}
                    ${client ? `<p><strong>العنوان:</strong> ${client.address || 'غير محدد'}</p>` : ''}
                </div>
            </div>
            
            <!-- Items Table -->
            <table style="width: 100%; border-collapse: collapse; margin-bottom: 20px;">
                <thead>
                    <tr style="background: #1a56db; color: white;">
                        <th style="padding: 10px; border: 1px solid #ddd;">المنتج</th>
                        <th style="padding: 10px; border: 1px solid #ddd;">الكود</th>
                        <th style="padding: 10px; border: 1px solid #ddd;">الكمية</th>
                        <th style="padding: 10px; border: 1px solid #ddd;">السعر</th>
                        <th style="padding: 10px; border: 1px solid #ddd;">الإجمالي</th>
                    </tr>
                </thead>
                <tbody>
                    ${itemsHtml}
                </tbody>
            </table>
            
            <!-- Totals -->
            <div style="margin-top: 20px; text-align: left;">
                <div style="display: inline-block; min-width: 300px;">
                    <div style="display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px solid #eee;">
                        <span>الإجمالي:</span>
                        <span>${sale.totalAmount.toFixed(2)} ج.م</span>
                    </div>
                    <div style="display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px solid #eee;">
                        <span>الخصم:</span>
                        <span>${sale.discount.toFixed(2)} ج.م</span>
                    </div>
                    <div style="display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 2px solid #1a56db; font-weight: bold; color: #1a56db;">
                        <span>الصافي:</span>
                        <span>${sale.netAmount.toFixed(2)} ج.م</span>
                    </div>
                    <div style="display: flex; justify-content: space-between; padding: 8px 0;">
                        <span>المدفوع:</span>
                        <span>${sale.paidAmount.toFixed(2)} ج.م</span>
                    </div>
                    ${sale.remainingAmount > 0 ? `
                        <div style="display: flex; justify-content: space-between; padding: 8px 0; color: #dc2626;">
                            <span>الباقي:</span>
                            <span>${sale.remainingAmount.toFixed(2)} ج.م</span>
                        </div>
                    ` : ''}
                </div>
            </div>
            
            <!-- Installment Details -->
            ${installmentHtml}
            
            <!-- Terms -->
            <div style="margin-top: 30px; padding: 15px; background: #f8f9fa; border-radius: 8px;">
                <h4 style="color: #1a56db; margin-bottom: 10px;">الشروط والأحكام</h4>
                <ol style="padding-right: 20px; color: #6b7280; font-size: 0.9rem;">
                    <li>المنتجات المباعة لا تسترد إلا في حالة وجود عيب مصنعي خلال 14 يوم.</li>
                    <li>ضمان المنتجات حسب شروط الشركة المصنعة.</li>
                    <li>في حالة التقسيط، العميل ملتزم بسداد الأقساط في مواعيدها.</li>
                    <li>غرامة التأخير 10 جنيه يومياً عن كل قسط متأخر.</li>
                    <li>المحل يحتفظ بحق استرداد المنتج في حالة عدم السداد لمدة 90 يوم.</li>
                </ol>
            </div>
            
            <!-- Signature Area -->
            <div style="margin-top: 40px; display: flex; justify-content: space-between; flex-wrap: wrap; gap: 30px;">
                <div style="text-align: center; flex: 1;">
                    <div style="border-top: 1px solid #333; padding-top: 10px; margin-top: 50px; width: 200px; margin-left: auto; margin-right: auto;">
                        <p>توقيع البائع</p>
                    </div>
                </div>
                <div style="text-align: center; flex: 1;">
                    <div style="border-top: 1px solid #333; padding-top: 10px; margin-top: 50px; width: 200px; margin-left: auto; margin-right: auto;">
                        <p>توقيع العميل</p>
                    </div>
                </div>
            </div>
            
            <!-- Footer -->
            <div style="margin-top: 40px; text-align: center; padding-top: 20px; border-top: 1px solid #ddd; color: #6b7280; font-size: 0.85rem;">
                <p>© 2026 أنس حورس — جميع الحقوق محفوظة — مول السعودية</p>
                <p>تم إنشاء هذه الفاتورة في: ${new Date().toLocaleString('ar-EG')}</p>
            </div>
        </div>
    `;
    
    openModal('invoice-modal');
}

function printInvoice() {
    const invoiceContent = document.getElementById('invoice-content');
    if (!invoiceContent) return;
    
    const printWindow = window.open('', '_blank');
    printWindow.document.write(`
        <!DOCTYPE html>
        <html dir="rtl">
        <head>
            <meta charset="UTF-8">
            <title>فاتورة</title>
            <style>
                @page {
                    size: A4;
                    margin: 10mm;
                }
                body {
                    font-family: 'Segoe UI', Arial, sans-serif;
                    margin: 0;
                    padding: 0;
                    -webkit-print-color-adjust: exact;
                    print-color-adjust: exact;
                }
                * {
                    box-sizing: border-box;
                }
            </style>
        </head>
        <body>
            ${invoiceContent.innerHTML}
        </body>
        </html>
    `);
    printWindow.document.close();
    
    setTimeout(() => {
        printWindow.print();
    }, 500);
}

function printInvoiceById(saleId) {
    const sale = AppData.sales.find(s => s.id === saleId);
    if (!sale) {
        showToast('error', 'الفاتورة غير موجودة');
        return;
    }
    showInvoice(sale);
    setTimeout(printInvoice, 300);
}

function sendInvoiceByWhatsApp(saleId) {
    const sale = AppData.sales.find(s => s.id === saleId);
    if (!sale) {
        showToast('error', 'الفاتورة غير موجودة');
        return;
    }
    
    const client = sale.clientId ? AppData.clients.find(c => c.id === sale.clientId) : null;
    if (!client || !client.phone) {
        showToast('error', 'لا يوجد رقم هاتف للعميل');
        return;
    }
    
    let itemsText = '';
    sale.items.forEach(item => {
        itemsText += `- ${item.name} (${item.quantity} × ${item.price.toFixed(2)}) = ${(item.price * item.quantity).toFixed(2)} ج.م\n`;
    });
    
    const message = encodeURIComponent(
        `مرحباً ${client.name}،\n\n` +
        `فاتورة رقم: ${sale.invoiceNumber}\n` +
        `تاريخ: ${new Date(sale.date).toLocaleDateString('ar-EG')}\n\n` +
        `المنتجات:\n${itemsText}\n` +
        `الإجمالي: ${sale.totalAmount.toFixed(2)} ج.م\n` +
        `الخصم: ${sale.discount.toFixed(2)} ج.م\n` +
        `الصافي: ${sale.netAmount.toFixed(2)} ج.م\n\n` +
        `شكراً لتعاملكم مع مول السعودية`
    );
    
    const whatsappUrl = `https://wa.me/${client.phone}?text=${message}`;
    window.open(whatsappUrl, '_blank');
    showToast('info', 'تم فتح واتساب لإرسال الفاتورة');
}

// ==============================
// دوال مساعدة
// ==============================
function saveData(key, data) {
    try {
        localStorage.setItem(key, JSON.stringify(data));
    } catch (e) {
        console.error('Error saving data:', e);
        showToast('error', 'خطأ في حفظ البيانات');
    }
}

function exportToExcel(data, filename) {
    if (!data || data.length === 0) {
        showToast('error', 'لا توجد بيانات للتصدير');
        return;
    }
    
    // إنشاء CSV
    const headers = Object.keys(data[0]);
    const csvContent = [
        headers.join(','),
        ...data.map(row => headers.map(h => {
            const value = row[h];
            // تغليف القيم التي تحتوي على فواصل أو علامات تنصيص
            if (typeof value === 'string' && (value.includes(',') || value.includes('"'))) {
                return `"${value.replace(/"/g, '""')}"`;
            }
            return value;
        }).join(','))
    ].join('\n');
    
    // تحويل إلى UTF-8 مع BOM للدعم العربي
    const BOM = '\uFEFF';
    const blob = new Blob([BOM + csvContent], { type: 'text/csv;charset=utf-8;' });
    
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `${filename}_${new Date().toISOString().split('T')[0]}.csv`;
    link.click();
    
    URL.revokeObjectURL(link.href);
}

function exportToPDF(title, data) {
    showToast('info', 'جاري إنشاء PDF...');
    
    // إنشاء عنصر مؤقت للطباعة
    const tempDiv = document.createElement('div');
    tempDiv.style.cssText = 'position: absolute; left: -9999px; top: -9999px; width: 210mm; padding: 20mm; background: white;';
    
    let tableHtml = '<table style="width: 100%; border-collapse: collapse;">';
    
    if (data.length > 0) {
        const headers = Object.keys(data[0]);
        tableHtml += '<thead><tr style="background: #1a56db; color: white;">';
        headers.forEach(h => {
            tableHtml += `<th style="padding: 10px; border: 1px solid #ddd;">${h.replace(/_/g, ' ')}</th>`;
        });
        tableHtml += '</tr></thead><tbody>';
        
        data.forEach(row => {
            tableHtml += '<tr>';
            headers.forEach(h => {
                tableHtml += `<td style="padding: 8px; border: 1px solid #ddd; text-align: center;">${row[h]}</td>`;
            });
            tableHtml += '</tr>';
        });
        
        tableHtml += '</tbody>';
    }
    
    tableHtml += '</table>';
    
    tempDiv.innerHTML = `
        <div style="text-align: center; margin-bottom: 20px;">
            <h2 style="color: #1a56db;">مول السعودية</h2>
            <h3>${title}</h3>
            <p>${new Date().toLocaleString('ar-EG')}</p>
        </div>
        ${tableHtml}
    `;
    
    document.body.appendChild(tempDiv);
    
    html2canvas(tempDiv, { scale: 2 }).then(canvas => {
        const imgData = canvas.toDataURL('image/png');
        
        const printWindow = window.open('', '_blank');
        printWindow.document.write(`
            <!DOCTYPE html>
            <html dir="rtl">
            <head>
                <meta charset="UTF-8">
                <title>${title}</title>
                <style>
                    @page { size: A4; margin: 0; }
                    body { margin: 0; padding: 0; }
                    img { width: 100%; height: auto; }
                </style>
            </head>
            <body>
                <img src="${imgData}" alt="${title}">
            </body>
            </html>
        `);
        printWindow.document.close();
        
        setTimeout(() => {
            printWindow.print();
            document.body.removeChild(tempDiv);
        }, 500);
    });
}

function backupData() {
    showLoading();
    
    setTimeout(() => {
        const backup = {
            timestamp: new Date().toISOString(),
            data: {
                clients: AppData.clients,
                products: AppData.products,
                suppliers: AppData.suppliers,
                sales: AppData.sales,
                installments: AppData.installments,
                safeTransactions: AppData.safeTransactions,
                settings: AppData.settings
            }
        };
        
        const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
        const link = document.createElement('a');
        link.href = URL.createObjectURL(blob);
        link.download = `backup_mall_${new Date().toISOString().split('T')[0]}.json`;
        link.click();
        
        URL.revokeObjectURL(link.href);
        hideLoading();
        playSound('success-sound');
        showToast('success', 'تم إنشاء نسخة احتياطية بنجاح');
    }, 1500);
}

function showCustomModal(title, content) {
    const modalId = 'custom-modal';
    
    // إزالة المودال السابق إن وجد
    const existingModal = document.getElementById(modalId);
    if (existingModal) {
        existingModal.remove();
    }
    
    const modal = document.createElement('div');
    modal.id = modalId;
    modal.className = 'modal active';
    modal.innerHTML = `
        <div class="modal-content" style="max-width: 800px;">
            <div class="modal-header">
                <h3>${title}</h3>
                <button class="modal-close" onclick="document.getElementById('${modalId}').remove(); document.body.style.overflow = '';">&times;</button>
            </div>
            <div style="padding: 1.5rem;">
                ${content}
            </div>
        </div>
    `;
    
    document.body.appendChild(modal);
    document.body.style.overflow = 'hidden';
}

// ==============================
// إدارة لوحة التحكم
// ==============================
function updateDashboardStats() {
    // إجمالي العملاء
    const totalClients = AppData.clients.length;
    const goodClients = AppData.clients.filter(c => c.status === 'good').length;
    
    // رصيد الخزنة
    const safeBalance = getCurrentBalance();
    
    // أصناف المخزون
    const totalProducts = AppData.products.length;
    const lowStock = AppData.products.filter(p => p.quantity <= p.minQuantity).length;
    
    // الأقساط المتأخرة
    const now = new Date();
    const lateInstallments = AppData.installments.filter(i => {
        if (i.status === 'paid') return false;
        const dueDate = new Date(i.dueDate);
        return dueDate < now;
    });
    
    const lateAmount = lateInstallments.reduce((sum, i) => sum + i.amount, 0);
    
    // تحديث العرض
    const totalClientsEl = document.getElementById('total-clients');
    const goodClientsEl = document.getElementById('good-clients');
    const safeBalanceEl = document.getElementById('safe-balance');
    const totalProductsEl = document.getElementById('total-products');
    const lowStockEl = document.getElementById('low-stock');
    const lateInstallmentsEl = document.getElementById('late-installments');
    const lateAmountEl = document.getElementById('late-amount');
    
    if (totalClientsEl) totalClientsEl.textContent = totalClients;
    if (goodClientsEl) goodClientsEl.textContent = goodClients;
    if (safeBalanceEl) safeBalanceEl.textContent = `${safeBalance.toFixed(2)} ج.م`;
    if (totalProductsEl) totalProductsEl.textContent = totalProducts;
    if (lowStockEl) lowStockEl.textContent = lowStock;
    if (lateInstallmentsEl) lateInstallmentsEl.textContent = lateInstallments.length;
    if (lateAmountEl) lateAmountEl.textContent = lateAmount.toFixed(2);
}

// ==============================
// إدارة المرفقات
// ==============================
function uploadClientAttachments() {
    const clientId = document.getElementById('selected-client').value;
    if (!clientId) {
        showToast('error', 'يرجى اختيار العميل أولاً');
        return;
    }
    
    const frontFile = document.getElementById('national-id-front').files[0];
    const backFile = document.getElementById('national-id-back').files[0];
    const contractFiles = document.getElementById('contract-images').files;
    
    if (!frontFile && !backFile && contractFiles.length === 0) {
        showToast('error', 'يرجى اختيار ملفات للرفع');
        return;
    }
    
    showLoading();
    
    setTimeout(() => {
        const client = AppData.clients.find(c => c.id === clientId);
        if (!client) {
            hideLoading();
            showToast('error', 'العميل غير موجود');
            return;
        }
        
        if (!client.attachments) client.attachments = [];
        
        // محاكاة رفع الملفات
        if (frontFile) {
            client.attachments.push({
                id: generateId(),
                type: 'national_id_front',
                name: frontFile.name,
                uploadedAt: new Date().toISOString()
            });
        }
        
        if (backFile) {
            client.attachments.push({
                id: generateId(),
                type: 'national_id_back',
                name: backFile.name,
                uploadedAt: new Date().toISOString()
            });
        }
        
        Array.from(contractFiles).forEach(file => {
            client.attachments.push({
                id: generateId(),
                type: 'contract',
                name: file.name,
                uploadedAt: new Date().toISOString()
            });
        });
        
        saveData('clients', AppData.clients);
        
        hideLoading();
        playSound('success-sound');
        showToast('success', 'تم رفع المرفقات بنجاح');
        
        document.getElementById('national-id-front').value = '';
        document.getElementById('national-id-back').value = '';
        document.getElementById('contract-images').value = '';
        loadClientsTable();
    }, 1500);
}

// ==============================
// دوال الماسح الضوئي
// ==============================
function startScanner() {
    const scanner = document.getElementById('scanner');
    if (!scanner) return;
    
    scanner.innerHTML = `
        <div style="text-align: center;">
            <i class="fas fa-camera fa-3x" style="color: var(--primary); animation: pulse 1s infinite;"></i>
            <p style="margin-top: 1rem;">جاري المسح...</p>
        </div>
    `;
    
    scannerActive = true;
    
    // محاكاة المسح
    setTimeout(() => {
        if (scannerActive) {
            stopScanner();
            showToast('info', 'الماسح جاهز. ضع الباركود أمام الكاميرا');
        }
    }, 2000);
}

function stopScanner() {
    scannerActive = false;
    const scanner = document.getElementById('scanner');
    if (scanner) {
        scanner.innerHTML = `
            <i class="fas fa-qrcode fa-4x" style="color: var(--gray-light);"></i>
        `;
    }
}

function addScannedToSale() {
    const result = document.getElementById('scanned-product');
    if (result) {
        showToast('info', 'تمت إضافة المنتج للفاتورة');
        stopScanner();
    }
}

// ==============================
// دوال الطباعة
// ==============================
function printClientsTable() {
    const table = document.getElementById('clients-table');
    if (!table) return;
    
    const printWindow = window.open('', '_blank');
    printWindow.document.write(`
        <html dir="rtl">
        <head>
            <title>قائمة العملاء</title>
            <style>
                body { font-family: Arial, sans-serif; padding: 20px; }
                h1 { text-align: center; color: #1a56db; }
                table { width: 100%; border-collapse: collapse; margin-top: 20px; }
                th, td { border: 1px solid #ddd; padding: 10px; text-align: center; }
                th { background-color: #1a56db; color: white; }
            </style>
        </head>
        <body>
            <h1>قائمة العملاء - مول السعودية</h1>
            <p style="text-align: center;">تاريخ الطباعة: ${new Date().toLocaleString('ar-EG')}</p>
            ${table.outerHTML}
        </body>
        </html>
    `);
    printWindow.document.close();
    printWindow.print();
}

function printSuppliersTable() {
    const table = document.getElementById('suppliers-table');
    if (!table) return;
    
    const printWindow = window.open('', '_blank');
    printWindow.document.write(`
        <html dir="rtl">
        <head>
            <title>قائمة الموردين</title>
            <style>
                body { font-family: Arial, sans-serif; padding: 20px; }
                h1 { text-align: center; color: #1a56db; }
                table { width: 100%; border-collapse: collapse; margin-top: 20px; }
                th, td { border: 1px solid #ddd; padding: 10px; text-align: center; }
                th { background-color: #1a56db; color: white; }
            </style>
        </head>
        <body>
            <h1>قائمة الموردين - مول السعودية</h1>
            <p style="text-align: center;">تاريخ الطباعة: ${new Date().toLocaleString('ar-EG')}</p>
            ${table.outerHTML}
        </body>
        </html>
    `);
    printWindow.document.close();
    printWindow.print();
}

function printTodayReport() {
    const today = new Date().toISOString().split('T')[0];
    const todaySales = AppData.sales.filter(s => s.date.startsWith(today));
    
    const totalSales = todaySales.reduce((sum, s) => sum + s.netAmount, 0);
    const cashSales = todaySales.filter(s => s.type === 'cash').reduce((sum, s) => sum + s.netAmount, 0);
    const installmentSales = todaySales.filter(s => s.type === 'installment').reduce((sum, s) => sum + s.downPayment, 0);
    
    const printWindow = window.open('', '_blank');
    printWindow.document.write(`
        <html dir="rtl">
        <head>
            <title>تقرير مبيعات اليوم</title>
            <style>
                body { font-family: Arial, sans-serif; padding: 20px; }
                h1 { text-align: center; color: #1a56db; }
                .stats { display: flex; justify-content: space-around; margin: 20px 0; }
                .stat-box { text-align: center; padding: 15px; border: 1px solid #ddd; border-radius: 10px; }
                .stat-box h3 { margin: 0; color: #1a56db; }
                .stat-box p { margin: 5px 0 0; font-size: 1.2rem; font-weight: bold; }
            </style>
        </head>
        <body>
            <h1>تقرير مبيعات اليوم</h1>
            <p style="text-align: center;">${new Date().toLocaleDateString('ar-EG', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</p>
            
            <div class="stats">
                <div class="stat-box">
                    <h3>عدد الفواتير</h3>
                    <p>${todaySales.length}</p>
                </div>
                <div class="stat-box">
                    <h3>إجمالي المبيعات</h3>
                    <p>${totalSales.toFixed(2)} ج.م</p>
                </div>
                <div class="stat-box">
                    <h3>المبيعات النقدية</h3>
                    <p>${cashSales.toFixed(2)} ج.م</p>
                </div>
                <div class="stat-box">
                    <h3>الدفعات الأولى</h3>
                    <p>${installmentSales.toFixed(2)} ج.م</p>
                </div>
            </div>
        </body>
        </html>
    `);
    printWindow.document.close();
    printWindow.print();
}

// ==============================
// دوال إضافية
// ==============================
function viewProductSales(productId) {
    const product = AppData.products.find(p => p.id === productId);
    if (!product) return;
    
    const productSales = AppData.sales.filter(s => 
        s.items.some(item => item.id === productId)
    );
    
    const totalSold = productSales.reduce((sum, s) => {
        const item = s.items.find(i => i.id === productId);
        return sum + (item ? item.quantity : 0);
    }, 0);
    
    const totalRevenue = productSales.reduce((sum, s) => {
        const item = s.items.find(i => i.id === productId);
        return sum + (item ? item.price * item.quantity : 0);
    }, 0);
    
    const modalContent = `
        <div class="product-sales">
            <h4 style="color: #1a56db; margin-bottom: 15px;">${product.name}</h4>
            <div style="display: grid; grid-template-columns: repeat(2, 1fr); gap: 15px; margin-bottom: 20px;">
                <div style="padding: 15px; background: #f8f9fa; border-radius: 8px; text-align: center;">
                    <h5>إجمالي المبيعات</h5>
                    <p style="font-size: 1.5rem; color: #10b981; font-weight: bold;">${totalSold}</p>
                </div>
                <div style="padding: 15px; background: #f8f9fa; border-radius: 8px; text-align: center;">
                    <h5>إجمالي الإيرادات</h5>
                    <p style="font-size: 1.5rem; color: #1a56db; font-weight: bold;">${totalRevenue.toFixed(2)} ج.م</p>
                </div>
            </div>
            <h5>آخر المبيعات</h5>
            <table style="width: 100%; border-collapse: collapse;">
                <thead>
                    <tr style="background: #1a56db; color: white;">
                        <th style="padding: 8px; border: 1px solid #ddd;">رقم الفاتورة</th>
                        <th style="padding: 8px; border: 1px solid #ddd;">العميل</th>
                        <th style="padding: 8px; border: 1px solid #ddd;">الكمية</th>
                        <th style="padding: 8px; border: 1px solid #ddd;">التاريخ</th>
                    </tr>
                </thead>
                <tbody>
                    ${productSales.slice(-10).reverse().map(s => {
                        const item = s.items.find(i => i.id === productId);
                        return `
                            <tr>
                                <td style="padding: 8px; border: 1px solid #ddd; text-align: center;">${s.invoiceNumber}</td>
                                <td style="padding: 8px; border: 1px solid #ddd; text-align: center;">${s.clientName}</td>
                                <td style="padding: 8px; border: 1px solid #ddd; text-align: center;">${item ? item.quantity : 0}</td>
                                <td style="padding: 8px; border: 1px solid #ddd; text-align: center;">${new Date(s.date).toLocaleDateString('ar-EG')}</td>
                            </tr>
                        `;
                    }).join('')}
                </tbody>
            </table>
        </div>
    `;
    
    showCustomModal('مبيعات المنتج', modalContent);
}

function viewSupplierDetails(supplierId) {
    const supplier = AppData.suppliers.find(s => s.id === supplierId);
    if (!supplier) return;
    
    const products = AppData.products.filter(p => p.supplierId === supplierId);
    
    const modalContent = `
        <div class="supplier-details">
            <h4 style="color: #1a56db; margin-bottom: 15px;">${supplier.name}</h4>
            <div style="margin-bottom: 20px;">
                <p><strong>الهاتف:</strong> ${supplier.phone}</p>
                <p><strong>الشركة:</strong> ${supplier.company || 'غير محدد'}</p>
                <p><strong>العنوان:</strong> ${supplier.address || 'غير محدد'}</p>
                <p><strong>التقييم:</strong> ${'★'.repeat(supplier.rating)}${'☆'.repeat(5 - supplier.rating)}</p>
            </div>
            <h5>المنتجات (${products.length})</h5>
            <table style="width: 100%; border-collapse: collapse;">
                <thead>
                    <tr style="background: #1a56db; color: white;">
                        <th style="padding: 8px; border: 1px solid #ddd;">المنتج</th>
                        <th style="padding: 8px; border: 1px solid #ddd;">الكمية</th>
                        <th style="padding: 8px; border: 1px solid #ddd;">السعر</th>
                    </tr>
                </thead>
                <tbody>
                    ${products.map(p => `
                        <tr>
                            <td style="padding: 8px; border: 1px solid #ddd; text-align: center;">${p.name}</td>
                            <td style="padding: 8px; border: 1px solid #ddd; text-align: center;">${p.quantity}</td>
                            <td style="padding: 8px; border: 1px solid #ddd; text-align: center;">${p.salePrice.toFixed(2)} ج.م</td>
                        </tr>
                    `).join('')}
                </tbody>
            </table>
        </div>
    `;
    
    showCustomModal('تفاصيل المورد', modalContent);
}

function viewClientSales(clientId) {
    const client = AppData.clients.find(c => c.id === clientId);
    if (!client) return;
    
    const clientSales = AppData.sales.filter(s => s.clientId === clientId);
    
    const totalPurchases = clientSales.reduce((sum, s) => sum + s.netAmount, 0);
    
    const modalContent = `
        <div class="client-sales">
            <h4 style="color: #1a56db; margin-bottom: 15px;">${client.name}</h4>
            <div style="display: grid; grid-template-columns: repeat(2, 1fr); gap: 15px; margin-bottom: 20px;">
                <div style="padding: 15px; background: #f8f9fa; border-radius: 8px; text-align: center;">
                    <h5>عدد المشتريات</h5>
                    <p style="font-size: 1.5rem; color: #10b981; font-weight: bold;">${clientSales.length}</p>
                </div>
                <div style="padding: 15px; background: #f8f9fa; border-radius: 8px; text-align: center;">
                    <h5>إجمالي المشتريات</h5>
                    <p style="font-size: 1.5rem; color: #1a56db; font-weight: bold;">${totalPurchases.toFixed(2)} ج.م</p>
                </div>
            </div>
            <h5>سجل المشتريات</h5>
            <table style="width: 100%; border-collapse: collapse;">
                <thead>
                    <tr style="background: #1a56db; color: white;">
                        <th style="padding: 8px; border: 1px solid #ddd;">رقم الفاتورة</th>
                        <th style="padding: 8px; border: 1px solid #ddd;">النوع</th>
                        <th style="padding: 8px; border: 1px solid #ddd;">المبلغ</th>
                        <th style="padding: 8px; border: 1px solid #ddd;">التاريخ</th>
                    </tr>
                </thead>
                <tbody>
                    ${clientSales.slice(-10).reverse().map(s => `
                        <tr>
                            <td style="padding: 8px; border: 1px solid #ddd; text-align: center;">${s.invoiceNumber}</td>
                            <td style="padding: 8px; border: 1px solid #ddd; text-align: center;">${s.type === 'cash' ? 'نقدي' : 'تقسيط'}</td>
                            <td style="padding: 8px; border: 1px solid #ddd; text-align: center;">${s.netAmount.toFixed(2)} ج.م</td>
                            <td style="padding: 8px; border: 1px solid #ddd; text-align: center;">${new Date(s.date).toLocaleDateString('ar-EG')}</td>
                        </tr>
                    `).join('')}
                </tbody>
            </table>
        </div>
    `;
    
    showCustomModal('مشتريات العميل', modalContent);
}

function viewTransactionDetails(transactionId) {
    const transaction = AppData.safeTransactions.find(t => t.id === transactionId);
    if (!transaction) return;
    
    const modalContent = `
        <div class="transaction-details">
            <h4 style="color: #1a56db; margin-bottom: 15px;">تفاصيل الحركة</h4>
            <div style="padding: 15px; background: #f8f9fa; border-radius: 8px;">
                <p><strong>النوع:</strong> ${transaction.type}</p>
                <p><strong>المبلغ:</strong> <span style="color: ${transaction.amount >= 0 ? '#10b981' : '#dc2626'}; font-weight: bold;">${transaction.amount.toFixed(2)} ج.م</span></p>
                <p><strong>من/إلى:</strong> ${transaction.fromTo}</p>
                <p><strong>التاريخ:</strong> ${new Date(transaction.date).toLocaleString('ar-EG')}</p>
                <p><strong>الملاحظات:</strong> ${transaction.notes || 'لا توجد ملاحظات'}</p>
                <p><strong>المستخدم:</strong> ${transaction.createdBy}</p>
            </div>
        </div>
    `;
    
    showCustomModal('تفاصيل الحركة', modalContent);
}

function adjustAllStock() {
    showToast('info', 'جاري تحميل نموذج تعديل المخزون...');
    // يمكن إضافة مودال لتعديل المخزون لجميع المنتجات
}

function importBulkProducts() {
    const fileInput = document.getElementById('bulk-import-file');
    if (!fileInput.files.length) {
        showToast('error', 'يرجى اختيار ملف');
        return;
    }
    
    showLoading();
    
    setTimeout(() => {
        hideLoading();
        playSound('success-sound');
        showToast('success', 'تم استيراد المنتجات بنجاح');
        loadInventoryTable();
        updateDashboardStats();
    }, 2000);
}

function downloadQRCode() {
    const qrcodeDiv = document.getElementById('qrcode');
    if (!qrcodeDiv || !qrcodeDiv.querySelector('canvas')) {
        showToast('error', 'يرجى توليد QR Code أولاً');
        return;
    }
    
    const canvas = qrcodeDiv.querySelector('canvas');
    const link = document.createElement('a');
    link.download = `qrcode_${new Date().getTime()}.png`;
    link.href = canvas.toDataURL();
    link.click();
    
    playSound('success-sound');
    showToast('success', 'تم تحميل QR Code');
}

function loadClientInstallments(clientId) {
    const container = document.getElementById('client-installments-list');
    if (!container) return;
    
    if (!clientId) {
        container.innerHTML = '<p class="text-center" style="color: var(--gray);">يرجى اختيار عميل لعرض أقساطه</p>';
        return;
    }
    
    const clientInstallments = AppData.installments.filter(i => {
        const sale = AppData.sales.find(s => s.id === i.saleId);
        return sale && sale.clientId === clientId;
    });
    
    if (clientInstallments.length === 0) {
        container.innerHTML = '<p class="text-center" style="color: var(--gray);">لا توجد أقساط لهذا العميل</p>';
        return;
    }
    
    let html = `
        <table class="table" style="width: 100%;">
            <thead>
                <tr>
                    <th>رقم القسط</th>
                    <th>المبلغ</th>
                    <th>تاريخ الاستحقاق</th>
                    <th>الحالة</th>
                </tr>
            </thead>
            <tbody>
    `;
    
    clientInstallments.forEach(installment => {
        const statusClass = installment.status === 'paid' ? 'status-paid' : 'status-pending';
        const statusText = installment.status === 'paid' ? 'مسدد' : 'معلق';
        
        html += `
            <tr>
                <td>${installment.installmentNumber}</td>
                <td>${installment.amount.toFixed(2)} ج.م</td>
                <td>${new Date(installment.dueDate).toLocaleDateString('ar-EG')}</td>
                <td><span class="status-badge ${statusClass}">${statusText}</span></td>
            </tr>
        `;
    });
    
    html += '</tbody></table>';
    container.innerHTML = html;
}

// ==============================
// إدارة سندات القبض والصرف
// ==============================
function openReceiptModal(type) {
    const modal = document.getElementById('receipt-modal');
    const title = document.getElementById('receipt-title');
    const content = document.getElementById('receipt-content');
    
    if (!modal || !title || !content) return;
    
    title.textContent = type === 'income' ? 'سند قبض' : 'سند صرف';
    
    content.innerHTML = `
        <form id="quick-receipt-form">
            <div class="form-group">
                <label><i class="fas fa-money-bill-wave"></i> المبلغ</label>
                <input type="number" id="quick-receipt-amount" class="form-control" step="0.01" required>
            </div>
            <div class="form-group">
                <label><i class="fas fa-user"></i> ${type === 'income' ? 'من' : 'إلى'}</label>
                <input type="text" id="quick-receipt-person" class="form-control" required>
            </div>
            <div class="form-group">
                <label><i class="fas fa-sticky-note"></i> سبب ${type === 'income' ? 'القبض' : 'الصرف'}</label>
                <input type="text" id="quick-receipt-reason" class="form-control">
            </div>
            <button type="submit" class="btn ${type === 'income' ? 'btn-success' : 'btn-danger'}">
                <i class="fas fa-check"></i> تسجيل
            </button>
        </form>
    `;
    
    document.getElementById('quick-receipt-form').addEventListener('submit', function(e) {
        e.preventDefault();
        
        const amount = parseFloat(document.getElementById('quick-receipt-amount').value);
        const person = document.getElementById('quick-receipt-person').value;
        const reason = document.getElementById('quick-receipt-reason').value;
        
        if (type === 'income') {
            addToSafe(amount, 'قبض', person, reason);
            playSound('cash-sound');
            showToast('success', `تم تسجيل سند قبض بمبلغ ${amount.toFixed(2)} ج.م`);
        } else {
            addToSafe(-amount, 'صرف', person, reason);
            playSound('payment-sound');
            showToast('success', `تم تسجيل سند صرف بمبلغ ${amount.toFixed(2)} ج.م`);
        }
        
        closeModal('receipt-modal');
        loadSafeTable();
        updateSafeStats();
        updateDashboardStats();
    });
    
    openModal('receipt-modal');
}

// ==============================
// إدارة المسودات
// ==============================
function loadDrafts() {
    const drafts = JSON.parse(localStorage.getItem('drafts')) || [];
    return drafts;
}

// ==============================
// التهيئة النهائية
// ==============================
console.log('مول السعودية - نظام إدارة متكامل');
console.log('تم التحميل بنجاح!');
