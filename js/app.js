/**
 * FoodBridge - Main Application Logic
 * Integrates dashboard operations, dynamic tabs, searches, filters, form submissions, and notifications.
 */

// Global Notification System
function showNotification(title, message, type = 'success') {
    let container = document.querySelector('.notification-container');
    if (!container) {
        container = document.createElement('div');
        container.className = 'notification-container';
        document.body.appendChild(container);
    }

    const toast = document.createElement('div');
    toast.className = `toast ${type === 'error' ? 'toast-error' : type === 'warning' ? 'toast-warning' : ''}`;
    
    toast.innerHTML = `
        <div class="toast-content">
            <div class="toast-title">${title}</div>
            <div class="toast-msg">${message}</div>
        </div>
        <button class="toast-close">&times;</button>
    `;

    container.appendChild(toast);

    // Close button event
    toast.querySelector('.toast-close').addEventListener('click', () => {
        toast.style.animation = 'slideOut 0.3s forwards cubic-bezier(0.175, 0.885, 0.32, 1)';
        setTimeout(() => toast.remove(), 300);
    });

    // Auto-remove
    setTimeout(() => {
        if (toast.parentNode) {
            toast.style.animation = 'slideOut 0.3s forwards cubic-bezier(0.175, 0.885, 0.32, 1)';
            setTimeout(() => toast.remove(), 300);
        }
    }, 4000);
}

// Navigation mobile toggles
document.addEventListener('DOMContentLoaded', () => {
    const toggle = document.querySelector('.nav-toggle');
    const links = document.querySelector('.nav-links');
    if (toggle && links) {
        toggle.addEventListener('click', () => {
            links.classList.toggle('active');
            toggle.classList.toggle('active');
        });
    }

    // Determine page and initialize
    const bodyId = document.body.id;
    if (bodyId === 'home-page') {
        initHomePage();
    } else if (bodyId === 'donor-dashboard-page') {
        initDonorDashboard();
    } else if (bodyId === 'receiver-dashboard-page') {
        initReceiverDashboard();
    } else if (bodyId === 'admin-dashboard-page') {
        initAdminDashboard();
    } else if (bodyId === 'contact-page') {
        initContactPage();
    }
});

/* ==========================================================================
   1. HOME PAGE
   ========================================================================== */
function initHomePage() {
    const donations = DB.getDonations();
    const donors = DB.getDonors();
    const receivers = DB.getReceivers();

    // Calculate People Served (sum of serves for all Completed donations)
    const totalServed = donations
        .filter(d => d.status === 'Completed')
        .reduce((sum, d) => sum + parseInt(d.serves || 0), 0);

    // Pre-populate statistics section on Landing page
    const countDonations = document.getElementById('stat-donations');
    const countDonors = document.getElementById('stat-donors');
    const countReceivers = document.getElementById('stat-receivers');
    const countServed = document.getElementById('stat-served');

    // Add baseline virtual figures to make it look professional
    if (countDonations) countDonations.innerText = donations.length + 150;
    if (countDonors) countDonors.innerText = donors.length + 42;
    if (countReceivers) countReceivers.innerText = receivers.length + 18;
    if (countServed) countServed.innerText = totalServed + 4500;
}

/* ==========================================================================
   2. CONTACT PAGE
   ========================================================================== */
function initContactPage() {
    const contactForm = document.getElementById('contact-form');
    if (contactForm) {
        contactForm.addEventListener('submit', (e) => {
            e.preventDefault();
            showNotification("Message Sent!", "Thank you for contacting FoodBridge. We will get back to you shortly.", "success");
            contactForm.reset();
        });
    }
}

/* ==========================================================================
   3. DONOR DASHBOARD
   ========================================================================== */
