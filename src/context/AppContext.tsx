import React, { createContext, useContext, useState, useEffect } from 'react';

// Interfaces
export interface Batch {
  id: string;
  batchNo: string;
  expiryDate: string; // YYYY-MM-DD
  quantity: number;
}

export interface InventoryItem {
  id: string;
  name: string;
  genericName: string;
  category: string;
  price: number; // Selling price
  purchasePrice: number;
  quantity: number; // Total across all batches
  threshold: number; // Low stock warning level
  location: string; // Rack / Shelf
  hsnCode: string; // HSN code for GST compliance
  batches: Batch[];
}

export interface InvoiceItem {
  itemId: string;
  itemName: string;
  batchNo: string;
  price: number;
  quantity: number;
}

export interface Invoice {
  id: string;
  invoiceNo: string;
  patientId: string;
  patientName: string;
  doctorName: string;
  items: InvoiceItem[];
  subtotal: number;
  discount: number;
  tax: number;
  cgst: number;
  sgst: number;
  total: number;
  paymentMode: 'Cash' | 'Card' | 'UPI' | 'Insurance';
  date: string; // YYYY-MM-DD HH:MM
}

export interface Patient {
  id: string;
  name: string;
  age: number;
  gender: 'Male' | 'Female' | 'Other';
  phone: string;
  bloodGroup: string;
  outstandingBalance: number;
  visitsCount: number;
  createdAt?: string;
  address?: string;
  duesHistory?: any[];
}

export interface Settings {
  pharmacyName: string;
  gstin: string;
  dlNo: string;
  taxRate: number;
  adminName: string;
  adminLicense: string;
  adminPhoto: string;
  adminUsername?: string;
  adminPassword?: string;
  pharmacyAddress?: string;
  securityQuestion?: string;
  securityAnswer?: string;
}

interface AppContextType {
  inventory: InventoryItem[];
  invoices: Invoice[];
  patients: Patient[];
  settings: Settings;
  theme: 'light' | 'dark';
  loading: boolean;
  isAuthenticated: boolean;
  setIsAuthenticated: (val: boolean) => void;
  toggleTheme: () => void;
  addInventoryItem: (item: Omit<InventoryItem, 'id' | 'quantity'>) => Promise<void>;
  updateInventoryItem: (id: string, updatedItem: Partial<InventoryItem>) => Promise<void>;
  deleteInventoryItem: (id: string) => Promise<void>;
  addInvoice: (invoice: Omit<Invoice, 'id' | 'invoiceNo' | 'date' | 'cgst' | 'sgst' | 'total'> & { cgst: number; sgst: number; total: number }) => Promise<Invoice>;
  addPatient: (patient: Omit<Patient, 'id' | 'visitsCount'>) => Promise<Patient>;
  updatePatient: (id: string, updatedPatient: Partial<Patient>) => Promise<void>;
  updateSettings: (newSettings: Settings) => Promise<void>;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

const API_BASE = 'http://localhost:3001/api';

const defaultSettings: Settings = {
  pharmacyName: 'MediBill Pharmacy Pro',
  gstin: '07AAAAA1111A1Z1',
  dlNo: 'DL-99824/20B, DL-99825/21B',
  taxRate: 12.0,
  adminName: 'Admin Operator',
  adminLicense: '#PR-2026-9812',
  adminPhoto: '',
  adminUsername: 'admin',
  adminPassword: 'admin',
  pharmacyAddress: ''
};

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [patients, setPatients] = useState<Patient[]>([]);
  const [settings, setSettings] = useState<Settings>(defaultSettings);
  
  const [settingsLoaded, setSettingsLoaded] = useState(false);
  const [dataLoading, setDataLoading] = useState(false);

  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(() => {
    return localStorage.getItem('medibill_auth') === 'true';
  });

