/**
 * FoodBridge - Authentication System
 * Handles donor, receiver, and admin logins and registrations.
 */
// Admin Credentials
const ADMIN_CREDENTIALS = {
    email: "admin@foodbridge.com",
    password: "admin123"
};
const Auth = {
    // Register Donor
    registerDonor(name, phone, email, address, password) {
        const donors = DB.getDonors();
        if (donors.some(d => d.email.toLowerCase() === email.toLowerCase())) {
            return { success: false, message: "Email already registered." };
        }
        
        const newDonor = DB.addDonor({ name, phone, email, address, password });
        DB.setCurrentUser('donor', newDonor);
        return { success: true, user: newDonor };
    },

    // Login Donor
    loginDonor(email, password) {
        const donors = DB.getDonors();
        const donor = donors.find(d => d.email.toLowerCase() === email.toLowerCase() && d.password === password);
        
        if (donor) {
            DB.setCurrentUser('donor', donor);
            return { success: true, user: donor };
        }
        return { success: false, message: "Invalid email or password." };
    },

    // Register Receiver
    registerReceiver(orgName, contactPerson, phone, email, address, peopleServed, password) {
        const receivers = DB.getReceivers();
        if (receivers.some(r => r.email.toLowerCase() === email.toLowerCase())) {
            return { success: false, message: "Email already registered." };
        }

        const newReceiver = DB.addReceiver({ orgName, contactPerson, phone, email, address, peopleServed, password });
        DB.setCurrentUser('receiver', newReceiver);
        return { success: true, user: newReceiver };
    },

    // Login Receiver
    loginReceiver(email, password) {
        const receivers = DB.getReceivers();
        const receiver = receivers.find(r => r.email.toLowerCase() === email.toLowerCase() && r.password === password);

        if (receiver) {
            DB.setCurrentUser('receiver', receiver);
            return { success: true, user: receiver };
        }
        return { success: false, message: "Invalid email or password." };
    },

    // Login Admin
    loginAdmin(email, password) {
        if (email.toLowerCase() === ADMIN_CREDENTIALS.email && password === ADMIN_CREDENTIALS.password) {
            const adminUser = { email: ADMIN_CREDENTIALS.email, name: "System Administrator" };
            DB.setCurrentUser('admin', adminUser);
            return { success: true, user: adminUser };
        }
        return { success: false, message: "Invalid admin credentials." };
    },

    // Logout
    logout() {
        DB.logout();
        window.location.href = "index.html";
    },

    // Check Role and Redirect if unauthorized
    checkRole(requiredRole) {
        const user = DB.getCurrentUser();
        if (!user || user.role !== requiredRole) {
            // Redirect unauthorized users
            if (requiredRole === 'donor') {
                window.location.href = 'donor-login.html';
            } else if (requiredRole === 'receiver') {
                window.location.href = 'receiver-login.html';
            } else if (requiredRole === 'admin') {
                window.location.href = 'admin-login.html';
            } else {
                window.location.href = 'index.html';
            }
            return false;
        }
        return user.data;
    },

    // Check Navigation Context (redirect logged in users away from login pages)
    redirectIfLoggedIn() {
        const user = DB.getCurrentUser();
        if (user) {
            if (user.role === 'donor') {
                window.location.href = 'donor-dashboard.html';
            } else if (user.role === 'receiver') {
                window.location.href = 'receiver-dashboard.html';
            } else if (user.role === 'admin') {
                window.location.href = 'admin-dashboard.html';
            }
        }
    }
};
