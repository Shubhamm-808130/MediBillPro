import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { LineChart, BarChart } from '../components/AnalyticsCharts';
import { 
  TrendingUp, 
  AlertTriangle, 
  CalendarClock, 
  Users, 
  Plus, 
  PackageCheck, 
  ArrowRight
} from 'lucide-react';
import './Dashboard.css';

interface DashboardProps {
  onNavigate: (tab: string, invoiceId?: string) => void;
}

export const Dashboard: React.FC<DashboardProps> = ({ onNavigate }) => {
  const { inventory, invoices, patients, settings } = useApp();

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

  const [currentTime, setCurrentTime] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const formatClock = (d: Date) => {
    const dateStr = d.toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
    const timeStr = d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true });
    return `${dateStr} - ${timeStr}`;
  };

  // 1. Calculations for stats
  const today = new Date().toISOString().split('T')[0];
  const todayInvoices = invoices.filter(inv => inv.date.startsWith(today));
  const todaySales = todayInvoices.reduce((sum, inv) => sum + inv.total, 0);

  const lowStockItems = inventory.filter(item => item.quantity <= item.threshold);

  // Check batches expiring within 60 days
  const soonDate = new Date();
  soonDate.setDate(soonDate.getDate() + 60);
  const expiringSoonBatches = inventory.flatMap(item => 
    item.batches
      .filter(batch => {
        const exp = new Date(batch.expiryDate);
        return exp <= soonDate && batch.quantity > 0;
      })
      .map(batch => ({
        ...batch,
        itemName: item.name,
        location: item.location
      }))
  );

  // 2. Chart data preparations
  // Line chart: last 7 days sales
  const salesHistory = Array.from({ length: 7 }).map((_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (6 - i));
    const dateStr = d.toISOString().split('T')[0];
    const dayName = d.toLocaleDateString('en-US', { weekday: 'short' });
    const daySales = invoices
      .filter(inv => inv.date.startsWith(dateStr))
      .reduce((sum, inv) => sum + inv.total, 0);

    return { label: dayName, value: daySales };
  });

  // Bar chart: items count per category
  const categoryCounts: { [key: string]: number } = {};
  inventory.forEach(item => {
    categoryCounts[item.category] = (categoryCounts[item.category] || 0) + 1;
  });
  const categoryChartData = Object.entries(categoryCounts).map(([label, value]) => ({
    label,
    value
  }));

  const exportShortageBook = () => {
    let csvContent = "data:text/csv;charset=utf-8,";
    csvContent += "Item Name,Category,Current Quantity,Reorder Threshold,Location\n";
    lowStockItems.forEach(item => {
      csvContent += `"${item.name}",${item.category},${item.quantity},${item.threshold},"${item.location}"\n`;
    });
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `shortage_book_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };



  return (
    <div className="dashboard-container animate-fade-in">
      <div className="dashboard-header">
        <div>
          <h1>Welcome to {settings.pharmacyName}</h1>
          <p className="subtitle">
            {settings.pharmacyAddress ? `${settings.pharmacyAddress} | ` : ''}Pharmacy inventory, medical billing, and analytics overview
          </p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div className="header-date">
            <CalendarClock size={16} />
            <span>{formatClock(currentTime)}</span>
          </div>
        </div>
      </div>

      {/* Stats Cards Grid */}
      <div className="stats-grid">
        <div className="stat-card glass-panel" onClick={() => onNavigate('reports')}>
          <div className="stat-icon-wrapper pulse-blue">
            <TrendingUp size={22} className="text-indigo" />
          </div>
          <div className="stat-details">
            <span className="stat-label">Today's Sales</span>
            <h3 className="stat-val">₹{todaySales.toFixed(2)}</h3>
            <span className="stat-sub">{todayInvoices.length} invoices generated today</span>
          </div>
        </div>

        <div className="stat-card glass-panel" onClick={() => onNavigate('stock', 'Low')}>
          <div className={`stat-icon-wrapper ${lowStockItems.length > 0 ? 'pulse-red' : ''}`}>
            <AlertTriangle size={22} className={lowStockItems.length > 0 ? 'text-rose' : 'text-muted'} />
          </div>
          <div className="stat-details">
            <span className="stat-label">Low Stock Alerts</span>
            <h3 className="stat-val">{lowStockItems.length}</h3>
            <span className="stat-sub">Items below critical threshold</span>
          </div>
        </div>

        <div className="stat-card glass-panel" onClick={() => onNavigate('stock', 'Expiring')}>
          <div className={`stat-icon-wrapper ${expiringSoonBatches.length > 0 ? 'pulse-amber' : ''}`}>
            <PackageCheck size={22} className={expiringSoonBatches.length > 0 ? 'text-amber' : 'text-muted'} />
          </div>
          <div className="stat-details">
            <span className="stat-label">Expiring Batches</span>
            <h3 className="stat-val">{expiringSoonBatches.length}</h3>
            <span className="stat-sub">Expiring within 60 days</span>
          </div>
        </div>

        <div className="stat-card glass-panel" onClick={() => onNavigate('patients')}>
          <div className="stat-icon-wrapper">
            <Users size={22} className="text-teal" />
          </div>
          <div className="stat-details">
            <span className="stat-label">Total Patients</span>
            <h3 className="stat-val">{patients.length}</h3>
            <span className="stat-sub">Registered in the pharmacy</span>
          </div>
        </div>
      </div>

      {/* Analytics Charts Row */}
      <div className="charts-row">
        <div className="chart-panel glass-panel">
          <div className="panel-header">
            <h3>Sales Performance (Last 7 Days)</h3>
          </div>
          <div className="panel-body">
            <LineChart data={salesHistory} height={200} />
          </div>
        </div>

        <div className="chart-panel glass-panel">
          <div className="panel-header">
            <h3>Inventory by Category</h3>
          </div>
          <div className="panel-body">
            <BarChart data={categoryChartData} height={200} barColor="#0ea5e9" />
          </div>
        </div>
      </div>

      {/* Split Lists & Info Area */}
      <div className="dashboard-content-split">
        {/* Alerts & Critical lists */}
        <div className="dashboard-list-card glass-panel">
          <div className="panel-header header-between">
            <h3>Critical Stock & Expiry Alerts</h3>
            {lowStockItems.length > 0 && (
              <button 
                className="btn btn-secondary btn-icon-only flex-gap" 
                onClick={exportShortageBook}
                style={{ fontSize: '11px', padding: '4px 8px' }}
              >
                Export Shortages (CSV)
              </button>
            )}
          </div>
          <div className="panel-body flex-column">
            {lowStockItems.length === 0 && expiringSoonBatches.length === 0 ? (
              <div className="empty-alert-state">
                <span className="badge badge-emerald">✓ All Clear</span>
                <p>No critical stock or near-expiry warnings currently.</p>
              </div>
            ) : (
              <div className="alerts-list">
                {/* Low Stock Item rows */}
                {lowStockItems.map(item => (
                  <div key={item.id} className="alert-list-item alert-border-rose">
                    <div className="alert-item-info">
                      <h4>{item.name}</h4>
                      <p>Category: {item.category} | Location: {item.location}</p>
                    </div>
                    <div className="alert-item-badge">
                      <span className="badge badge-rose">{item.quantity} units left</span>
                    </div>
                  </div>
                ))}

                {/* Expiring batch rows */}
                {expiringSoonBatches.map(batch => (
                  <div key={batch.id} className="alert-list-item alert-border-amber">
                    <div className="alert-item-info">
                      <h4>{batch.itemName} <span className="batch-lbl">Batch: {batch.batchNo}</span></h4>
                      <p>Expires on: {formatExpiryDate(batch.expiryDate)} | Location: {batch.location}</p>
                    </div>
                    <div className="alert-item-badge">
                      <span className="badge badge-amber">{batch.quantity} units expiring</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Recent Invoices & Quick Actions */}
        <div className="dashboard-list-card glass-panel">
          <div className="panel-header header-between">
            <h3>Recent Invoices</h3>
            <button className="btn btn-secondary btn-icon-only" onClick={() => onNavigate('billing')}>
              <Plus size={16} /> New Bill
            </button>
          </div>
          <div className="panel-body">
            {invoices.length === 0 ? (
              <div className="empty-alert-state">
                <p>No invoices created yet.</p>
              </div>
            ) : (
              <div className="recent-bills-list">
                {invoices.slice(0, 5).map(inv => (
                  <div key={inv.id} className="recent-bill-item">
                    <div className="bill-item-details">
                      <span className="bill-no">{inv.invoiceNo}</span>
                      <h4>{inv.patientName}</h4>
                      <p>{inv.date} | Payment: {inv.paymentMode}</p>
                    </div>
                    <div className="bill-item-amount">
                      <h4>₹{inv.total.toFixed(2)}</h4>
                      <button className="view-bill-btn" onClick={() => onNavigate('billing', inv.id)}>
                        View <ArrowRight size={12} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