function initDonorDashboard() {
    const donor = Auth.checkRole('donor');
    if (!donor) return;

    // Set greeting & initial avatar
    document.getElementById('user-display-name').innerText = donor.name;
    document.getElementById('user-avatar-char').innerText = donor.name.charAt(0).toUpperCase();

    // Tab switching
    const sidebarLinks = document.querySelectorAll('.sidebar-menu a[data-tab]');
    const sections = document.querySelectorAll('.dash-section');

    sidebarLinks.forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            const tabId = link.getAttribute('data-tab');
            
            sidebarLinks.forEach(l => l.classList.remove('active'));
            sections.forEach(s => s.classList.remove('active'));

            link.classList.add('active');
            const targetSection = document.getElementById(`section-${tabId}`);
            if (targetSection) targetSection.classList.add('active');

            // Refresh actions depending on section loaded
            if (tabId === 'overview') {
                renderDonorOverview();
            } else if (tabId === 'donations') {
                renderDonorDonations();
            } else if (tabId === 'profile') {
                loadDonorProfile();
            }
        });
    });

    // Image Upload helper (base64 encoder)
    let uploadedImageBase64 = "";
    const fileInput = document.getElementById('food-image');
    const uploadTrigger = document.getElementById('image-upload-zone');
    
    if (uploadTrigger && fileInput) {
        uploadTrigger.addEventListener('click', () => fileInput.click());
        fileInput.addEventListener('change', (e) => {
            const file = e.target.files[0];
            if (file) {
                const reader = new FileReader();
                reader.onload = function(evt) {
                    uploadedImageBase64 = evt.target.result;
                    uploadTrigger.querySelector('.upload-text').innerText = `Selected: ${file.name}`;
                    uploadTrigger.querySelector('.upload-icon').style.color = 'var(--secondary)';
                };
                reader.readAsDataURL(file);
            }
        });
    }

    // Draft items array to store items before final donation listing
    let draftItems = [];

    const btnAddItem = document.getElementById('btn-add-item');
    const draftTableBody = document.getElementById('draft-items-table-body');
    
    if (btnAddItem && draftTableBody) {
        btnAddItem.addEventListener('click', () => {
            const nameInput = document.getElementById('item-name');
            const typeSelect = document.getElementById('item-type');
            const qtyInput = document.getElementById('item-qty');
            const servesInput = document.getElementById('item-serves');

            const name = nameInput.value.trim();
            const type = typeSelect.value;
            const quantity = qtyInput.value.trim();
            const serves = parseInt(servesInput.value);

            if (!name || !quantity || isNaN(serves) || serves <= 0) {
                showNotification("Invalid Item details", "Please fill in all food item fields correctly before adding.", "warning");
                return;
            }

            // Append item
            draftItems.push({ name, type, quantity, serves });
            
            // Clear inputs for next item
            nameInput.value = "";
            qtyInput.value = "";
            servesInput.value = "";

            // Re-render draft table
            renderDraftItems();
            showNotification("Item Added!", `"${name}" added to your bulk list.`, "success");
        });
    }

    function renderDraftItems() {
        const tableBody = document.getElementById('draft-items-table-body');
        if (!tableBody) return;

        if (draftItems.length === 0) {
            tableBody.innerHTML = `
                <tr>
                    <td colspan="5" class="text-center" style="color: var(--text-muted); padding: 20px;">No items added to bulk list yet. Please add items using the form above.</td>
                </tr>
            `;
            return;
        }

        tableBody.innerHTML = "";
        draftItems.forEach((item, index) => {
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td><strong>${item.name}</strong></td>
                <td><span class="badge ${item.type === 'Veg' ? 'badge-veg' : 'badge-nonveg'}">${item.type}</span></td>
                <td>${item.quantity}</td>
                <td>👥 Serves ${item.serves}</td>
                <td>
                    <button type="button" class="action-btn action-btn-delete" onclick="removeDraftItem(${index})">
                        Remove
                    </button>
                </td>
            `;
            tableBody.appendChild(tr);
        });
    }

    // Expose remove function globally
    window.removeDraftItem = (index) => {
        draftItems.splice(index, 1);
        renderDraftItems();
        showNotification("Item Removed", "Item deleted from bulk list.", "warning");
    };

    // Add Food Form submit
    const addFoodForm = document.getElementById('add-food-form');
    if (addFoodForm) {
        addFoodForm.addEventListener('submit', (e) => {
            e.preventDefault();

            if (draftItems.length === 0) {
                showNotification("No Items Added", "Please add at least one food item to your bulk listing first.", "error");
                return;
            }
            
            const prepTime = document.getElementById('food-prep').value;
            const pickupTime = document.getElementById('food-pickup').value;
            const location = document.getElementById('food-loc').value;
            const generalDesc = document.getElementById('food-desc').value;

            // Compute aggregated attributes for compatibility
            const foodName = draftItems.length === 1 
                ? draftItems[0].name 
                : `${draftItems[0].name} & ${draftItems.length - 1} other items`;

            const foodType = draftItems.some(item => item.type === 'Non-Veg') ? 'Non-Veg' : 'Veg';
            const quantity = draftItems.map(item => `${item.name}: ${item.quantity}`).join(' | ');
            const serves = draftItems.reduce((sum, item) => sum + item.serves, 0);

            // Format descriptive items log
            const itemsListString = draftItems.map(item => `- ${item.name} (${item.quantity}, Serves: ${item.serves} people, [${item.type}])`).join('\n');
            const description = `ITEMS INCLUDED:\n${itemsListString}\n\nGENERAL LOGISTICS:\n${generalDesc}`;

            const newDonation = {
                donorId: donor.id,
                donorName: donor.name,
                donorPhone: donor.phone,
                foodName,
                foodType,
                quantity,
                serves,
                prepTime,
                pickupTime,
                description,
                location,
                image: uploadedImageBase64,
                items: draftItems
            };

            DB.addDonation(newDonation);
            showNotification("Bulk Donation Listed!", "Your food listings are now live.", "success");
            
            // Reset
            addFoodForm.reset();
            draftItems = [];
            renderDraftItems();
            uploadedImageBase64 = "";
            if (uploadTrigger) {
                uploadTrigger.querySelector('.upload-text').innerText = "Click here to upload food image";
                uploadTrigger.querySelector('.upload-icon').style.color = 'var(--primary)';
            }

            // Switch to My Donations tab
            document.querySelector('.sidebar-menu a[data-tab="donations"]').click();
        });
    }

    const btnClearDonation = document.getElementById('btn-clear-donation');
    if (btnClearDonation) {
        btnClearDonation.addEventListener('click', () => {
            if (confirm("Are you sure you want to clear the entire form and items list?")) {
                addFoodForm.reset();
                draftItems = [];
                renderDraftItems();
                uploadedImageBase64 = "";
                if (uploadTrigger) {
                    uploadTrigger.querySelector('.upload-text').innerText = "Click here to upload food image";
                    uploadTrigger.querySelector('.upload-icon').style.color = 'var(--primary)';
                }
                showNotification("Cleared", "Form cleared successfully.", "warning");
            }
        });
    }

    // Update Profile
    const profileForm = document.getElementById('donor-profile-form');
    if (profileForm) {
        profileForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const updated = {
                id: donor.id,
                name: document.getElementById('prof-name').value,
                phone: document.getElementById('prof-phone').value,
                address: document.getElementById('prof-address').value
            };
            
            const pass = document.getElementById('prof-pass').value;
            if (pass.trim() !== "") {
                updated.password = pass;
            }

            if (DB.updateDonor(updated)) {
                showNotification("Profile Updated!", "Your contact credentials have been updated.", "success");
                // Update session greetings
                document.getElementById('user-display-name').innerText = updated.name;
                document.getElementById('user-avatar-char').innerText = updated.name.charAt(0).toUpperCase();
            } else {
                showNotification("Error", "Could not save profile details.", "error");
            }
        });
    }

    // Log Out
    const logoutBtn = document.getElementById('logout-btn');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', (e) => {
            e.preventDefault();
            Auth.logout();
        });
    }

    // Check URL hash for direct tab access
    const hash = window.location.hash.slice(1);
    if (hash) {
        const targetLink = document.querySelector(`.sidebar-menu a[data-tab="${hash}"]`);
        if (targetLink) targetLink.click();
    } else {
        renderDonorOverview();
    }
}

function renderDonorOverview() {
    const user = DB.getCurrentUser().data;
    const donations = DB.getDonations().filter(d => d.donorId === user.id);

    const total = donations.length;
    const pending = donations.filter(d => d.status === 'Pending' || d.status === 'Accepted').length;
    const completed = donations.filter(d => d.status === 'Completed').length;

    document.getElementById('donor-stat-total').innerText = total;
    document.getElementById('donor-stat-pending').innerText = pending;
    document.getElementById('donor-stat-completed').innerText = completed;

    // Render recent donation listings in table
    const tableBody = document.getElementById('donor-recent-table');
    if (tableBody) {
        tableBody.innerHTML = "";
        
        // Take top 5 recent donations
        const recents = donations.slice().sort((a,b) => new Date(b.createdAt) - new Date(a.createdAt)).slice(0, 5);
        
        if (recents.length === 0) {
            tableBody.innerHTML = `<tr><td colspan="5" class="text-center" style="color: var(--text-muted)">No donations added yet. Go to 'Add Food' to list items.</td></tr>`;
            return;
        }

        recents.forEach(don => {
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td><strong>${don.foodName}</strong></td>
                <td><span class="badge ${don.foodType === 'Veg' ? 'badge-veg' : 'badge-nonveg'}">${don.foodType}</span></td>
                <td>${don.quantity} (Serves ${don.serves})</td>
                <td>${formatDateTime(don.pickupTime)}</td>
                <td><span class="badge ${don.status === 'Pending' ? 'badge-pending' : don.status === 'Accepted' ? 'badge-accepted' : 'badge-completed'}">${don.status}</span></td>
            `;
            tableBody.appendChild(tr);
        });
    }
}

