import React from 'react';
import { 
  Keyboard, 
  Receipt, 
  Package, 
  Users, 
  Database, 
  Calendar,
  AlertCircle,
  ShieldCheck
} from 'lucide-react';
import './Guidelines.css';

export const Guidelines: React.FC = () => {
  return (
    <div className="guidelines-view animate-fade-in">
      <div className="view-title-bar">
        <h1>MediBill User Documentation Guide</h1>
        <p className="subtitle">Learn how to operate the billing console, manage stock, extract backups, and utilize shortcuts</p>
      </div>

      <div className="guidelines-grid">
        {/* Keyboard Shortcuts Card */}
        <div className="guide-card glass-panel highlight-purple">
          <div className="guide-header">
            <Keyboard className="text-indigo" size={20} />
            <h3>Keyboard Billing Shortcuts</h3>
          </div>
          <div className="guide-body">
            <p className="guide-desc">Operate the entire Billing Counter without touching your mouse for maximum billing speed:</p>
            <ul className="shortcuts-list">
              <li><kbd>F2</kbd> <span>Focus and open the Patient Search / Registration box</span></li>
              <li><kbd>F6</kbd> <span>Focus and open the Medicine / Item Search box</span></li>
              <li><kbd>Enter</kbd> <span>Add the selected medicine quantity to the billing cart</span></li>
              <li><kbd>End</kbd> <span>Instantly process the checkout and open the receipt</span></li>
              <li><kbd>Esc</kbd> <span>Close active pop-up modals and dropdown menus</span></li>
            </ul>
          </div>
        </div>

        {/* Billing Guide Card */}
        <div className="guide-card glass-panel highlight-purple">
          <div className="guide-header">
            <Receipt className="text-emerald" size={20} />
            <h3>Step-by-Step Billing Desk Guide</h3>
          </div>
          <div className="guide-body">
            <ol className="guide-steps">
              <li>Press <kbd>F2</kbd> and search for a patient. If the patient is new, click <strong>"Register New"</strong>, enter their name, phone, age, gender, blood group, and address, then click Save.</li>
              <li>Type the doctor's name who prescribed the drugs (defaults to "Self / OTC").</li>
              <li>Press <kbd>F6</kbd> and type the medicine name. Select it from the list.</li>
              <li>Choose the appropriate active batch. <em>(Note: Expired batches are blocked automatically for patient safety)</em>.</li>
              <li>Enter the quantity, press <kbd>Enter</kbd>, choose the payment mode (Cash/UPI), and press <kbd>End</kbd> to complete.</li>
            </ol>
          </div>
        </div>

        {/* Stock & Batch Safety Card */}
        <div className="guide-card glass-panel highlight-purple">
          <div className="guide-header">
            <Package className="text-amber" size={20} />
            <h3>Stock & Batch Safety Controls</h3>
          </div>
          <div className="guide-body">
            <p className="guide-desc">MediBill features automated stock depletion and batch expiry warning levels:</p>
            <div className="status-indicator-box">
              <div className="status-row"><span className="badge badge-rose">❌ BLOCKED</span> <span>Items expiring today or already expired cannot be sold.</span></div>
              <div className="status-row"><span className="badge badge-amber">⚠️ WARNING</span> <span>Items expiring within 10 days show warning alerts next to batch options.</span></div>
              <div className="status-row"><span className="badge badge-indigo">ℹ️ LOW STOCK</span> <span>Items dropping below their threshold appear in the Shortage Book.</span></div>
            </div>
            <p style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '8px' }}>
              💡 Use the **"Shortage Book Export"** button on the Dashboard to download stock purchase requirements.
            </p>
          </div>
        </div>

        {/* Daily Activity Calendar Card */}
        <div className="guide-card glass-panel highlight-purple">
          <div className="guide-header">
            <Calendar className="text-rose" size={20} />
            <h3>Daily Activity Calendar Audit</h3>
          </div>
          <div className="guide-body">
            <p className="guide-desc">Audit any specific date's transactions and updates:</p>
            <ul className="guide-list">
              <li>Navigate to the <strong>Reports & Profit</strong> page.</li>
              <li>Click the <strong>📅 Select Date</strong> button at the top of the reports tab.</li>
              <li>Choose a date from the calendar. The entire page (Revenue, COGS, Profit, Top Selling drugs, and Invoices) will filter to show stats for that day only.</li>
              <li>Click the **🆕 New Patients** badge to view names and details of patients who registered on that specific day.</li>
            </ul>
          </div>
        </div>

        {/* Backup & Recovery Card */}
        <div className="guide-card glass-panel highlight-purple">
          <div className="guide-header">
            <Database className="text-teal" size={20} />
            <h3>Database Backup & Portability</h3>
          </div>
          <div className="guide-body">
            <p className="guide-desc">MediBill provides two secure backup methods on the Dashboard:</p>
            <ul className="guide-list">
              <li><strong>Complete Backup:</strong> Downloads the entire `.sqlite` file containing all settings, inventory records, patients database, and full transaction history.</li>
              <li><strong>Date-Range Backup:</strong> Generates a partial `.sqlite` database containing settings, stock, and patients, but limits transaction invoices strictly to the selected dates.</li>
            </ul>
            <div className="alert-note-panel flex-gap" style={{ marginTop: '10px' }}>
              <AlertCircle size={14} className="text-amber" />
              <span>To restore data on a crashed computer, copy your backup file to the <code>server/</code> folder and rename it to <code>database.sqlite</code>.</span>
            </div>
          </div>
        </div>

        {/* Patient Registry Card */}
        <div className="guide-card glass-panel highlight-purple">
          <div className="guide-header">
            <Users className="text-sky" size={20} />
            <h3>Patient registry & outstanding dues</h3>
          </div>
          <div className="guide-body">
            <p className="guide-desc">Maintain billing logs, balances, and contact details of customers:</p>
            <ul className="guide-list">
              <li><strong>Outstanding Balances:</strong> When checking out, dues are recorded if configured. Click <strong>"Pay Dues"</strong> inside the patient profile to process partial or full due payments.</li>
              <li><strong>Demographics & Addresses:</strong> Patient addresses are now collected during registration. Perfect for home deliveries or locating patients.</li>
              <li><strong>Medication History:</strong> Review what medicines a patient bought previously and when their last purchase date was to suggest refills.</li>
            </ul>
          </div>
        </div>

        {/* Onboarding & Password Recovery Card */}
        <div className="guide-card glass-panel highlight-purple">
          <div className="guide-header">
            <ShieldCheck className="text-purple" size={20} />
            <h3>Account Setup & Password Recovery</h3>
          </div>
          <div className="guide-body">
            <p className="guide-desc">Secure and recover your pharmacy management console credentials fully offline:</p>
            <ul className="guide-list">
              <li><strong>First-Time Setup:</strong> On the very first run, set your pharmacy name, address, tax details, pharmacist name, admin credentials, and a recovery security question.</li>
              <li><strong>Offline Password Reset:</strong> Forgot your password? Click <strong>"Forgot Password?"</strong> on the login screen, enter your username, answer the security question correctly, and set a new password.</li>
              <li><strong>Change Security Settings:</strong> Open <strong>Store Settings</strong> on the Dashboard. Under <em>"Security Recovery Password"</em>, you can update your question/answer and click the eye icon to show/hide the answer.</li>
            </ul>
          </div>
        </div>

      </div>
    </div>
  );
};