  const loading = !settingsLoaded || (isAuthenticated && dataLoading);

  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    const saved = localStorage.getItem('medibill_theme');
    return (saved as 'light' | 'dark') || 'dark';
  });

  const securedFetch = async (url: string, options: RequestInit = {}) => {
    const token = localStorage.getItem('medibill_token');
    const headers: Record<string, string> = {
      'Authorization': `Bearer ${token}`,
      ...(options.headers as Record<string, string> || {})
    };
    if (options.body && !headers['Content-Type']) {
      headers['Content-Type'] = 'application/json';
    }
    
    const res = await fetch(url, { ...options, headers });
    
    if (res.status === 401) {
      // Don't auto-logout if we are checking settings initially before logging in
      if (!url.endsWith('/settings') || options.method !== 'GET') {
        localStorage.removeItem('medibill_auth');
        localStorage.removeItem('medibill_token');
        window.location.reload();
        throw new Error('Unauthorized');
      }
    }
    
    return res;
  };

  // Fetch initial data from backend API only when authenticated
  useEffect(() => {
    async function fetchAllData() {
      try {
        setDataLoading(true);
        const [inventoryRes, patientsRes, invoicesRes, settingsRes] = await Promise.all([
          securedFetch(`${API_BASE}/inventory`),
          securedFetch(`${API_BASE}/patients`),
          securedFetch(`${API_BASE}/invoices`),
          securedFetch(`${API_BASE}/settings`)
        ]);

        const inventoryData = await inventoryRes.json();
        const patientsData = await patientsRes.json();
        const invoicesData = await invoicesRes.json();
        const settingsData = await settingsRes.json();

        setInventory(inventoryData || []);
        setPatients(patientsData || []);
        setInvoices(invoicesData || []);
        if (settingsData) setSettings(settingsData);
      } catch (err) {
        console.error('Error fetching data from API server:', err);
      } finally {
        setDataLoading(false);
      }
    }

    if (isAuthenticated) {
      fetchAllData();
    } else {
      setDataLoading(false);
    }
  }, [isAuthenticated]);

  // Fetch settings (public) unconditionally on mount
  useEffect(() => {
    async function fetchSettings() {
      try {
        const res = await fetch(`${API_BASE}/settings`);
        const settingsData = await res.json();
        if (settingsData) setSettings(settingsData);
      } catch (err) {
        console.error('Error fetching settings:', err);
      } finally {
        setSettingsLoaded(true);
      }
    }
    fetchSettings();
  }, []);

  // Theme Sync effect
  useEffect(() => {
    localStorage.setItem('medibill_theme', theme);
    if (theme === 'light') {
      document.documentElement.classList.add('light-theme');
    } else {
      document.documentElement.classList.remove('light-theme');
    }
  }, [theme]);

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  // Inventory API Operations
  const addInventoryItem = async (item: Omit<InventoryItem, 'id' | 'quantity'>) => {
    try {
      const res = await securedFetch(`${API_BASE}/inventory`, {
        method: 'POST',
        body: JSON.stringify(item)
      });
      const newItem = await res.json();
      setInventory((prev) => [...prev, newItem]);
    } catch (err) {
      console.error('Error adding inventory item:', err);
    }
  };

  const updateInventoryItem = async (id: string, updatedFields: Partial<InventoryItem>) => {
    try {
      const res = await securedFetch(`${API_BASE}/inventory/${id}`, {
        method: 'PUT',
        body: JSON.stringify(updatedFields)
      });
      const updatedItem = await res.json();
      setInventory((prev) =>
        prev.map((item) => (item.id === id ? updatedItem : item))
      );
    } catch (err) {
      console.error('Error updating inventory item:', err);
    }
  };

  const deleteInventoryItem = async (id: string) => {
    try {
      await securedFetch(`${API_BASE}/inventory/${id}`, { method: 'DELETE' });
      setInventory((prev) => prev.filter((item) => item.id !== id));
    } catch (err) {
      console.error('Error deleting inventory item:', err);
    }
  };

  // Invoices API Operations (Also triggers stock update & patient visits on backend)
  const addInvoice = async (invoiceData: Omit<Invoice, 'id' | 'invoiceNo' | 'date' | 'cgst' | 'sgst' | 'total'> & { cgst: number; sgst: number; total: number }) => {
    try {
      const res = await securedFetch(`${API_BASE}/invoices`, {
        method: 'POST',
        body: JSON.stringify(invoiceData)
      });
      const newInvoice = await res.json();
      
      // Update local invoices state
      setInvoices((prev) => [newInvoice, ...prev]);

      // Refetch inventory and patients to sync updated quantities & visit counts
      const [invRes, patRes] = await Promise.all([
        securedFetch(`${API_BASE}/inventory`),
        securedFetch(`${API_BASE}/patients`)
      ]);
      const invData = await invRes.json();
      const patData = await patRes.json();
      setInventory(invData);
      setPatients(patData);

      return newInvoice;
    } catch (err) {
      console.error('Error adding invoice:', err);
      throw err;
    }
  };

  // Patients API Operations
  const addPatient = async (patientData: Omit<Patient, 'id' | 'visitsCount'>) => {
    try {
      const res = await securedFetch(`${API_BASE}/patients`, {
        method: 'POST',
        body: JSON.stringify(patientData)
      });
      const newPatient = await res.json();
      setPatients((prev) => [...prev, newPatient]);
      return newPatient;
    } catch (err) {
      console.error('Error adding patient:', err);
      throw err;
    }
  };

  const updatePatient = async (id: string, updatedFields: Partial<Patient>) => {
    try {
      const res = await securedFetch(`${API_BASE}/patients/${id}`, {
        method: 'PUT',
        body: JSON.stringify(updatedFields)
      });
      const updatedPat = await res.json();
      setPatients((prev) =>
        prev.map((pat) => (pat.id === id ? updatedPat : pat))
      );
    } catch (err) {
      console.error('Error updating patient:', err);
    }
  };

  // Settings API Operations
  const updateSettings = async (newSettings: Settings) => {
    try {
      const res = await securedFetch(`${API_BASE}/settings`, {
        method: 'PUT',
        body: JSON.stringify(newSettings)
      });
      const updated = await res.json();
      setSettings(updated);
    } catch (err) {
      console.error('Error updating settings:', err);
    }
  };

  return (
    <AppContext.Provider
      value={{
        inventory,
        invoices,
        patients,
        settings,
        theme,
        loading,
        isAuthenticated,
        setIsAuthenticated,
        toggleTheme,
        addInventoryItem,
        updateInventoryItem,
        deleteInventoryItem,
        addInvoice,
        addPatient,
        updatePatient,
        updateSettings
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
};