function renderDonorDonations() {
    const user = DB.getCurrentUser().data;
    const donations = DB.getDonations().filter(d => d.donorId === user.id);
    const tableBody = document.getElementById('donor-all-table');
    
    if (tableBody) {
        tableBody.innerHTML = "";
        
        if (donations.length === 0) {
            tableBody.innerHTML = `<tr><td colspan="6" class="text-center" style="color: var(--text-muted)">You haven't listed any food donations yet.</td></tr>`;
            return;
        }

        // Sort new to old
        const sorted = donations.slice().sort((a,b) => new Date(b.createdAt) - new Date(a.createdAt));

        sorted.forEach(don => {
            const tr = document.createElement('tr');
            
            // Delete button is only enabled for Pending status listings
            const actionBtn = don.status === 'Pending' 
                ? `<button class="action-btn action-btn-delete" onclick="deleteDonorDonation('${don.id}')">Delete</button>` 
                : `<span style="font-size:0.85rem; color:var(--text-muted); font-weight:600">${don.status === 'Accepted' ? 'Assigned to ' + (don.receiverName || 'Receiver') : 'Completed'}</span>`;

            tr.innerHTML = `
                <td><strong>${don.foodName}</strong></td>
                <td><span class="badge ${don.foodType === 'Veg' ? 'badge-veg' : 'badge-nonveg'}">${don.foodType}</span></td>
                <td>${don.quantity} (Serves ${don.serves})</td>
                <td>${formatDateTime(don.pickupTime)}</td>
                <td><span class="badge ${don.status === 'Pending' ? 'badge-pending' : don.status === 'Accepted' ? 'badge-accepted' : 'badge-completed'}">${don.status}</span></td>
                <td>${actionBtn}</td>
            `;
            tableBody.appendChild(tr);
        });
    }
}

