import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import type { InventoryItem, Batch } from '../context/AppContext';
import { Modal } from '../components/Modal';
import { 
  Plus, 
  Search, 
  Trash2,
  Layers,
  Coins
} from 'lucide-react';
import './Stock.css';

interface StockProps {
  initialFilter?: 'All' | 'Low' | 'Expiring';
  onClearFilter?: () => void;
}

export const Stock: React.FC<StockProps> = ({ initialFilter = 'All', onClearFilter }) => {
  const { inventory, addInventoryItem, updateInventoryItem, deleteInventoryItem } = useApp();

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

  // Search & Filter state
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [stockFilter, setStockFilter] = useState<'All' | 'Low' | 'Expiring'>(initialFilter);

  useEffect(() => {
    setStockFilter(initialFilter);
  }, [initialFilter]);

  const handleFilterChange = (filter: 'All' | 'Low' | 'Expiring') => {
    setStockFilter(filter);
    if (onClearFilter) {
      onClearFilter();
    }
  };

  // Modals state
  const [showItemModal, setShowItemModal] = useState(false);
  const [showBatchModal, setShowBatchModal] = useState(false);
  const [selectedItem, setSelectedItem] = useState<InventoryItem | null>(null);

  // New Item Form state (Multi-row support)
  interface ItemFormRow {
    name: string;
    genericName: string;
    category: string;
    price: number;
    purchasePrice: number;
    threshold: number;
    location: string;
    hsnCode: string;
    batchNo: string;
    batchExpiry: string;
    batchQty: number;
  }

  const [formItems, setFormItems] = useState<ItemFormRow[]>([
    {
      name: '',
      genericName: '',
      category: 'Analgesics',
      price: 0,
      purchasePrice: 0,
      threshold: 10,
      location: '',
      hsnCode: '300490',
      batchNo: '',
      batchExpiry: '',
      batchQty: 0
    }
  ]);

  const handleAddRow = () => {
    setFormItems([
      ...formItems,
      {
        name: '',
        genericName: '',
        category: 'Analgesics',
        price: 0,
        purchasePrice: 0,
        threshold: 10,
        location: '',
        hsnCode: '300490',
        batchNo: '',
        batchExpiry: '',
        batchQty: 0
      }
    ]);
  };

  const handleRemoveRow = (index: number) => {
    if (formItems.length === 1) return;
    setFormItems(formItems.filter((_, i) => i !== index));
  };

  const handleUpdateRow = (index: number, field: keyof ItemFormRow, value: any) => {
    setFormItems(
      formItems.map((item, i) => (i === index ? { ...item, [field]: value } : item))
    );
  };

  // CSV Bulk Upload & Download handlers
  const handleDownloadTemplate = () => {
    const csvContent = "data:text/csv;charset=utf-8," 
      + "Name,Generic Name,Category,Retail Price,Purchase Price,Alert Limit,Location,HSN Code,Batch No,Expiry Date (YYYY-MM-DD),Batch Quantity\n"
      + "Paracetamol 650mg,Acetaminophen,Analgesics,15,8,10,Rack A-3,300490,B1209,2027-05-15,100\n"
      + "Amoxicillin 500mg,Amoxicillin Trihydrate,Antibiotics,45,28,15,Rack B-1,300410,B5541,2026-11-20,50\n";
      
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", "medibill_stock_template.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleImportCSV = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (event) => {
      const text = event.target?.result as string;
      if (!text) return;

      const lines = text.split('\n');
      let importCount = 0;

      for (let i = 1; i < lines.length; i++) {
        const line = lines[i].trim();
        if (!line) continue;

        const parts = line.split(/,(?=(?:(?:[^"]*"){2})*[^"]*$)/).map(p => p.replace(/^"|"$/g, '').trim());
        
        if (parts.length < 8) continue;

        const [
          name,
          genericName,
          category,
          price,
          purchasePrice,
          threshold,
          location,
          hsnCode,
          batchNo,
          batchExpiry,
          batchQty
        ] = parts;

        if (!name || !location) continue;

        const initialBatches: Batch[] = [];
        if (batchNo && batchExpiry && parseInt(batchQty) > 0) {
          initialBatches.push({
            id: `b-${Date.now()}-${i}-${Math.random()}`,
            batchNo,
            expiryDate: batchExpiry,
            quantity: parseInt(batchQty) || 0
          });
        }

        await addInventoryItem({
          name,
          genericName: genericName || '',
          category: category || 'Analgesics',
          price: parseFloat(price) || 0,
          purchasePrice: parseFloat(purchasePrice) || 0,
          threshold: parseInt(threshold) || 10,
          location,
          hsnCode: hsnCode || '300490',
          batches: initialBatches
        });
        
        importCount++;
      }

      alert(`Successfully imported ${importCount} medicines into inventory!`);
      e.target.value = '';
    };
    reader.readAsText(file);
  };

  // Add Batch Form state (Separate Modal)
  const [addBatchNo, setAddBatchNo] = useState('');
  const [addBatchExpiry, setAddBatchExpiry] = useState('');
  const [addBatchQty, setAddBatchQty] = useState<number>(100);

  // Categories list
  const categories = ['All', ...Array.from(new Set(inventory.map(item => item.category)))];

  // Helper date threshold for near-expiry (60 days)
  const soonDate = new Date();
  soonDate.setDate(soonDate.getDate() + 60);

  // Filters logic
  const filteredInventory = inventory.filter(item => {
    // Search filter
    const matchesSearch = 
      item.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
      item.genericName.toLowerCase().includes(searchTerm.toLowerCase());

    // Category filter
    const matchesCategory = selectedCategory === 'All' || item.category === selectedCategory;

    // Stock alert filter
    let matchesAlert = true;
    if (stockFilter === 'Low') {
      matchesAlert = item.quantity <= item.threshold;
    } else if (stockFilter === 'Expiring') {
      matchesAlert = item.batches.some(b => {
        const exp = new Date(b.expiryDate);
        return exp <= soonDate && b.quantity > 0;
      });
    }

    return matchesSearch && matchesCategory && matchesAlert;
  });

  // Pagination State
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 15;

  // Reset page when filters change
  React.useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, selectedCategory, stockFilter]);

  const totalPages = Math.ceil(filteredInventory.length / itemsPerPage);
  const paginatedInventory = filteredInventory.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  // Action: Create New Medicine (Multi-row support)
  const handleCreateItem = async (e: React.FormEvent) => {
    e.preventDefault();

    const invalidItem = formItems.find(item => !item.name || !item.location);
    if (invalidItem) {
      alert("Please fill in the Name and Location fields for all rows.");
      return;
    }

    for (let i = 0; i < formItems.length; i++) {
      const item = formItems[i];
      const initialBatches: Batch[] = [];
      if (item.batchNo && item.batchExpiry && item.batchQty > 0) {
        initialBatches.push({
          id: `b-${Date.now()}-${i}-${Math.random()}`,
          batchNo: item.batchNo,
          expiryDate: item.batchExpiry,
          quantity: item.batchQty
        });
      }

      await addInventoryItem({
        name: item.name,
        genericName: item.genericName,
        category: item.category,
        price: Number(item.price),
        purchasePrice: Number(item.purchasePrice),
        threshold: Number(item.threshold),
        location: item.location,
        hsnCode: item.hsnCode || '300490',
        batches: initialBatches
      });
    }

    setShowItemModal(false);
  };

  // Action: Add Batch to Existing Medicine
  const handleAddBatch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedItem || !addBatchNo || !addBatchExpiry) return;

    const newBatch: Batch = {
      id: `b-${Date.now()}`,
      batchNo: addBatchNo,
      expiryDate: addBatchExpiry,
      quantity: Number(addBatchQty)
    };

    const updatedBatches = [...selectedItem.batches, newBatch];
    await updateInventoryItem(selectedItem.id, { batches: updatedBatches });

    // Update selectedItem state so modal updates list immediately
    setSelectedItem(prev => {
      if (!prev) return null;
      return {
        ...prev,
        batches: updatedBatches,
        quantity: updatedBatches.reduce((sum, b) => sum + b.quantity, 0)
      };
    });

    // Reset sub-form inputs only
    setAddBatchNo('');
    setAddBatchExpiry('');
    setAddBatchQty(100);
  };

  const handleDeleteBatch = async (batchId: string) => {
    if (!selectedItem) return;
    
    if (window.confirm('Are you sure you want to delete this batch from inventory?')) {
      const updatedBatches = selectedItem.batches.filter(b => b.id !== batchId);
      await updateInventoryItem(selectedItem.id, { batches: updatedBatches });
      
      // Update selectedItem state so modal updates list immediately
      setSelectedItem(prev => {
        if (!prev) return null;
        return {
          ...prev,
          batches: updatedBatches,
          quantity: updatedBatches.reduce((sum, b) => sum + b.quantity, 0)
        };
      });
    }
  };

  // Action: Delete Medicine
  const handleDeleteItem = (id: string) => {
    if (window.confirm('Are you sure you want to delete this medicine from inventory?')) {
      deleteInventoryItem(id);
    }
  };

  // Status calculation helpers
  const getItemStatus = (item: InventoryItem) => {
    const isOutOfStock = item.quantity === 0;
    const isLowStock = item.quantity <= item.threshold;
    const isExpiringSoon = item.batches.some(b => {
      const exp = new Date(b.expiryDate);
      return exp <= soonDate && b.quantity > 0;
    });

    if (isOutOfStock) return <span className="badge badge-rose">Stock Out</span>;
    if (isLowStock && isExpiringSoon) return <span className="badge badge-rose">Critical</span>;
    if (isLowStock) return <span className="badge badge-amber">Low Stock</span>;
    if (isExpiringSoon) return <span className="badge badge-amber">Expiring</span>;
    return <span className="badge badge-emerald">Active</span>;
  };

  return (
    <div className="stock-view animate-fade-in">
      <div className="view-title-bar flex-between-header">
        <div>
          <h1>Inventory & Stock Manager</h1>
          <p className="subtitle">Track shelf count, batch codes, expiration dates, and adjust store catalogs</p>
        </div>
        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
          <button className="btn btn-secondary flex-gap" onClick={handleDownloadTemplate} title="Download CSV Template">
            Download CSV Template
          </button>
          <label className="btn btn-secondary flex-gap" style={{ cursor: 'pointer', margin: 0 }} title="Import CSV Stock list">
            Import CSV
            <input 
              type="file" 
              accept=".csv" 
              style={{ display: 'none' }} 
              onChange={handleImportCSV} 
            />
          </label>
          <button className="btn btn-primary flex-gap" onClick={() => {
            setFormItems([{ name: '', genericName: '', category: 'Analgesics', price: 0, purchasePrice: 0, threshold: 10, location: '', hsnCode: '300490', batchNo: '', batchExpiry: '', batchQty: 0 }]);
            setShowItemModal(true);
          }}>
            <Plus size={16} /> Add Medicine
          </button>
        </div>
      </div>

      {/* Filter Row */}
      <div className="filters-bar glass-panel">
        <div className="search-box">
          <Search size={16} className="search-icon" />
          <input 
            type="text" 
            placeholder="Search products..." 
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>

        <div className="filter-dropdowns">
          <div className="filter-group">
            <label>Category</label>
            <select 
              value={selectedCategory} 
              onChange={(e) => setSelectedCategory(e.target.value)}
            >
              {categories.map((cat, i) => (
                <option key={i} value={cat}>{cat}</option>
              ))}
            </select>
          </div>

          <div className="filter-tabs">
            <button 
              className={stockFilter === 'All' ? 'active' : ''} 
              onClick={() => handleFilterChange('All')}
            >
              All Items
            </button>
            <button 
              className={stockFilter === 'Low' ? 'active' : ''} 
              onClick={() => handleFilterChange('Low')}
            >
              Low Stock
            </button>
            <button 
              className={stockFilter === 'Expiring' ? 'active' : ''} 
              onClick={() => handleFilterChange('Expiring')}
            >
              Near Expiry
            </button>
          </div>
        </div>
      </div>

      {/* Stock Table */}
      <div className="table-wrapper glass-panel">
        <table className="custom-table">
          <thead>
            <tr>
              <th>Medicine Name</th>
              <th>Formula / Generic</th>
              <th>HSN</th>
              <th>Category</th>
              <th>Location</th>
              <th>Alert Limit</th>
              <th>Current Stock</th>
              <th>Status</th>
              <th className="text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {filteredInventory.length === 0 ? (
              <tr>
                <td colSpan={9} className="table-empty-row">
                  No medicines matching filters found.
                </td>
              </tr>
            ) : (
              paginatedInventory.map(item => (
                <tr key={item.id}>
                  <td>
                    <div className="med-name-col">
                      <strong>{item.name}</strong>
                      <span className="price-lbl">₹{item.price} (Retail) | ₹{item.purchasePrice} (Buy)</span>
                    </div>
                  </td>
                  <td>{item.genericName}</td>
                  <td><span className="hsn-code">{item.hsnCode}</span></td>
                  <td><span className="badge badge-indigo">{item.category}</span></td>
                  <td><span className="rack-location">{item.location}</span></td>
                  <td>{item.threshold} units</td>
                  <td>
                    <div className="qty-col">
                      <span className={item.quantity <= item.threshold ? 'qty-warning' : ''}>
                        {item.quantity} units
                      </span>
                      <small className="batches-count">{item.batches.length} batches</small>
                    </div>
                  </td>
                  <td>{getItemStatus(item)}</td>
                  <td className="text-right">
                    <div className="actions-cell">
                      <button 
                        className="btn-icon" 
                        onClick={() => {
                          setSelectedItem(item);
                          setShowBatchModal(true);
                        }}
                        title="Manage batches"
                      >
                        <Layers size={15} />
                      </button>
                      <button 
                        className="btn-icon text-rose" 
                        onClick={() => handleDeleteItem(item.id)}
                        title="Delete product"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {totalPages > 1 && (
        <div className="pagination-bar" style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '15px', marginTop: '20px' }}>
          <button 
            className="btn btn-secondary" 
            disabled={currentPage === 1} 
            onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
            style={{ padding: '6px 12px' }}
          >
            Previous
          </button>
          <span style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>
            Page <strong>{currentPage}</strong> of {totalPages} ({filteredInventory.length} items)
          </span>
          <button 
            className="btn btn-secondary" 
            disabled={currentPage === totalPages} 
            onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
            style={{ padding: '6px 12px' }}
          >
            Next
          </button>
        </div>
      )}

      {/* Add New Product Modal */}
      <Modal
        isOpen={showItemModal}
        onClose={() => setShowItemModal(false)}
        title="Add New Medicine Catalog"
      >
        <form onSubmit={handleCreateItem} className="stock-form" style={{ maxHeight: '70vh', overflowY: 'auto', paddingRight: '6px' }}>
          {formItems.map((item, index) => (
            <div key={index} className="multi-form-row-card" style={{ padding: '16px', background: 'var(--bg-tertiary)', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)', marginBottom: '16px', position: 'relative' }}>
              {formItems.length > 1 && (
                <button 
                  type="button" 
                  className="btn-icon text-rose" 
                  onClick={() => handleRemoveRow(index)}
                  style={{ position: 'absolute', top: '12px', right: '12px', zIndex: 10 }}
                  title="Remove this medicine"
                >
                  <Trash2 size={15} />
                </button>
              )}
              
              <h4 style={{ fontSize: '13px', fontWeight: '600', marginBottom: '12px', color: 'var(--accent-indigo)' }}>
                Medicine #{index + 1}
              </h4>

              <div className="form-group">
                <label className="input-label">Medicine Name</label>
                <input 
                  type="text" 
                  className="input-field" 
                  placeholder="e.g. Paracetamol 650mg"
                  required
                  value={item.name}
                  onChange={(e) => handleUpdateRow(index, 'name', e.target.value)}
                />
              </div>

              <div className="form-row-2">
                <div className="form-group">
                  <label className="input-label">Generic Formula Name</label>
                  <input 
                    type="text" 
                    className="input-field" 
                    placeholder="e.g. Acetaminophen"
                    value={item.genericName}
                    onChange={(e) => handleUpdateRow(index, 'genericName', e.target.value)}
                  />
                </div>
                <div className="form-group">
                  <label className="input-label">HSN Code</label>
                  <input 
                    type="text" 
                    className="input-field" 
                    placeholder="e.g. 300490"
                    required
                    value={item.hsnCode}
                    onChange={(e) => handleUpdateRow(index, 'hsnCode', e.target.value)}
                  />
                </div>
              </div>

              <div className="form-row-2">
                <div className="form-group">
                  <label className="input-label">Category</label>
                  <select 
                    className="input-field"
                    value={item.category}
                    onChange={(e) => handleUpdateRow(index, 'category', e.target.value)}
                  >
                    <option value="Analgesics">Analgesics</option>
                    <option value="Antibiotics">Antibiotics</option>
                    <option value="Antidiabetics">Antidiabetics</option>
                    <option value="Cardiovascular">Cardiovascular</option>
                    <option value="Antacids">Antacids</option>
                    <option value="Vitamins">Vitamins</option>
                  </select>
                </div>
                <div className="form-group">
                  <label className="input-label">Rack / Shelf Location</label>
                  <input 
                    type="text" 
                    className="input-field" 
                    placeholder="e.g. Rack A-3"
                    required
                    value={item.location}
                    onChange={(e) => handleUpdateRow(index, 'location', e.target.value)}
                  />
                </div>
              </div>

              <div className="form-row-3">
                <div className="form-group">
                  <label className="input-label">Purchase Price (₹)</label>
                  <input 
                    type="number" 
                    className="input-field" 
                    min="0"
                    step="0.01"
                    required
                    value={item.purchasePrice}
                    onChange={(e) => handleUpdateRow(index, 'purchasePrice', parseFloat(e.target.value) || 0)}
                  />
                </div>
                <div className="form-group">
                  <label className="input-label">Retail Selling Price (₹)</label>
                  <input 
                    type="number" 
                    className="input-field" 
                    min="0"
                    step="0.01"
                    required
                    value={item.price}
                    onChange={(e) => handleUpdateRow(index, 'price', parseFloat(e.target.value) || 0)}
                  />
                </div>
                <div className="form-group">
                  <label className="input-label">Alert Limit Qty</label>
                  <input 
                    type="number" 
                    className="input-field" 
                    min="1"
                    value={item.threshold}
                    onChange={(e) => handleUpdateRow(index, 'threshold', parseInt(e.target.value) || 1)}
                  />
                </div>
              </div>

              <div className="form-section-separator" style={{ margin: '15px 0 10px' }}>
                <span style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>Optional Initial Batch Setup</span>
              </div>

              <div className="form-row-3">
                <div className="form-group">
                  <label className="input-label">Batch No</label>
                  <input 
                    type="text" 
                    className="input-field" 
                    placeholder="e.g. B2401"
                    value={item.batchNo}
                    onChange={(e) => handleUpdateRow(index, 'batchNo', e.target.value)}
                  />
                </div>
                <div className="form-group">
                  <label className="input-label">Expiry Date</label>
                  <input 
                    type="date" 
                    className="input-field" 
                    value={item.batchExpiry}
                    onChange={(e) => handleUpdateRow(index, 'batchExpiry', e.target.value)}
                  />
                </div>
                <div className="form-group">
                  <label className="input-label">Batch Qty</label>
                  <input 
                    type="number" 
                    className="input-field" 
                    min="0"
                    value={item.batchQty}
                    onChange={(e) => handleUpdateRow(index, 'batchQty', parseInt(e.target.value) || 0)}
                  />
                </div>
              </div>
            </div>
          ))}

          <button 
            type="button" 
            className="btn btn-secondary" 
            onClick={handleAddRow}
            style={{ width: '100%', marginBottom: '16px', borderStyle: 'dashed' }}
          >
            ➕ Add Another Medicine Row
          </button>

          <button type="submit" className="btn btn-primary form-submit-btn" style={{ width: '100%' }}>
            Save & Create Product Catalog
          </button>
        </form>
      </Modal>

      {/* Batch Details Modal */}
      <Modal
        isOpen={showBatchModal}
        onClose={() => {
          setShowBatchModal(false);
          setSelectedItem(null);
        }}
        title={selectedItem ? `Manage Batches: ${selectedItem.name}` : 'Manage Batches'}
      >
        {selectedItem && (
          <div className="batch-manager-view">
            <div className="batch-details-header">
              <div className="detail-stat">
                <Layers size={16} />
                <span>Total Batches: <strong>{selectedItem.batches.length}</strong></span>
              </div>
              <div className="detail-stat">
                <Coins size={16} />
                <span>Total Stock: <strong>{selectedItem.quantity} units</strong></span>
              </div>
            </div>

            <table className="custom-table batch-list-table">
              <thead>
                <tr>
                  <th>Batch Number</th>
                  <th>Expiration Date</th>
                  <th>Quantity</th>
                  <th>Status</th>
                  <th className="text-right">Action</th>
                </tr>
              </thead>
              <tbody>
                {selectedItem.batches.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="table-empty-row">No batches exist. Click Add Batch.</td>
                  </tr>
                ) : (
                  selectedItem.batches.map(batch => {
                    const exp = new Date(batch.expiryDate);
                    const isExp = exp <= soonDate;
                    return (
                      <tr key={batch.id}>
                        <td><strong>{batch.batchNo}</strong></td>
                        <td>
                          <span className={isExp ? 'text-rose' : ''}>
                            {formatExpiryDate(batch.expiryDate)}
                          </span>
                        </td>
                        <td>{batch.quantity} units</td>
                        <td>
                          {batch.quantity === 0 ? (
                            <span className="badge badge-rose">Empty</span>
                          ) : isExp ? (
                            <span className="badge badge-amber">Expiring</span>
                          ) : (
                            <span className="badge badge-emerald">Safe</span>
                          )}
                        </td>
                        <td className="text-right">
                          <button 
                            type="button" 
                            className="btn-icon text-rose" 
                            onClick={() => handleDeleteBatch(batch.id)}
                            title="Delete batch"
                          >
                            <Trash2 size={14} />
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>

            {/* Add New Batch Form Section */}
            <form onSubmit={handleAddBatch} className="add-batch-subform">
              <h4>Add New Stock Batch</h4>
              <div className="form-row-3">
                <div className="form-group">
                  <label className="input-label">Batch Number</label>
                  <input 
                    type="text" 
                    className="input-field" 
                    placeholder="e.g. BT-992"
                    required
                    value={addBatchNo}
                    onChange={(e) => setAddBatchNo(e.target.value)}
                  />
                </div>
                <div className="form-group">
                  <label className="input-label">Expiry Date</label>
                  <input 
                    type="date" 
                    className="input-field" 
                    required
                    value={addBatchExpiry}
                    onChange={(e) => setAddBatchExpiry(e.target.value)}
                  />
                </div>
                <div className="form-group">
                  <label className="input-label">Quantity</label>
                  <input 
                    type="number" 
                    className="input-field" 
                    required
                    min="1"
                    value={addBatchQty}
                    onChange={(e) => setAddBatchQty(parseInt(e.target.value) || 0)}
                  />
                </div>
              </div>
              <button type="submit" className="btn btn-emerald batch-submit-btn">
                Add Batch Stock
              </button>
            </form>
          </div>
        )}
      </Modal>
    </div>
  );
};
