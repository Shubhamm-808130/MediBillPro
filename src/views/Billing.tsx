import React, { useState, useEffect, useRef } from 'react';
import { useApp } from '../context/AppContext';
import type { InvoiceItem, Batch, Patient } from '../context/AppContext';
import { Modal } from '../components/Modal';
import { 
  Search, 
  UserPlus, 
  Trash2, 
  CreditCard, 
  Printer, 
  Activity,
  CheckCircle2,
  Keyboard
} from 'lucide-react';
import './Billing.css';

interface BillingProps {
  preSelectedInvoiceId?: string | null;
  clearPreSelectedInvoice?: () => void;
}

export const Billing: React.FC<BillingProps> = ({ preSelectedInvoiceId, clearPreSelectedInvoice }) => {
  const { inventory, invoices, patients, addInvoice, addPatient, settings } = useApp();

  useEffect(() => {
    if (preSelectedInvoiceId) {
      const invoice = invoices.find(inv => inv.id === preSelectedInvoiceId);
      if (invoice) {
        setGeneratedInvoice(invoice);
        setShowReceiptModal(true);
      }
      if (clearPreSelectedInvoice) {
        clearPreSelectedInvoice();
      }
    }
  }, [preSelectedInvoiceId, invoices, clearPreSelectedInvoice]);

  const getExpiryStatus = (expiryDateStr: string) => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const expDate = new Date(expiryDateStr);
    expDate.setHours(0, 0, 0, 0);
    const diffTime = expDate.getTime() - today.getTime();
    return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  };

  const formatExpiryDate = (dateStr: string) => {
    if (!dateStr) return '';
    const parts = dateStr.split('-');
    if (parts.length === 3) {
      const [year, month, day] = parts;
      return `${day}-${month}-${year}`;
    }
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return dateStr;
    const dd = String(d.getDate()).padStart(2, '0');
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const yyyy = d.getFullYear();
    return `${dd}-${mm}-${yyyy}`;
  };

  // Inputs Ref mapping for keyboard shortcuts
  const patientInputRef = useRef<HTMLInputElement>(null);
  const itemInputRef = useRef<HTMLInputElement>(null);
  const doctorInputRef = useRef<HTMLInputElement>(null);
  const qtyInputRef = useRef<HTMLInputElement>(null);

  // State variables
  const [selectedPatient, setSelectedPatient] = useState<Patient | null>(null);
  const [patientSearch, setPatientSearch] = useState('');
  const [showPatientDropdown, setShowPatientDropdown] = useState(false);
  const [patientActiveIndex, setPatientActiveIndex] = useState(0);

  const [doctorName, setDoctorName] = useState('');

  const [itemSearch, setItemSearch] = useState('');
  const [showItemDropdown, setShowItemDropdown] = useState(false);
  const [selectedItem, setSelectedItem] = useState<any | null>(null);
  const [selectedBatch, setSelectedBatch] = useState<Batch | null>(null);
  const [itemQty, setItemQty] = useState<number>(1);
  const [itemActiveIndex, setItemActiveIndex] = useState(0);

  // Cart
  const [cart, setCart] = useState<InvoiceItem[]>([]);
  const [discount, setDiscount] = useState<number>(0);
  const [taxRate] = useState<number>(12); // Default 12% combined GST (6% CGST + 6% SGST)

  // Modals
  const [showPatientModal, setShowPatientModal] = useState(false);
  const [newPatientName, setNewPatientName] = useState('');
  const [newPatientAge, setNewPatientAge] = useState<number>(30);
  const [newPatientGender, setNewPatientGender] = useState<'Male' | 'Female' | 'Other'>('Male');
  const [newPatientPhone, setNewPatientPhone] = useState('');
  const [newPatientBlood, setNewPatientBlood] = useState('O+');
  const [newPatientAddress, setNewPatientAddress] = useState('');

  // Checkout Receipt
  const [showReceiptModal, setShowReceiptModal] = useState(false);
  const [generatedInvoice, setGeneratedInvoice] = useState<any | null>(null);
  const [paymentMode, setPaymentMode] = useState<'Cash' | 'Card' | 'UPI' | 'Insurance'>('Cash');

  // Filters
  const filteredPatients = patients.filter(p => 
    p.name.toLowerCase().includes(patientSearch.toLowerCase()) || 
    p.phone.includes(patientSearch)
  );

  const filteredItems = inventory.filter(item => 
    (item.name.toLowerCase().includes(itemSearch.toLowerCase()) || 
    item.genericName.toLowerCase().includes(itemSearch.toLowerCase())) &&
    item.quantity > 0
  );

  // Calculations
  const subtotal = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const tax = parseFloat(((subtotal - discount) * (taxRate / 100)).toFixed(2));
  const cgst = parseFloat((tax / 2).toFixed(2));
  const sgst = parseFloat((tax / 2).toFixed(2));
  const total = Math.max(0, subtotal - discount + tax);

  // Process Checkout
  const handleCheckout = async () => {
    if (!selectedPatient) {
      alert('Please select or register a patient first (Press F2).');
      return;
    }
    if (cart.length === 0) {
      alert('Your billing cart is empty. Add items first (Press F6).');
      return;
    }

    try {
      const invoice = await addInvoice({
        patientId: selectedPatient.id,
        patientName: selectedPatient.name,
        doctorName: doctorName || 'Self / OTC',
        items: cart,
        subtotal,
        discount,
        tax,
        cgst,
        sgst,
        total,
        paymentMode
      });

      setGeneratedInvoice(invoice);
      setShowReceiptModal(true);

      // Reset Cart & Patient fields
      setCart([]);
      setSelectedPatient(null);
      setPatientSearch('');
      setDoctorName('');
      setDiscount(0);
    } catch (err) {
      console.error('Checkout error:', err);
      alert('Failed to process checkout. Please check server connection.');
    }
  };

  // Keyboard Shortcuts Handler
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // F2 to focus patient search
      if (e.key === 'F2') {
        e.preventDefault();
        patientInputRef.current?.focus();
        patientInputRef.current?.select();
        setShowPatientDropdown(true);
      }
      // F6 to focus medicine search
      if (e.key === 'F6') {
        e.preventDefault();
        itemInputRef.current?.focus();
        itemInputRef.current?.select();
        setShowItemDropdown(true);
      }
      // End to trigger checkout
      if (e.key === 'End') {
        e.preventDefault();
        handleCheckout();
      }
      // Escape to close modals
      if (e.key === 'Escape') {
        setShowPatientModal(false);
        setShowReceiptModal(false);
        setShowPatientDropdown(false);
        setShowItemDropdown(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [selectedPatient, cart, doctorName, subtotal, discount, tax, total, paymentMode]);

  // Autocomplete navigation: Patients
  const handlePatientKeyDown = (e: React.KeyboardEvent) => {
    if (!showPatientDropdown || filteredPatients.length === 0) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setPatientActiveIndex((prev) => (prev + 1) % filteredPatients.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setPatientActiveIndex((prev) => (prev - 1 + filteredPatients.length) % filteredPatients.length);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const patient = filteredPatients[patientActiveIndex];
      if (patient) {
        setSelectedPatient(patient);
        setPatientSearch(patient.name);
        setShowPatientDropdown(false);
        // Focus doctor input next
        doctorInputRef.current?.focus();
      }
    }
  };

  // Autocomplete navigation: Medicines
  const handleItemKeyDown = (e: React.KeyboardEvent) => {
    if (!showItemDropdown || filteredItems.length === 0) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setItemActiveIndex((prev) => (prev + 1) % filteredItems.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setItemActiveIndex((prev) => (prev - 1 + filteredItems.length) % filteredItems.length);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const item = filteredItems[itemActiveIndex];
      if (item) {
        setSelectedItem(item);
        setItemSearch(item.name);
        setShowItemDropdown(false);
        const validBatch = item.batches.find((b: Batch) => getExpiryStatus(b.expiryDate) > 0 && b.quantity > 0);
        setSelectedBatch(validBatch || null);
        // Move focus to Quantity input
        setTimeout(() => {
          qtyInputRef.current?.focus();
          qtyInputRef.current?.select();
        }, 50);
      }
    }
  };

  // Cart Actions
  const handleAddItemToCart = () => {
    if (!selectedItem || !selectedBatch) return;
    if (itemQty <= 0) return;

    if (itemQty > selectedBatch.quantity) {
      alert(`Only ${selectedBatch.quantity} units available in Batch ${selectedBatch.batchNo}`);
      return;
    }

    const existingIndex = cart.findIndex(
      (c) => c.itemId === selectedItem.id && c.batchNo === selectedBatch.batchNo
    );

    if (existingIndex > -1) {
      const newQty = cart[existingIndex].quantity + itemQty;
      if (newQty > selectedBatch.quantity) {
        alert(`Cannot add more. Max batch quantity is ${selectedBatch.quantity}`);
        return;
      }
      const updatedCart = [...cart];
      updatedCart[existingIndex].quantity = newQty;
      setCart(updatedCart);
    } else {
      const newItem: InvoiceItem = {
        itemId: selectedItem.id,
        itemName: selectedItem.name,
        batchNo: selectedBatch.batchNo,
        price: selectedItem.price,
        quantity: itemQty
      };
      setCart([...cart, newItem]);
    }

    // Reset selectors & refocus item lookup
    setSelectedItem(null);
    setSelectedBatch(null);
    setItemSearch('');
    setItemQty(1);
    itemInputRef.current?.focus();
  };

  const handleRemoveFromCart = (index: number) => {
    setCart(cart.filter((_, i) => i !== index));
  };

  // Register Patient Quick Action
  const handleRegisterPatient = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPatientName || !newPatientPhone) return;

    const patient = await addPatient({
      name: newPatientName,
      age: Number(newPatientAge),
      gender: newPatientGender,
      phone: newPatientPhone,
      bloodGroup: newPatientBlood,
      outstandingBalance: 0,
      address: newPatientAddress
    });

    setSelectedPatient(patient);
    setPatientSearch(patient.name);
    setShowPatientModal(false);
    
    // Reset Form
    setNewPatientName('');
    setNewPatientAge(30);
    setNewPatientGender('Male');
    setNewPatientPhone('');
    setNewPatientBlood('O+');
    setNewPatientAddress('');
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="billing-view animate-fade-in">
      <div className="view-title-bar">
        <h1>Medical Billing Console</h1>
        <p className="subtitle">GST-compliant invoice desk with HSN lookups and keyboard-driven efficiency</p>
      </div>

      <div className="billing-layout">
        {/* Left Side: Invoice Builder */}
        <div className="builder-section glass-panel">
          <div className="builder-header">
            <h3>Billing Cart</h3>
            <span className="badge badge-indigo">{cart.length} Items Selected</span>
          </div>

          <div className="builder-body">
            {cart.length === 0 ? (
              <div className="empty-cart-state">
                <p>No medicines added to billing yet.</p>
                <span>Use the search bar on the right to select items and add them to this cart.</span>
              </div>
            ) : (
              <table className="custom-table billing-table">
                <thead>
                  <tr>
                    <th>Item Description</th>
                    <th>HSN</th>
                    <th>Batch</th>
                    <th>Price</th>
                    <th>Qty</th>
                    <th>Total</th>
                    <th style={{ width: '40px' }}></th>
                  </tr>
                </thead>
                <tbody>
                  {cart.map((item, index) => {
                    const origItem = inventory.find(inv => inv.id === item.itemId);
                    const hsn = origItem ? origItem.hsnCode : '------';
                    return (
                      <tr key={index} className="cart-row">
                        <td>{item.itemName}</td>
                        <td><span className="hsn-code">{hsn}</span></td>
                        <td><span className="badge badge-amber">{item.batchNo}</span></td>
                        <td>₹{item.price}</td>
                        <td>{item.quantity}</td>
                        <td>₹{(item.price * item.quantity).toFixed(2)}</td>
                        <td>
                          <button 
                            className="btn-icon text-rose" 
                            onClick={() => handleRemoveFromCart(index)}
                            title="Remove item"
                          >
                            <Trash2 size={15} />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>

          {/* Keyboard Shortcuts Helper Panel */}
          <div className="keyboard-shortcuts-helper">
            <Keyboard size={16} />
            <span>Shortcuts:</span>
            <kbd>[F2] Patient Lookup</kbd>
            <kbd>[F6] Medicine Lookup</kbd>
            <kbd>[Enter] Confirm Item</kbd>
            <kbd>[End] Process Invoice</kbd>
            <kbd>[Esc] Close Dialogs</kbd>
          </div>
        </div>

        {/* Right Side: Search & Configuration Panels */}
        <div className="panel-section">
          {/* Patient Lookup Panel */}
          <div className="config-card glass-panel">
            <div className="panel-header-flex">
              <h3 className="section-title">Patient & Doctor</h3>
              <button 
                className="btn btn-secondary btn-icon-only flex-gap"
                onClick={() => setShowPatientModal(true)}
              >
                <UserPlus size={15} /> Register New
              </button>
            </div>
            
            <div className="input-search-wrapper" style={{ position: 'relative', marginBottom: '12px' }}>
              <Search className="search-input-icon" size={16} />
              <input 
                ref={patientInputRef}
                type="text" 
                className="input-field pad-search"
                placeholder="Search patient... [F2]"
                value={patientSearch}
                onChange={(e) => {
                  setPatientSearch(e.target.value);
                  setShowPatientDropdown(true);
                  setPatientActiveIndex(0);
                  if (selectedPatient && e.target.value !== selectedPatient.name) {
                    setSelectedPatient(null);
                  }
                }}
                onFocus={() => setShowPatientDropdown(true)}
                onKeyDown={handlePatientKeyDown}
              />
              
              {showPatientDropdown && patientSearch && (
                <div className="autocomplete-dropdown glass-panel">
                  {filteredPatients.length === 0 ? (
                    <div className="dropdown-no-results">No patients found. Click Register.</div>
                  ) : (
                    filteredPatients.map((p, idx) => (
                      <div 
                        key={p.id} 
                        className={`dropdown-item ${idx === patientActiveIndex ? 'autocomplete-active' : ''}`}
                        onClick={() => {
                          setSelectedPatient(p);
                          setPatientSearch(p.name);
                          setShowPatientDropdown(false);
                          doctorInputRef.current?.focus();
                        }}
                      >
                        <div className="patient-dropdown-info">
                          <strong>{p.name}</strong>
                          <span>Phone: {p.phone} | Age: {p.age}</span>
                        </div>
                        <span className="badge badge-indigo">Select</span>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>

            {/* Prescribing Doctor Input */}
            <div className="form-group">
              <label className="input-label">Prescribed By Doctor</label>
              <input 
                ref={doctorInputRef}
                type="text" 
                className="input-field" 
                placeholder="e.g. Dr. Amit Roy (or Self)"
                value={doctorName}
                onChange={(e) => setDoctorName(e.target.value)}
              />
            </div>

            {selectedPatient && (
              <div className="selected-patient-box animate-scale-in">
                <div className="patient-avatar">{selectedPatient.name[0]}</div>
                <div className="patient-summary">
                  <h4>{selectedPatient.name} ({selectedPatient.gender}, {selectedPatient.age} yrs)</h4>
                  <p>Phone: {selectedPatient.phone} | Blood: {selectedPatient.bloodGroup}</p>
                  {selectedPatient.outstandingBalance > 0 && (
                    <span className="badge badge-rose">Due: ₹{selectedPatient.outstandingBalance}</span>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Medicine Search & Batch Select Panel */}
          <div className="config-card glass-panel">
            <h3 className="section-title">Item Lookup & Batches</h3>
            
            <div className="input-search-wrapper" style={{ position: 'relative', marginBottom: '16px' }}>
              <Search className="search-input-icon" size={16} />
              <input 
                ref={itemInputRef}
                type="text" 
                className="input-field pad-search"
                placeholder="Search medicine... [F6]"
                value={itemSearch}
                onChange={(e) => {
                  setItemSearch(e.target.value);
                  setShowItemDropdown(true);
                  setItemActiveIndex(0);
                }}
                onFocus={() => setShowItemDropdown(true)}
                onKeyDown={handleItemKeyDown}
              />

              {showItemDropdown && itemSearch && (
                <div className="autocomplete-dropdown glass-panel">
                  {filteredItems.length === 0 ? (
                    <div className="dropdown-no-results">No medicines in stock.</div>
                  ) : (
                    filteredItems.map((item, idx) => (
                      <div 
                        key={item.id} 
                        className={`dropdown-item ${idx === itemActiveIndex ? 'autocomplete-active' : ''}`}
                        onClick={() => {
                          setSelectedItem(item);
                          setItemSearch(item.name);
                          setShowItemDropdown(false);
                          const validBatch = item.batches.find((b: Batch) => getExpiryStatus(b.expiryDate) > 0 && b.quantity > 0);
                          setSelectedBatch(validBatch || null);
                          setTimeout(() => qtyInputRef.current?.focus(), 50);
                        }}
                      >
                        <div className="item-dropdown-info">
                          <strong>{item.name}</strong>
                          <span>HSN: {item.hsnCode} | Formula: {item.genericName}</span>
                        </div>
                        <div className="item-dropdown-stock text-right">
                          <strong>₹{item.price}</strong>
                          <span className="text-muted" style={{ fontSize: '11px' }}>{item.quantity} in stock</span>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>

            {selectedItem && (
              <div className="batch-selection-panel animate-scale-in">
                <div className="selected-item-info">
                  <h4>{selectedItem.name}</h4>
                  <p>Generic: {selectedItem.genericName} | HSN: {selectedItem.hsnCode}</p>
                </div>

                <div className="form-group" style={{ marginTop: '12px' }}>
                  <label className="input-label">Select Available Batch</label>
                  <select 
                    className="input-field"
                    value={selectedBatch?.id || ''}
                    onChange={(e) => {
                      const batch = selectedItem.batches.find((b: Batch) => b.id === e.target.value);
                      setSelectedBatch(batch || null);
                    }}
                  >
                    {!selectedBatch && (
                      <option value="" disabled>
                        ⚠️ No Safe/Active Batches Available
                      </option>
                    )}
                    {selectedItem.batches.map((b: Batch) => {
                      const diffDays = getExpiryStatus(b.expiryDate);
                      const isDisabled = diffDays <= 0;
                      
                      let labelSuffix = '';
                      if (diffDays < 0) {
                        labelSuffix = '❌ [EXPIRED - BLOCKED]';
                      } else if (diffDays === 0) {
                        labelSuffix = '❌ [EXPIRES TODAY - BLOCKED]';
                      } else if (diffDays === 1) {
                        labelSuffix = '⚠️ [EXPIRES TOMORROW]';
                      } else if (diffDays === 2) {
                        labelSuffix = '⚠️ [EXPIRES IN 2 DAYS]';
                      } else if (diffDays === 3) {
                        labelSuffix = '⚠️ [EXPIRES IN 3 DAYS]';
                      } else if (diffDays >= 4 && diffDays <= 10) {
                        labelSuffix = `⚠️ [EXPIRING SOON - ${diffDays} days left]`;
                      }
                      
                      return (
                        <option key={b.id} value={b.id} disabled={isDisabled}>
                          Batch {b.batchNo} (Exp: {formatExpiryDate(b.expiryDate)}) - Qty: {b.quantity} {labelSuffix}
                        </option>
                      );
                    })}
                  </select>
                </div>

                <div className="qty-adder-row">
                  <div className="form-group" style={{ flex: 1 }}>
                    <label className="input-label">Quantity</label>
                    <input 
                      ref={qtyInputRef}
                      type="number" 
                      className="input-field" 
                      min="1" 
                      max={selectedBatch?.quantity || 1}
                      value={itemQty}
                      onChange={(e) => setItemQty(Math.max(1, parseInt(e.target.value) || 1))}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleAddItemToCart();
                        }
                      }}
                    />
                  </div>
                  <button 
                    className="btn btn-primary btn-add-cart"
                    onClick={handleAddItemToCart}
                  >
                    Add [Enter]
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Pricing Calculations & Invoice Summary */}
          <div className="config-card glass-panel pricing-card">
            <h3 className="section-title">Invoice Checkout</h3>
            
            <div className="pricing-summary">
              <div className="pricing-row">
                <span>Subtotal</span>
                <span>₹{subtotal.toFixed(2)}</span>
              </div>

              <div className="pricing-row flex-align-center">
                <span>Discount (₹)</span>
                <input 
                  type="number" 
                  className="input-field inline-number-input"
                  min="0"
                  max={subtotal}
                  value={discount}
                  onChange={(e) => setDiscount(Math.max(0, parseFloat(e.target.value) || 0))}
                />
              </div>

              <div className="pricing-row">
                <span>CGST (6%)</span>
                <span>₹{cgst.toFixed(2)}</span>
              </div>

              <div className="pricing-row">
                <span>SGST (6%)</span>
                <span>₹{sgst.toFixed(2)}</span>
              </div>

              <hr className="pricing-divider" />

              <div className="pricing-row grand-total">
                <span>Grand Total</span>
                <span className="text-glow-indigo">₹{total.toFixed(2)}</span>
              </div>
            </div>

            <div className="payment-options">
              <label className="input-label">Payment Mode</label>
              <div className="payment-modes-grid">
                {(['Cash', 'UPI'] as const).map(mode => (
                  <button
                    key={mode}
                    className={`payment-mode-btn ${paymentMode === mode ? 'active' : ''}`}
                    onClick={() => setPaymentMode(mode)}
                  >
                    {mode}
                  </button>
                ))}
              </div>
            </div>

            <button 
              className="btn btn-emerald checkout-btn"
              onClick={handleCheckout}
              disabled={cart.length === 0}
            >
              <CreditCard size={18} /> Checkout [End]
            </button>
          </div>
        </div>
      </div>

      {/* Register Patient Modal */}
      <Modal 
        isOpen={showPatientModal} 
        onClose={() => setShowPatientModal(false)}
        title="Register New Patient"
      >
        <form onSubmit={handleRegisterPatient} className="patient-form">
          <div className="form-group">
            <label className="input-label">Full Name</label>
            <input 
              type="text" 
              className="input-field" 
              required
              value={newPatientName}
              onChange={(e) => setNewPatientName(e.target.value)}
            />
          </div>

          <div className="form-row-2">
            <div className="form-group">
              <label className="input-label">Age</label>
              <input 
                type="number" 
                className="input-field" 
                required
                min="0"
                value={newPatientAge}
                onChange={(e) => setNewPatientAge(parseInt(e.target.value) || 0)}
              />
            </div>
            <div className="form-group">
              <label className="input-label">Gender</label>
              <select 
                className="input-field"
                value={newPatientGender}
                onChange={(e) => setNewPatientGender(e.target.value as any)}
              >
                <option value="Male">Male</option>
                <option value="Female">Female</option>
                <option value="Other">Other</option>
              </select>
            </div>
          </div>

          <div className="form-row-2">
            <div className="form-group">
              <label className="input-label">Phone Number</label>
              <input 
                type="tel" 
                className="input-field" 
                required
                value={newPatientPhone}
                onChange={(e) => setNewPatientPhone(e.target.value)}
              />
            </div>
            <div className="form-group">
              <label className="input-label">Blood Group</label>
              <input 
                type="text" 
                className="input-field" 
                placeholder="e.g. O+, A-"
                value={newPatientBlood}
                onChange={(e) => setNewPatientBlood(e.target.value)}
              />
            </div>
          </div>

          <div className="form-group">
            <label className="input-label">Address</label>
            <input 
              type="text" 
              className="input-field" 
              placeholder="e.g. Dwarka Sector 12, Delhi"
              value={newPatientAddress}
              onChange={(e) => setNewPatientAddress(e.target.value)}
            />
          </div>

          <button type="submit" className="btn btn-primary" style={{ width: '100%', marginTop: '10px' }}>
            Register & Select Patient
          </button>
        </form>
      </Modal>

      {/* Invoice Receipt Modal */}
      <Modal
        isOpen={showReceiptModal}
        onClose={() => setShowReceiptModal(false)}
        title="Payment Successful"
      >
        {generatedInvoice && (
          <div className="receipt-container">
            <div className="receipt-success-banner">
              <CheckCircle2 size={40} className="success-icon" />
              <h3>Invoice Generated</h3>
              <p>Invoice # {generatedInvoice.invoiceNo}</p>
            </div>

            <div className="receipt-print-area" id="print-area">
              <div className="receipt-print-header">
                <div className="pharmacy-brand">
                  <Activity size={24} className="text-indigo" />
                  <div>
                    <h2>{settings.pharmacyName || 'MediBill Pharmacy'}</h2>
                    {settings.pharmacyAddress && <p style={{ fontSize: '11px', color: 'var(--text-secondary)', margin: '2px 0 0 0' }}>{settings.pharmacyAddress}</p>}
                    <span className="brand-compliance-sub">GSTIN: {settings.gstin || '----------------'} | D.L. No: {settings.dlNo || '----------------'}</span>
                  </div>
                </div>
                <div className="receipt-meta">
                  <p><strong>Invoice No:</strong> {generatedInvoice.invoiceNo}</p>
                  <p><strong>Date:</strong> {generatedInvoice.date}</p>
                </div>
              </div>

              <hr className="receipt-hr" />

              <div className="receipt-patient-details-grid">
                <div>
                  <p><strong>Patient Name:</strong> {generatedInvoice.patientName}</p>
                  <p><strong>Prescribed By:</strong> {generatedInvoice.doctorName}</p>
                </div>
                <div className="text-right">
                  <p><strong>Payment Mode:</strong> {generatedInvoice.paymentMode}</p>
                </div>
              </div>

              <table className="receipt-items-table">
                <thead>
                  <tr>
                    <th>Item Description</th>
                    <th>HSN</th>
                    <th>Batch</th>
                    <th className="text-right">Price</th>
                    <th className="text-right">Qty</th>
                    <th className="text-right">Total</th>
                  </tr>
                </thead>
                <tbody>
                  {generatedInvoice.items.map((item: any, i: number) => {
                    const origItem = inventory.find(inv => inv.id === item.itemId);
                    const hsn = origItem ? origItem.hsnCode : '------';
                    return (
                      <tr key={i}>
                        <td>{item.itemName}</td>
                        <td>{hsn}</td>
                        <td>{item.batchNo}</td>
                        <td className="text-right">₹{item.price}</td>
                        <td className="text-right">{item.quantity}</td>
                        <td className="text-right">₹{(item.price * item.quantity).toFixed(2)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>

              <hr className="receipt-hr" />

              <div className="receipt-summary-totals">
                <div className="receipt-summary-row">
                  <span>Subtotal:</span>
                  <span>₹{generatedInvoice.subtotal.toFixed(2)}</span>
                </div>
                {generatedInvoice.discount > 0 && (
                  <div className="receipt-summary-row">
                    <span>Discount:</span>
                    <span>- ₹{generatedInvoice.discount.toFixed(2)}</span>
                  </div>
                )}
                <div className="receipt-summary-row">
                  <span>CGST (6%):</span>
                  <span>+ ₹{generatedInvoice.cgst.toFixed(2)}</span>
                </div>
                <div className="receipt-summary-row">
                  <span>SGST (6%):</span>
                  <span>+ ₹{generatedInvoice.sgst.toFixed(2)}</span>
                </div>
                <div className="receipt-summary-row receipt-grand-total">
                  <span>Grand Total:</span>
                  <span>₹{generatedInvoice.total.toFixed(2)}</span>
                </div>
                <hr className="receipt-hr" style={{ margin: '8px 0', borderStyle: 'dashed' }} />
                <div className="receipt-summary-row" style={{ fontSize: '12px', fontWeight: '600', color: 'var(--text-secondary)' }}>
                  <span>Outstanding Dues:</span>
                  <span>
                    {selectedPatient && selectedPatient.outstandingBalance > 0 
                      ? `₹${selectedPatient.outstandingBalance.toFixed(2)}` 
                      : 'No Dues / Paid'}
                  </span>
                </div>
              </div>
            </div>

            <div className="receipt-actions">
              <button className="btn btn-secondary" onClick={handlePrint}>
                <Printer size={16} /> Print Receipt
              </button>
              <button className="btn btn-primary" onClick={() => setShowReceiptModal(false)}>
                Done & Close
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};