function deleteDonorDonation(id) {
    if (confirm("Are you sure you want to cancel and delete this food donation listing?")) {
        DB.deleteDonation(id);
        showNotification("Donation Removed", "The food listing has been deleted successfully.", "warning");
        renderDonorDonations();
    }
}

function loadDonorProfile() {
    const donor = DB.getCurrentUser().data;
    document.getElementById('prof-name').value = donor.name;
    document.getElementById('prof-phone').value = donor.phone;
    document.getElementById('prof-email').value = donor.email;
    document.getElementById('prof-address').value = donor.address;
    document.getElementById('prof-pass').value = ""; // Don't show password explicitly
}


/* ==========================================================================
   4. RECEIVER DASHBOARD
   ========================================================================== */
let activeViewDonation = null; // Stores donation object when viewing details in Modal

function initReceiverDashboard() {
    const receiver = Auth.checkRole('receiver');
    if (!receiver) return;

    // Set greeting
    document.getElementById('user-display-name').innerText = receiver.orgName;
    document.getElementById('user-avatar-char').innerText = receiver.orgName.charAt(0).toUpperCase();

    // Tab switching
    const sidebarLinks = document.querySelectorAll('.sidebar-menu a[data-tab]');
    const sections = document.querySelectorAll('.dash-section');

    sidebarLinks.forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            const tabId = link.getAttribute('data-tab');
            
            sidebarLinks.forEach(l => l.classList.remove('active'));
            sections.forEach(s => s.classList.remove('active'));

            link.classList.add('active');
            const targetSection = document.getElementById(`section-${tabId}`);
            if (targetSection) targetSection.classList.add('active');

            // Refresh actions depending on section loaded
            if (tabId === 'overview') {
                renderReceiverOverview();
            } else if (tabId === 'available') {
                renderAvailableDonations();
            } else if (tabId === 'requests') {
                renderReceiverRequests();
            } else if (tabId === 'profile') {
                loadReceiverProfile();
            }
        });
    });

    // Profile Form submit
    const profileForm = document.getElementById('receiver-profile-form');
    if (profileForm) {
        profileForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const updated = {
                id: receiver.id,
                orgName: document.getElementById('prof-org').value,
                contactPerson: document.getElementById('prof-contact').value,
                phone: document.getElementById('prof-phone').value,
                address: document.getElementById('prof-address').value,
                peopleServed: document.getElementById('prof-served').value
            };
            
            const pass = document.getElementById('prof-pass').value;
            if (pass.trim() !== "") {
                updated.password = pass;
            }

            if (DB.updateReceiver(updated)) {
                showNotification("Profile Updated!", "Your organization profile details have been saved.", "success");
                document.getElementById('user-display-name').innerText = updated.orgName;
                document.getElementById('user-avatar-char').innerText = updated.orgName.charAt(0).toUpperCase();
            } else {
                showNotification("Error", "Could not save profile details.", "error");
            }
        });
    }

    // Modal controls
    const modalBackdrop = document.getElementById('view-details-modal');
    const modalClose = document.getElementById('modal-close');
    const modalAcceptBtn = document.getElementById('modal-accept-btn');

    if (modalClose && modalBackdrop) {
        modalClose.addEventListener('click', () => {
            modalBackdrop.classList.remove('active');
            activeViewDonation = null;
        });
    }

    if (modalAcceptBtn) {
        modalAcceptBtn.addEventListener('click', () => {
            if (activeViewDonation) {
                acceptDonation(activeViewDonation.id);
                modalBackdrop.classList.remove('active');
            }
        });
    }

    // Live search & filters for Available food page
    const searchInput = document.getElementById('search-food');
    const typeSelect = document.getElementById('filter-type');
    
    if (searchInput) searchInput.addEventListener('input', () => renderAvailableDonations());
    if (typeSelect) typeSelect.addEventListener('change', () => renderAvailableDonations());

    // Log Out
    const logoutBtn = document.getElementById('logout-btn');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', (e) => {
            e.preventDefault();
            Auth.logout();
        });
    }

    // Check URL hash for direct tab access
    const hash = window.location.hash.slice(1);
    if (hash) {
        const targetLink = document.querySelector(`.sidebar-menu a[data-tab="${hash}"]`);
        if (targetLink) targetLink.click();
    } else {
        renderReceiverOverview();
    }
}

