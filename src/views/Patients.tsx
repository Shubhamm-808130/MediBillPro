import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { Modal } from '../components/Modal';
import { 
  Search, 
  UserPlus, 
  History, 
  Phone, 
  Droplet, 
  Activity, 
  CircleDollarSign
} from 'lucide-react';
import './Patients.css';

export const Patients: React.FC = () => {
  const { patients, invoices, addPatient, updatePatient, settings } = useApp();

  // Selected patient for details view
  const [selectedPatientId, setSelectedPatientId] = useState<string | null>(
    patients.length > 0 ? patients[0].id : null
  );

  const [searchTerm, setSearchTerm] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);

  // Form State
  const [name, setName] = useState('');
  const [age, setAge] = useState<number>(35);
  const [gender, setGender] = useState<'Male' | 'Female' | 'Other'>('Male');
  const [phone, setPhone] = useState('');
  const [bloodGroup, setBloodGroup] = useState('O+');
  const [balance, setBalance] = useState<number>(0);
  const [address, setAddress] = useState('');

  // Edit Dues Form State
  const [showDuesModal, setShowDuesModal] = useState(false);
  const [paymentAmount, setPaymentAmount] = useState<number>(0);
  const [paymentMethod, setPaymentMethod] = useState<'Cash' | 'UPI'>('Cash');
  const [duesReceipt, setDuesReceipt] = useState<{
    patientName: string;
    date: string;
    amount: number;
    method: string;
    remaining: number;
  } | null>(null);

  const activePatient = patients.find(p => p.id === selectedPatientId) || null;

  // Filtered patients list (limited to top 35 for extreme performance)
  const allFilteredPatients = patients.filter(p => 
    p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    p.phone.includes(searchTerm)
  );

  const filteredPatients = allFilteredPatients.slice(0, 35);

  // Patient detailed calculations
  const patientInvoices = invoices.filter(inv => inv.patientId === selectedPatientId);
  const totalSpend = patientInvoices.reduce((sum, inv) => sum + inv.total, 0);

  // Aggregate medication history
  const medicationHistoryMap: { [key: string]: { qty: number, lastDate: string } } = {};
  patientInvoices.forEach(inv => {
    inv.items.forEach(item => {
      const existing = medicationHistoryMap[item.itemName];
      if (existing) {
        existing.qty += item.quantity;
        if (new Date(inv.date) > new Date(existing.lastDate)) {
          existing.lastDate = inv.date;
        }
      } else {
        medicationHistoryMap[item.itemName] = {
          qty: item.quantity,
          lastDate: inv.date
        };
      }
    });
  });

  const medicationHistory = Object.entries(medicationHistoryMap).map(([name, info]) => ({
    name,
    qty: info.qty,
    lastDate: info.lastDate
  }));

  // Handlers
  const handleRegisterPatient = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !phone) return;

    const patient = await addPatient({
      name,
      age: Number(age),
      gender,
      phone,
      bloodGroup,
      outstandingBalance: Number(balance),
      address
    });

    setSelectedPatientId(patient.id);
    setShowAddModal(false);

    // Reset Form
    setName('');
    setAge(35);
    setGender('Male');
    setPhone('');
    setBloodGroup('O+');
    setBalance(0);
    setAddress('');
  };

  const handlePayDues = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activePatient) return;

    const newBalance = Math.max(0, activePatient.outstandingBalance - paymentAmount);
    const now = new Date();
    const dateStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    
    const newPayment = {
      date: dateStr,
      amount: paymentAmount,
      method: paymentMethod
    };
    
    const updatedHistory = [...(activePatient.duesHistory || []), newPayment];
    
    await updatePatient(activePatient.id, { 
      outstandingBalance: newBalance,
      duesHistory: updatedHistory
    });

    setDuesReceipt({
      patientName: activePatient.name,
      date: dateStr,
      amount: paymentAmount,
      method: paymentMethod,
      remaining: newBalance
    });

    setShowDuesModal(false);
    setPaymentAmount(0);
    setPaymentMethod('Cash');
  };

  return (
    <div className="patients-view animate-fade-in">
      <div className="view-title-bar flex-between-header">
        <div>
          <h1>Patient Database Registry</h1>
          <p className="subtitle">Maintain demographic profiles, check historical prescription lists, and manage balances</p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowAddModal(true)}>
          <UserPlus size={16} /> Register Patient
        </button>
      </div>

      <div className="patients-layout">
        {/* Left Side: Patient list search */}
        <div className="patient-list-panel glass-panel">
          <div className="list-search-header">
            <Search size={16} className="search-icon" />
            <input 
              type="text" 
              placeholder="Search by name or phone..." 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>

          <div className="patients-scroll-list">
            {filteredPatients.length === 0 ? (
              <div className="empty-list-info">No patients found.</div>
            ) : (
              filteredPatients.map(p => {
                const isActive = p.id === selectedPatientId;
                return (
                  <div 
                    key={p.id}
                    className={`patient-list-card ${isActive ? 'active' : ''}`}
                    onClick={() => setSelectedPatientId(p.id)}
                  >
                    <div className="patient-card-avatar">{p.name[0]}</div>
                    <div className="patient-card-info">
                      <h4>{p.name}</h4>
                      <p>Age: {p.age} | {p.gender}</p>
                      <p className="phone-sub"><Phone size={10} style={{ display: 'inline', marginRight: '4px' }} />{p.phone}</p>
                    </div>
                    <div className="patient-card-side">
                      <span className="visits-lbl">{p.visitsCount} visits</span>
                      {p.outstandingBalance > 0 && (
                        <span className="badge badge-rose text-right-badge">₹{p.outstandingBalance} Due</span>
                      )}
                    </div>
                  </div>
                );
              })
            )}
            {allFilteredPatients.length > 35 && (
              <div style={{ padding: '10px 14px', fontSize: '11px', color: 'var(--text-muted)', textAlign: 'center', borderTop: '1px solid var(--border-color)', background: 'rgba(255,255,255,0.01)' }}>
                * Showing first 35 of {allFilteredPatients.length} patients. Type to search more...
              </div>
            )}
          </div>
        </div>

        {/* Right Side: Selected Patient details (Medical & Billing histories) */}
        <div className="patient-details-panel">
          {activePatient ? (
            <div className="details-container animate-scale-in">
              {/* Profile Card */}
              <div className="patient-profile-card glass-panel">
                <div className="profile-top">
                  <div className="profile-avatar-large">{activePatient.name[0]}</div>
                  <div className="profile-primary">
                    <h2>{activePatient.name}</h2>
                    <p>Phone: {activePatient.phone} | Age: {activePatient.age} | Gender: {activePatient.gender}</p>
                    <p style={{ fontSize: '13px', color: 'var(--text-secondary)', marginTop: '4px' }}>
                      Address: {activePatient.address || 'Not Provided'}
                    </p>
                    <div className="profile-badges-row" style={{ marginTop: '8px' }}>
                      <span className="badge badge-indigo flex-gap"><Droplet size={11} /> Blood: {activePatient.bloodGroup}</span>
                      <span className="badge badge-emerald">Lifetime Visits: {activePatient.visitsCount}</span>
                    </div>
                  </div>
                </div>

                <div className="financial-stats-row">
                  <div className="fin-stat">
                    <span className="fin-label">Outstanding Balance</span>
                    <h3 className={`fin-val ${activePatient.outstandingBalance > 0 ? 'text-rose' : 'text-emerald'}`}>
                      ₹{activePatient.outstandingBalance.toFixed(2)}
                    </h3>
                    {activePatient.outstandingBalance > 0 && (
                      <button className="pay-dues-btn" onClick={() => setShowDuesModal(true)}>
                        <CircleDollarSign size={13} /> Pay Dues
                      </button>
                    )}
                  </div>
                  <div className="fin-stat">
                    <span className="fin-label">Total Amount Spent</span>
                    <h3 className="fin-val text-glow-indigo">₹{totalSpend.toFixed(2)}</h3>
                    <span className="fin-sub">Across {patientInvoices.length} invoices</span>
                  </div>
                </div>
              </div>

              {/* Lists Split */}
              <div className="history-split-grids">
                {/* Billing History */}
                <div className="history-card glass-panel">
                  <div className="history-header">
                    <History size={16} className="text-indigo" />
                    <h3>Billing History</h3>
                  </div>
                  <div className="history-body">
                    {patientInvoices.length === 0 ? (
                      <div className="empty-history">No billing logs for this patient.</div>
                    ) : (
                      <div className="history-list scrollable-history">
                        {patientInvoices.map(inv => (
                          <div key={inv.id} className="history-item">
                            <div className="item-left">
                              <h4>{inv.invoiceNo}</h4>
                              <p className="item-date">{inv.date}</p>
                              <p className="item-preview-list">
                                {inv.items.map(i => `${i.itemName} (x${i.quantity})`).join(', ')}
                              </p>
                            </div>
                            <div className="item-right text-right">
                              <h4>₹{inv.total.toFixed(2)}</h4>
                              <span className="badge badge-indigo">{inv.paymentMode}</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                {/* Prescribed Medication list */}
                <div className="history-card glass-panel">
                  <div className="history-header">
                    <Activity size={16} className="text-teal" />
                    <h3>Medication History</h3>
                  </div>
                  <div className="history-body">
                    {medicationHistory.length === 0 ? (
                      <div className="empty-history">No medicine purchases recorded.</div>
                    ) : (
                      <div className="history-list scrollable-history">
                        {medicationHistory.map((med, i) => (
                          <div key={i} className="med-history-item">
                            <div className="med-details">
                              <h4>{med.name}</h4>
                              <p>Last Purchase: {med.lastDate}</p>
                            </div>
                            <span className="badge badge-emerald">{med.qty} Units bought</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                {/* Dues Payment History */}
                <div className="history-card glass-panel">
                  <div className="history-header">
                    <History size={16} className="text-rose" />
                    <h3>Dues Payment History</h3>
                  </div>
                  <div className="history-body">
                    {!activePatient.duesHistory || activePatient.duesHistory.length === 0 ? (
                      <div className="empty-history">No dues payments recorded.</div>
                    ) : (
                      <div className="history-list scrollable-history">
                        {activePatient.duesHistory.map((due: any, i: number) => (
                          <div key={i} className="history-item">
                            <div className="item-left">
                              <h4 style={{ color: 'var(--accent-emerald)' }}>₹{due.amount.toFixed(2)} Paid</h4>
                              <p className="item-date">{due.date}</p>
                            </div>
                            <div className="item-right text-right">
                              <span className="badge badge-indigo">{due.method === 'Cash' ? '💵 Cash' : '📱 UPI'}</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="no-patient-selected glass-panel">
              <UserPlus size={40} className="text-muted" />
              <h3>No Patient Selected</h3>
              <p>Select a patient from the registry list on the left to see profile statistics, historical records, and invoice lists.</p>
            </div>
          )}
        </div>
      </div>

      {/* Register Patient Modal */}
      <Modal 
        isOpen={showAddModal} 
        onClose={() => setShowAddModal(false)}
        title="Register New Patient"
      >
        <form onSubmit={handleRegisterPatient} className="patient-form">
          <div className="form-group">
            <label className="input-label">Patient Full Name</label>
            <input 
              type="text" 
              className="input-field" 
              required
              placeholder="e.g. Rahul Gupta"
              value={name}
              onChange={(e) => setName(e.target.value)}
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
                value={age}
                onChange={(e) => setAge(parseInt(e.target.value) || 0)}
              />
            </div>
            <div className="form-group">
              <label className="input-label">Gender</label>
              <select 
                className="input-field"
                value={gender}
                onChange={(e) => setGender(e.target.value as any)}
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
                placeholder="10 digit number"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
              />
            </div>
            <div className="form-group">
              <label className="input-label">Blood Group</label>
              <input 
                type="text" 
                className="input-field" 
                placeholder="e.g. O+, AB-"
                value={bloodGroup}
                onChange={(e) => setBloodGroup(e.target.value)}
              />
            </div>
          </div>

          <div className="form-group">
            <label className="input-label">Residential Address</label>
            <input 
              type="text" 
              className="input-field" 
              placeholder="e.g. Lane 3, Sector 5, Dwarka"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
            />
          </div>

          <div className="form-group">
            <label className="input-label">Initial Outstanding Balance / Dues (₹)</label>
            <input 
              type="number" 
              className="input-field" 
              min="0"
              value={balance}
              onChange={(e) => setBalance(parseFloat(e.target.value) || 0)}
            />
          </div>

          <button type="submit" className="btn btn-primary" style={{ width: '100%', marginTop: '10px' }}>
            Register Patient Profile
          </button>
        </form>
      </Modal>

      {/* Pay Dues Modal */}
      <Modal 
        isOpen={showDuesModal} 
        onClose={() => setShowDuesModal(false)}
        title="Process Outstanding Dues"
      >
        {activePatient && (
          <form onSubmit={handlePayDues} className="patient-form">
            <div className="due-summary-alert">
              <p>Total Outstanding Balance: <strong>₹{activePatient.outstandingBalance.toFixed(2)}</strong></p>
            </div>
            
            <div className="form-group">
              <label className="input-label">Amount Paying (₹)</label>
              <input 
                type="number" 
                className="input-field" 
                min="0.01" 
                max={activePatient.outstandingBalance}
                step="0.01"
                required
                value={paymentAmount}
                onChange={(e) => setPaymentAmount(parseFloat(e.target.value) || 0)}
              />
            </div>

            <div className="form-group" style={{ marginBottom: '15px' }}>
              <label className="input-label">Payment Method</label>
              <div style={{ display: 'flex', gap: '10px' }}>
                <button
                  type="button"
                  className={`btn ${paymentMethod === 'Cash' ? 'btn-primary' : 'btn-secondary'}`}
                  style={{ flex: 1, padding: '8px', fontSize: '12px' }}
                  onClick={() => setPaymentMethod('Cash')}
                >
                  💵 Cash
                </button>
                <button
                  type="button"
                  className={`btn ${paymentMethod === 'UPI' ? 'btn-emerald' : 'btn-secondary'}`}
                  style={{ flex: 1, padding: '8px', fontSize: '12px' }}
                  onClick={() => setPaymentMethod('UPI')}
                >
                  📱 UPI
                </button>
              </div>
            </div>

            <button type="submit" className="btn btn-primary" style={{ width: '100%', marginTop: '10px' }}>
              Confirm Payment Received
            </button>
          </form>
        )}
      </Modal>

      {/* Printable Dues Receipt Modal */}
      <Modal
        isOpen={!!duesReceipt}
        onClose={() => setDuesReceipt(null)}
        title="Dues Payment Receipt"
      >
        {duesReceipt && (
          <div className="receipt-container">
            <div className="receipt-success-banner" style={{ background: 'rgba(16, 185, 129, 0.05)', border: '1px solid rgba(16, 185, 129, 0.2)', padding: '12px', borderRadius: '4px', textAlign: 'center', marginBottom: '15px' }}>
              <h3 style={{ margin: '0 0 4px 0', fontSize: '15px' }}>Receipt: Due Amount Paid</h3>
              <p style={{ margin: 0, fontSize: '12px', color: 'var(--text-secondary)' }}>
                Status: {duesReceipt.remaining === 0 ? 'No Dues / Fully Paid' : 'Partial Payment Completed'}
              </p>
            </div>

            <div className="receipt-print-area" id="dues-print-area" style={{ padding: '16px', background: 'rgba(255,255,255,0.01)', border: '1px solid var(--border-color)', borderRadius: '6px' }}>
              <div style={{ textAlign: 'center', marginBottom: '15px' }}>
                <h2 style={{ fontSize: '18px', margin: '0 0 4px 0' }}>{settings.pharmacyName}</h2>
                {settings.pharmacyAddress && <p style={{ fontSize: '11px', color: 'var(--text-secondary)', margin: 0 }}>{settings.pharmacyAddress}</p>}
                <p style={{ fontSize: '10px', color: 'var(--text-muted)', margin: '4px 0 0 0' }}>GSTIN: {settings.gstin} | DL No: {settings.dlNo}</p>
              </div>
              
              <hr style={{ border: 'none', borderTop: '1px dashed var(--border-color)', margin: '12px 0' }} />
              
              <div style={{ fontSize: '12px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: 'var(--text-secondary)' }}>Patient Name:</span>
                  <strong>{duesReceipt.patientName}</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: 'var(--text-secondary)' }}>Payment Date:</span>
                  <strong>{duesReceipt.date}</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: 'var(--text-secondary)' }}>Payment Method:</span>
                  <strong>{duesReceipt.method === 'Cash' ? '💵 Cash' : '📱 UPI'}</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: 'var(--text-secondary)' }}>Amount Paid:</span>
                  <strong style={{ color: 'var(--accent-emerald)', fontSize: '13px' }}>₹{duesReceipt.amount.toFixed(2)}</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: 'var(--text-secondary)' }}>Remaining Dues:</span>
                  <strong style={{ color: duesReceipt.remaining > 0 ? 'var(--accent-rose)' : 'var(--accent-emerald)' }}>
                    ₹{duesReceipt.remaining.toFixed(2)}
                  </strong>
                </div>
              </div>

              <hr style={{ border: 'none', borderTop: '1px dashed var(--border-color)', margin: '12px 0' }} />
              <div style={{ textAlign: 'center', fontSize: '10px', color: 'var(--text-muted)' }}>
                Thank you! Keep this receipt for your records.
              </div>
            </div>

            <div className="receipt-actions" style={{ marginTop: '16px', display: 'flex', gap: '10px' }}>
              <button 
                className="btn btn-secondary" 
                onClick={() => {
                  const printContents = document.getElementById('dues-print-area')?.innerHTML;
                  const originalContents = document.body.innerHTML;
                  if (printContents) {
                    document.body.innerHTML = printContents;
                    window.print();
                    document.body.innerHTML = originalContents;
                    window.location.reload();
                  }
                }}
                style={{ flex: 1 }}
              >
                Print Receipt
              </button>
              <button className="btn btn-primary" onClick={() => setDuesReceipt(null)} style={{ flex: 1 }}>
                Done
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};
