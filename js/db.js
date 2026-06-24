/**
 * FoodBridge - Mock Database Utility (localStorage)
 * Seeds and manages platform state (donors, receivers, donations, sessions).
 */

// Define structures
const DB_KEYS = {
    DONORS: 'foodbridge_donors',
    RECEIVERS: 'foodbridge_receivers',
    DONATIONS: 'foodbridge_donations',
    CURRENT_USER: 'foodbridge_currentUser'
};

// Seed Data
const DEFAULT_DONORS = [
    {
        id: "donor_1",
        name: "Grand Palace Hotel",
        phone: "9876543210",
        email: "palace@foodbridge.com",
        address: "123 Luxury Road, City Centre",
        password: "password123"
    },
    {
        id: "donor_2",
        name: "Green Fresh Bakeries",
        phone: "9876543211",
        email: "bakery@foodbridge.com",
        address: "45 Bread Street, East Zone",
        password: "password123"
    }
];

const DEFAULT_RECEIVERS = [
    {
        id: "receiver_1",
        orgName: "Hope Shelter & NGO",
        contactPerson: "Sarah Jenkins",
        phone: "9876543212",
        email: "hope@foodbridge.com",
        address: "78 Compassion Avenue, South Area",
        peopleServed: "150",
        password: "password123"
    },
    {
        id: "receiver_2",
        orgName: "Feed the City Kitchen",
        contactPerson: "Marcus Vance",
        phone: "9876543213",
        email: "feedcity@foodbridge.com",
        address: "12 Care Plaza, North District",
        peopleServed: "300",
        password: "password123"
    }
];

const DEFAULT_DONATIONS = [
    {
        id: "don_1",
        donorId: "donor_1",
        donorName: "Grand Palace Hotel",
        donorPhone: "9876543210",
        foodName: "Premium Vegetable Biryani",
        foodType: "Veg",
        quantity: "15 kg",
        serves: 30,
        prepTime: new Date(Date.now() - 3 * 3600000).toISOString().slice(0, 16), // 3 hours ago
        pickupTime: new Date(Date.now() + 2 * 3600000).toISOString().slice(0, 16), // 2 hours from now
        description: "Freshly prepared vegetable biryani cooked for a banquet. Leftover untouched, stored in clean warmers.",
        location: "City Centre Banquet Hall",
        image: "",
        status: "Pending", // Pending, Accepted, Completed
        receiverId: null,
        receiverName: null,
        createdAt: new Date(Date.now() - 3 * 3600000).toISOString()
    },
    {
        id: "don_2",
        donorId: "donor_2",
        donorName: "Green Fresh Bakeries",
        donorPhone: "9876543211",
        foodName: "Assorted Wheat Buns & Pastries",
        foodType: "Veg",
        quantity: "50 pieces",
        serves: 25,
        prepTime: new Date(Date.now() - 6 * 3600000).toISOString().slice(0, 16),
        pickupTime: new Date(Date.now() + 4 * 3600000).toISOString().slice(0, 16),
        description: "Unsold bakery items including brown bread buns, cookies, and chocolate pastries. Wrapped in food grade packages.",
        location: "East Zone Mall, Ground Floor",
        image: "",
        status: "Pending",
        receiverId: null,
        receiverName: null,
        createdAt: new Date(Date.now() - 5 * 3600000).toISOString()
    },
    {
        id: "don_3",
        donorId: "donor_1",
        donorName: "Grand Palace Hotel",
        donorPhone: "9876543210",
        foodName: "Butter Chicken and Naan",
        foodType: "Non-Veg",
        quantity: "8 kg",
        serves: 20,
        prepTime: new Date(Date.now() - 24 * 3600000).toISOString().slice(0, 16),
        pickupTime: new Date(Date.now() - 20 * 3600000).toISOString().slice(0, 16),
        description: "Fresh butter chicken curry along with 40 soft butter naans from dinner event.",
        location: "City Centre Banquet Hall",
        image: "",
        status: "Completed",
        receiverId: "receiver_1",
        receiverName: "Hope Shelter & NGO",
        createdAt: new Date(Date.now() - 24 * 3600000).toISOString()
    },
    {
        id: "don_4",
        donorId: "donor_2",
        donorName: "Green Fresh Bakeries",
        donorPhone: "9876543211",
        foodName: "Egg Salad Sandwiches",
        foodType: "Non-Veg",
        quantity: "30 packets",
        serves: 15,
        prepTime: new Date(Date.now() - 12 * 3600000).toISOString().slice(0, 16),
        pickupTime: new Date(Date.now() + 1 * 3600000).toISOString().slice(0, 16),
        description: "Fresh egg salad sandwiches packed individually. Kept under refrigeration.",
        location: "East Zone Mall, Ground Floor",
        image: "",
        status: "Accepted",
        receiverId: "receiver_2",
        receiverName: "Feed the City Kitchen",
        createdAt: new Date(Date.now() - 10 * 3600000).toISOString()
    }
];