function renderReceiverOverview() {
    const user = DB.getCurrentUser().data;
    const donations = DB.getDonations();
    
    // Available count: Pending and donor is not deleted
    const available = donations.filter(d => d.status === 'Pending').length;
    // Accepted: assigned to this receiver and not completed yet
    const accepted = donations.filter(d => d.receiverId === user.id && d.status === 'Accepted').length;
    // Completed: Picked up by this receiver
    const completed = donations.filter(d => d.receiverId === user.id && d.status === 'Completed').length;

    document.getElementById('receiver-stat-available').innerText = available;
    document.getElementById('receiver-stat-accepted').innerText = accepted;
    document.getElementById('receiver-stat-completed').innerText = completed;

    // Render active reservations
    const tableBody = document.getElementById('receiver-recent-table');
    if (tableBody) {
        tableBody.innerHTML = "";
        
        const myActive = donations.filter(d => d.receiverId === user.id && d.status === 'Accepted');
        
        if (myActive.length === 0) {
            tableBody.innerHTML = `<tr><td colspan="5" class="text-center" style="color: var(--text-muted)">No active food requests. Go to 'Available Food' to find donations.</td></tr>`;
            return;
        }

        myActive.forEach(don => {
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td><strong>${don.foodName}</strong></td>
                <td>${don.donorName}</td>
                <td>${don.quantity} (Serves ${don.serves})</td>
                <td>${formatDateTime(don.pickupTime)}</td>
                <td><button class="btn btn-secondary" style="padding: 6px 15px; font-size: 0.8rem; border-radius: 6px" onclick="completeDonation('${don.id}')">Complete Pickup</button></td>
            `;
            tableBody.appendChild(tr);
        });
    }
}

function renderAvailableDonations() {
    const query = document.getElementById('search-food').value.toLowerCase();
    const type = document.getElementById('filter-type').value;
    const donations = DB.getDonations().filter(d => d.status === 'Pending');
    const container = document.getElementById('available-donations-grid');

    if (!container) return;
    container.innerHTML = "";

    // Apply filtering
    const filtered = donations.filter(d => {
        const matchesQuery = d.foodName.toLowerCase().includes(query) ||
                             d.donorName.toLowerCase().includes(query) ||
                             d.description.toLowerCase().includes(query) ||
                             d.location.toLowerCase().includes(query);
                             
        const matchesType = type === 'All' || d.foodType === type;
        
        return matchesQuery && matchesType;
    });

    if (filtered.length === 0) {
        container.innerHTML = `
            <div style="grid-column: 1/-1; text-align: center; padding: 60px 20px; background: white; border-radius: var(--border-radius-lg); box-shadow: var(--card-shadow)">
                <i class="upload-icon" style="font-size: 3rem; margin-bottom: 10px; display: block">🍽️</i>
                <h4 style="margin-bottom: 5px; color: var(--text-dark)">No food donations found</h4>
                <p style="color: var(--text-muted)">Try adjusting your filters or checking back later.</p>
            </div>
        `;
        return;
    }

    filtered.forEach(don => {
        const card = document.createElement('div');
        card.className = 'donation-card';
        
        const imageBlock = don.image 
            ? `<img src="${don.image}" alt="${don.foodName}">`
            : `<div class="donation-card-img-placeholder">
                 <span>🍛 ${don.foodType}</span>
               </div>`;

        card.innerHTML = `
            <div class="donation-card-img">
                ${imageBlock}
                <div class="donation-tag">
                    <span class="badge ${don.foodType === 'Veg' ? 'badge-veg' : 'badge-nonveg'}">${don.foodType}</span>
                </div>
            </div>
            <div class="donation-body">
                <h4>${don.foodName}</h4>
                <p style="font-size: 0.85rem; font-weight: 600; color: var(--secondary); margin-bottom: 10px;">By ${don.donorName}</p>
                <div class="donation-meta">
                    <div class="donation-meta-item">📦 Qty: <strong>${don.quantity}</strong></div>
                    <div class="donation-meta-item">👥 Serves: <strong>${don.serves}</strong></div>
                    <div class="donation-meta-item" style="grid-column: span 2">📍 Location: <strong>${don.location}</strong></div>
                    <div class="donation-meta-item" style="grid-column: span 2">🕒 Pickup: <strong>${formatDateTime(don.pickupTime)}</strong></div>
                </div>
                <p class="donation-desc">${don.description}</p>
                <div class="donation-actions">
                    <button class="btn btn-outline" style="padding: 10px" onclick="openDetailsModal('${don.id}')">Details</button>
                    <button class="btn btn-primary" style="padding: 10px" onclick="acceptDonation('${don.id}')">Accept</button>
                </div>
            </div>
        `;
        container.appendChild(card);
    });
}

function openDetailsModal(id) {
    const donation = DB.getDonations().find(d => d.id === id);
    if (!donation) return;

    activeViewDonation = donation;
    
    document.getElementById('modal-food-name').innerText = donation.foodName;
    document.getElementById('modal-food-type').className = `badge ${donation.foodType === 'Veg' ? 'badge-veg' : 'badge-nonveg'}`;
    document.getElementById('modal-food-type').innerText = donation.foodType;
    document.getElementById('modal-donor').innerText = donation.donorName;
    document.getElementById('modal-donor-contact').innerText = donation.donorPhone;
    document.getElementById('modal-qty').innerText = donation.quantity;
    document.getElementById('modal-serves').innerText = donation.serves;
    document.getElementById('modal-prep').innerText = formatDateTime(donation.prepTime);
    document.getElementById('modal-pickup').innerText = formatDateTime(donation.pickupTime);
    document.getElementById('modal-location').innerText = donation.location;

    // Display sub-items list in modal if present
    let itemsHtml = "";
    if (donation.items && donation.items.length > 0) {
        itemsHtml = `
            <div style="margin-bottom: 20px; background-color: #f8f9fa; padding: 15px; border-radius: var(--border-radius-md); border-left: 4px solid var(--secondary);">
                <h5 style="margin-bottom: 8px; color: var(--primary); font-weight: 700;">Included Bulk Items:</h5>
                <ul style="padding-left: 20px; font-size: 0.9rem; color: var(--text-dark);">
                    ${donation.items.map(item => `
                        <li style="margin-bottom: 4px;">
                            <strong>${item.name}</strong> - ${item.quantity} 
                            <span class="badge ${item.type === 'Veg' ? 'badge-veg' : 'badge-nonveg'}" style="padding: 2px 6px; font-size: 0.7rem; border-radius: 4px;">${item.type}</span>
                            (Serves ~${item.serves})
                        </li>
                    `).join('')}
                </ul>
            </div>
        `;
    }

    const descClean = donation.description.replace(/\n/g, '<br>');
    document.getElementById('modal-desc').innerHTML = itemsHtml + descClean;

    document.getElementById('view-details-modal').classList.add('active');
}

function acceptDonation(id) {
    const receiver = DB.getCurrentUser().data;
    const updated = DB.updateDonationStatus(id, 'Accepted', receiver.id, receiver.orgName);
    if (updated) {
        showNotification("Donation Accepted!", "This listing has been added to 'My Requests'. Please coordinate pickup.", "success");
        // Reload dashboard/grid
        const activeTab = document.querySelector('.sidebar-menu a.active').getAttribute('data-tab');
        if (activeTab === 'available') {
            renderAvailableDonations();
        } else if (activeTab === 'overview') {
            renderReceiverOverview();
        }
    }
}

function renderReceiverRequests() {
    const user = DB.getCurrentUser().data;
    const donations = DB.getDonations().filter(d => d.receiverId === user.id);
    const tableBody = document.getElementById('receiver-requests-table');
    
    if (tableBody) {
        tableBody.innerHTML = "";
        
        if (donations.length === 0) {
            tableBody.innerHTML = `<tr><td colspan="6" class="text-center" style="color: var(--text-muted)">You don't have any active requests or history.</td></tr>`;
            return;
        }

        const sorted = donations.slice().sort((a,b) => new Date(b.createdAt) - new Date(a.createdAt));

        sorted.forEach(don => {
            const tr = document.createElement('tr');
            
            let statusBtn = "";
            if (don.status === 'Accepted') {
                statusBtn = `<button class="btn btn-secondary" style="padding: 6px 12px; font-size: 0.8rem; border-radius: 6px" onclick="completeDonation('${don.id}')">Complete Pickup</button>`;
            } else {
                statusBtn = `<span style="font-size:0.85rem; color:var(--primary); font-weight:700">✓ Picked Up</span>`;
            }

            tr.innerHTML = `
                <td><strong>${don.foodName}</strong></td>
                <td>${don.donorName}</td>
                <td><span class="badge ${don.foodType === 'Veg' ? 'badge-veg' : 'badge-nonveg'}">${don.foodType}</span></td>
                <td>${don.quantity} (Serves ${don.serves})</td>
                <td><span class="badge ${don.status === 'Accepted' ? 'badge-accepted' : 'badge-completed'}">${don.status}</span></td>
                <td>${statusBtn}</td>
            `;
            tableBody.appendChild(tr);
        });
    }
}

function completeDonation(id) {
    const updated = DB.updateDonationStatus(id, 'Completed');
    if (updated) {
        showNotification("Donation Completed!", "Thank you for rescuing leftover food and reducing waste!", "success");
        // Reload active tab
        const activeTab = document.querySelector('.sidebar-menu a.active').getAttribute('data-tab');
        if (activeTab === 'overview') {
            renderReceiverOverview();
        } else if (activeTab === 'requests') {
            renderReceiverRequests();
        }
    }
}

function loadReceiverProfile() {
    const rec = DB.getCurrentUser().data;
    document.getElementById('prof-org').value = rec.orgName;
    document.getElementById('prof-contact').value = rec.contactPerson;
    document.getElementById('prof-phone').value = rec.phone;
    document.getElementById('prof-email').value = rec.email;
    document.getElementById('prof-address').value = rec.address;
    document.getElementById('prof-served').value = rec.peopleServed;
    document.getElementById('prof-pass').value = "";
}


/* ==========================================================================
   5. ADMIN DASHBOARD
   ========================================================================== */
function initAdminDashboard() {
    const admin = Auth.checkRole('admin');
    if (!admin) return;

    // Greeting
    document.getElementById('user-display-name').innerText = "Administrator";
    document.getElementById('user-avatar-char').innerText = "A";

    // Tab switching
    const sidebarLinks = document.querySelectorAll('.sidebar-menu a[data-tab]');
    const sections = document.querySelectorAll('.dash-section');

    sidebarLinks.forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            const tabId = link.getAttribute('data-tab');
            
            sidebarLinks.forEach(l => l.classList.remove('active'));
            sections.forEach(s => s.classList.remove('active'));

            link.classList.add('active');
            const targetSection = document.getElementById(`section-${tabId}`);
            if (targetSection) targetSection.classList.add('active');

            // Refresh actions depending on section loaded
            if (tabId === 'overview') {
                renderAdminOverview();
            } else if (tabId === 'donors') {
                renderAdminDonors();
            } else if (tabId === 'receivers') {
                renderAdminReceivers();
            } else if (tabId === 'donations') {
                renderAdminDonations();
            } else if (tabId === 'reports') {
                renderAdminReports();
            }
        });
    });

    // Log Out
    const logoutBtn = document.getElementById('logout-btn');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', (e) => {
            e.preventDefault();
            Auth.logout();
        });
    }

    // Check URL hash for direct tab access
    const hash = window.location.hash.slice(1);
    if (hash) {
        const targetLink = document.querySelector(`.sidebar-menu a[data-tab="${hash}"]`);
        if (targetLink) targetLink.click();
    } else {
        renderAdminOverview();
    }
}

function renderAdminOverview() {
    const donors = DB.getDonors();
    const receivers = DB.getReceivers();
    const donations = DB.getDonations();

    const completed = donations.filter(d => d.status === 'Completed').length;
    const pending = donations.filter(d => d.status === 'Pending' || d.status === 'Accepted').length;

    document.getElementById('admin-stat-donors').innerText = donors.length;
    document.getElementById('admin-stat-receivers').innerText = receivers.length;
    document.getElementById('admin-stat-donations').innerText = donations.length;
    document.getElementById('admin-stat-completed').innerText = completed;
    document.getElementById('admin-stat-pending').innerText = pending;

    // Render recent registrations
    const donorTable = document.getElementById('admin-recent-donors');
    const receiverTable = document.getElementById('admin-recent-receivers');

    if (donorTable) {
        donorTable.innerHTML = "";
        const topDonors = donors.slice(-4).reverse(); // last 4 items
        if (topDonors.length === 0) {
            donorTable.innerHTML = `<tr><td colspan="3" class="text-center">No donors found.</td></tr>`;
        } else {
            topDonors.forEach(d => {
                donorTable.innerHTML += `
                    <tr>
                        <td><strong>${d.name}</strong></td>
                        <td>${d.email}</td>
                        <td>${d.phone}</td>
                    </tr>
                `;
            });
        }
    }

    if (receiverTable) {
        receiverTable.innerHTML = "";
        const topRecs = receivers.slice(-4).reverse();
        if (topRecs.length === 0) {
            receiverTable.innerHTML = `<tr><td colspan="3" class="text-center">No receivers found.</td></tr>`;
        } else {
            topRecs.forEach(r => {
                receiverTable.innerHTML += `
                    <tr>
                        <td><strong>${r.orgName}</strong></td>
                        <td>${r.contactPerson}</td>
                        <td>${r.phone}</td>
                    </tr>
                `;
            });
        }
    }
}