// Database operations
const DB = {
    init() {
        if (!localStorage.getItem(DB_KEYS.DONORS)) {
            localStorage.setItem(DB_KEYS.DONORS, JSON.stringify(DEFAULT_DONORS));
        }
        if (!localStorage.getItem(DB_KEYS.RECEIVERS)) {
            localStorage.setItem(DB_KEYS.RECEIVERS, JSON.stringify(DEFAULT_RECEIVERS));
        }
        if (!localStorage.getItem(DB_KEYS.DONATIONS)) {
            localStorage.setItem(DB_KEYS.DONATIONS, JSON.stringify(DEFAULT_DONATIONS));
        }
    },

    getData(key) {
        this.init();
        return JSON.parse(localStorage.getItem(key)) || [];
    },

    setData(key, data) {
        localStorage.setItem(key, JSON.stringify(data));
    },

    // Donors
    getDonors() { return this.getData(DB_KEYS.DONORS); },
    addDonor(donor) {
        const donors = this.getDonors();
        donor.id = 'donor_' + Date.now();
        donors.push(donor);
        this.setData(DB_KEYS.DONORS, donors);
        return donor;
    },
    deleteDonor(id) {
        let donors = this.getDonors();
        donors = donors.filter(d => d.id !== id);
        this.setData(DB_KEYS.DONORS, donors);
        
        // Also cancel/delete donations by this donor
        let donations = this.getDonations();
        donations = donations.filter(don => don.donorId !== id);
        this.setData(DB_KEYS.DONATIONS, donations);
    },
    updateDonor(updatedDonor) {
        const donors = this.getDonors();
        const index = donors.findIndex(d => d.id === updatedDonor.id);
        if (index !== -1) {
            donors[index] = { ...donors[index], ...updatedDonor };
            this.setData(DB_KEYS.DONORS, donors);
            // Update current user cache if applicable
            const curr = this.getCurrentUser();
            if (curr && curr.role === 'donor' && curr.data.id === updatedDonor.id) {
                curr.data = donors[index];
                this.setCurrentUser(curr.role, curr.data);
            }
            return true;
        }
        return false;
    },

    // Receivers
    getReceivers() { return this.getData(DB_KEYS.RECEIVERS); },
    addReceiver(receiver) {
        const receivers = this.getReceivers();
        receiver.id = 'receiver_' + Date.now();
        receivers.push(receiver);
        this.setData(DB_KEYS.RECEIVERS, receivers);
        return receiver;
    },
    deleteReceiver(id) {
        let receivers = this.getReceivers();
        receivers = receivers.filter(r => r.id !== id);
        this.setData(DB_KEYS.RECEIVERS, receivers);

        // Reset any reservations by this receiver
        const donations = this.getDonations();
        donations.forEach(don => {
            if (don.receiverId === id) {
                if (don.status === 'Accepted') {
                    don.status = 'Pending';
                    don.receiverId = null;
                    don.receiverName = null;
                }
            }
        });
        this.setData(DB_KEYS.DONATIONS, donations);
    },
    updateReceiver(updatedReceiver) {
        const receivers = this.getReceivers();
        const index = receivers.findIndex(r => r.id === updatedReceiver.id);
        if (index !== -1) {
            receivers[index] = { ...receivers[index], ...updatedReceiver };
            this.setData(DB_KEYS.RECEIVERS, receivers);
            // Update current user cache if applicable
            const curr = this.getCurrentUser();
            if (curr && curr.role === 'receiver' && curr.data.id === updatedReceiver.id) {
                curr.data = receivers[index];
                this.setCurrentUser(curr.role, curr.data);
            }
            return true;
        }
        return false;
    },

    // Donations
    getDonations() { return this.getData(DB_KEYS.DONATIONS); },
    addDonation(donation) {
        const donations = this.getDonations();
        donation.id = 'don_' + Date.now();
        donation.status = 'Pending';
        donation.receiverId = null;
        donation.receiverName = null;
        donation.createdAt = new Date().toISOString();
        donations.push(donation);
        this.setData(DB_KEYS.DONATIONS, donations);
        return donation;
    },
    updateDonationStatus(donationId, status, receiverId = null, receiverName = null) {
        const donations = this.getDonations();
        const index = donations.findIndex(d => d.id === donationId);
        if (index !== -1) {
            donations[index].status = status;
            if (receiverId) donations[index].receiverId = receiverId;
            if (receiverName) donations[index].receiverName = receiverName;
            this.setData(DB_KEYS.DONATIONS, donations);
            return donations[index];
        }
        return null;
    },
    deleteDonation(id) {
        let donations = this.getDonations();
        donations = donations.filter(d => d.id !== id);
        this.setData(DB_KEYS.DONATIONS, donations);
    },

    // Session Management
    getCurrentUser() {
        return JSON.parse(localStorage.getItem(DB_KEYS.CURRENT_USER)) || null;
    },
    setCurrentUser(role, data) {
        localStorage.setItem(DB_KEYS.CURRENT_USER, JSON.stringify({ role, data }));
    },
    logout() {
        localStorage.removeItem(DB_KEYS.CURRENT_USER);
    }
};

// Initialize DB immediately on script load
DB.init();