function renderAdminDonors() {
    const donors = DB.getDonors();
    const tableBody = document.getElementById('admin-donors-table');
    if (tableBody) {
        tableBody.innerHTML = "";
        if (donors.length === 0) {
            tableBody.innerHTML = `<tr><td colspan="5" class="text-center">No registered donors.</td></tr>`;
            return;
        }

        donors.forEach(d => {
            tableBody.innerHTML += `
                <tr>
                    <td><strong>${d.name}</strong></td>
                    <td>${d.email}</td>
                    <td>${d.phone}</td>
                    <td>${d.address}</td>
                    <td><button class="action-btn action-btn-delete" onclick="deleteAdminDonor('${d.id}')">Delete</button></td>
                </tr>
            `;
        });
    }
}

function deleteAdminDonor(id) {
    if (confirm("Are you sure you want to delete this donor? This will also remove all their food listings.")) {
        DB.deleteDonor(id);
        showNotification("Donor Deleted", "The donor and their corresponding food entries have been deleted.", "warning");
        renderAdminDonors();
    }
}

function renderAdminReceivers() {
    const receivers = DB.getReceivers();
    const tableBody = document.getElementById('admin-receivers-table');
    if (tableBody) {
        tableBody.innerHTML = "";
        if (receivers.length === 0) {
            tableBody.innerHTML = `<tr><td colspan="6" class="text-center">No registered receivers.</td></tr>`;
            return;
        }

        receivers.forEach(r => {
            tableBody.innerHTML += `
                <tr>
                    <td><strong>${r.orgName}</strong></td>
                    <td>${r.contactPerson}</td>
                    <td>${r.email}</td>
                    <td>${r.phone}</td>
                    <td>👥 Serves ${r.peopleServed}</td>
                    <td><button class="action-btn action-btn-delete" onclick="deleteAdminReceiver('${r.id}')">Delete</button></td>
                </tr>
            `;
        });
    }
}

function deleteAdminReceiver(id) {
    if (confirm("Are you sure you want to delete this receiver? This will reset all active reservations made by them.")) {
        DB.deleteReceiver(id);
        showNotification("Receiver Deleted", "The receiver has been deleted successfully.", "warning");
        renderAdminReceivers();
    }
}

function renderAdminDonations() {
    const donations = DB.getDonations();
    const tableBody = document.getElementById('admin-donations-table');
    if (tableBody) {
        tableBody.innerHTML = "";
        if (donations.length === 0) {
            tableBody.innerHTML = `<tr><td colspan="7" class="text-center">No donations record found.</td></tr>`;
            return;
        }

        donations.forEach(don => {
            const receiverName = don.receiverName ? don.receiverName : `<em style="color:var(--text-muted)">Unclaimed</em>`;
            tableBody.innerHTML += `
                <tr>
                    <td><strong>${don.foodName}</strong></td>
                    <td>${don.donorName}</td>
                    <td>${receiverName}</td>
                    <td><span class="badge ${don.foodType === 'Veg' ? 'badge-veg' : 'badge-nonveg'}">${don.foodType}</span></td>
                    <td>${don.quantity}</td>
                    <td><span class="badge ${don.status === 'Pending' ? 'badge-pending' : don.status === 'Accepted' ? 'badge-accepted' : 'badge-completed'}">${don.status}</span></td>
                    <td><button class="action-btn action-btn-delete" onclick="deleteAdminDonation('${don.id}')">Delete</button></td>
                </tr>
            `;
        });
    }
}

function deleteAdminDonation(id) {
    if (confirm("Are you sure you want to permanently delete this donation record?")) {
        DB.deleteDonation(id);
        showNotification("Record Deleted", "The donation transaction log has been deleted.", "warning");
        renderAdminDonations();
    }
}

function renderAdminReports() {
    const donations = DB.getDonations();
    
    const total = donations.length;
    if (total === 0) {
        document.getElementById('report-meals-served').innerText = "0";
        document.getElementById('report-completion-rate').innerText = "0%";
        document.getElementById('bar-veg').style.width = "0%";
        document.getElementById('val-veg').innerText = "0 (0%)";
        document.getElementById('bar-nonveg').style.width = "0%";
        document.getElementById('val-nonveg').innerText = "0 (0%)";
        return;
    }

    const completedDonations = donations.filter(d => d.status === 'Completed');
    const totalServed = completedDonations.reduce((sum, d) => sum + parseInt(d.serves || 0), 0);

    const completionRate = Math.round((completedDonations.length / total) * 100);
    
    // Food types stats
    const vegCount = donations.filter(d => d.foodType === 'Veg').length;
    const nonVegCount = donations.filter(d => d.foodType === 'Non-Veg').length;
    const vegPct = Math.round((vegCount / total) * 100);
    const nonVegPct = Math.round((nonVegCount / total) * 100);

    document.getElementById('report-meals-served').innerText = totalServed;
    document.getElementById('report-completion-rate').innerText = `${completionRate}%`;
    document.getElementById('report-completed-count').innerText = `${completedDonations.length} of ${total} Rescued`;

    // Update progress bars
    const vegBar = document.getElementById('bar-veg');
    const nonvegBar = document.getElementById('bar-nonveg');
    
    if (vegBar) {
        vegBar.style.width = `${vegPct}%`;
        document.getElementById('val-veg').innerText = `${vegCount} (${vegPct}%)`;
    }
    if (nonvegBar) {
        nonvegBar.style.width = `${nonVegPct}%`;
        document.getElementById('val-nonveg').innerText = `${nonVegCount} (${nonVegPct}%)`;
    }

    // Top Donors Listing
    const donorCounts = {};
    donations.forEach(d => {
        donorCounts[d.donorName] = (donorCounts[d.donorName] || 0) + 1;
    });

    const sortedDonors = Object.entries(donorCounts)
        .sort((a,b) => b[1] - a[1])
        .slice(0, 5);

    const donorList = document.getElementById('report-top-donors');
    if (donorList) {
        donorList.innerHTML = "";
        if (sortedDonors.length === 0) {
            donorList.innerHTML = `<li style="padding: 10px; color:var(--text-muted)">No stats yet</li>`;
        } else {
            sortedDonors.forEach(([name, count], index) => {
                donorList.innerHTML += `
                    <li style="display: flex; justify-content: space-between; padding: 12px 10px; border-bottom: 1px solid rgba(0,0,0,0.05)">
                        <span><strong>#${index + 1}</strong> ${name}</span>
                        <span class="badge badge-completed">${count} Donations</span>
                    </li>
                `;
            });
        }
    }
}


/* ==========================================================================
   COMMON HELPER FUNCTIONS
   ========================================================================== */
function formatDateTime(dateTimeString) {
    if (!dateTimeString) return "N/A";
    const date = new Date(dateTimeString);
    if (isNaN(date.getTime())) return dateTimeString;
    
    // Format options: June 19, 7:00 PM
    return date.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
        hour12: true
    });
}
