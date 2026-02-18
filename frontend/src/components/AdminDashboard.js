import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../contexts/AuthContext';
import { Users, Package, AlertTriangle, Calendar, Plus, Edit, Trash2, ChefHat } from 'lucide-react';
import { Button } from './ui/button';
import { Card } from './ui/card';
import { Input } from './ui/input';
import { useToast } from '../hooks/use-toast';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from './ui/dialog';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

export const AdminDashboard = () => {
  const { getAuthHeader } = useAuth();
  const { toast } = useToast();
  const [stats, setStats] = useState({ residents: 0, inventory_items: 0, low_stock_alerts: 0, meal_plans_today: 0 });
  const [residents, setResidents] = useState([]);
  const [inventory, setInventory] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [showResidentDialog, setShowResidentDialog] = useState(false);
  const [showInventoryDialog, setShowInventoryDialog] = useState(false);
  const [editingResident, setEditingResident] = useState(null);
  const [editingInventory, setEditingInventory] = useState(null);

  const [residentForm, setResidentForm] = useState({
    name: '', age: '', room_number: '', preferences: '', dislikes: '', allergies: '', dietary_restrictions: '', medical_conditions: ''
  });

  const [inventoryForm, setInventoryForm] = useState({
    name: '', quantity: '', unit: '', category: '', min_quantity: '', expiry_date: ''
  });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [statsRes, residentsRes, inventoryRes, alertsRes] = await Promise.all([
        axios.get(`${API}/dashboard/stats`, getAuthHeader()),
        axios.get(`${API}/residents`, getAuthHeader()),
        axios.get(`${API}/inventory`, getAuthHeader()),
        axios.get(`${API}/inventory/alerts`, getAuthHeader())
      ]);
      setStats(statsRes.data);
      setResidents(residentsRes.data);
      setInventory(inventoryRes.data);
      setAlerts(alertsRes.data.alerts);
    } catch (error) {
      console.error('Error fetching data:', error);
    }
  };

  const handleResidentSubmit = async (e) => {
    e.preventDefault();
    try {
      const data = {
        ...residentForm,
        age: parseInt(residentForm.age),
        preferences: residentForm.preferences.split(',').map(s => s.trim()).filter(Boolean),
        dislikes: residentForm.dislikes.split(',').map(s => s.trim()).filter(Boolean),
        allergies: residentForm.allergies.split(',').map(s => s.trim()).filter(Boolean),
        dietary_restrictions: residentForm.dietary_restrictions.split(',').map(s => s.trim()).filter(Boolean),
        medical_conditions: residentForm.medical_conditions.split(',').map(s => s.trim()).filter(Boolean)
      };

      if (editingResident) {
        await axios.put(`${API}/residents/${editingResident.id}`, data, getAuthHeader());
        toast({ title: 'Success', description: 'Resident updated successfully' });
      } else {
        await axios.post(`${API}/residents`, data, getAuthHeader());
        toast({ title: 'Success', description: 'Resident created successfully' });
      }
      
      setShowResidentDialog(false);
      setEditingResident(null);
      setResidentForm({ name: '', age: '', room_number: '', preferences: '', dislikes: '', allergies: '', dietary_restrictions: '', medical_conditions: '' });
      fetchData();
    } catch (error) {
      toast({ title: 'Error', description: error.response?.data?.detail || 'Failed to save resident', variant: 'destructive' });
    }
  };

  const handleInventorySubmit = async (e) => {
    e.preventDefault();
    try {
      const data = {
        ...inventoryForm,
        quantity: parseFloat(inventoryForm.quantity),
        min_quantity: parseFloat(inventoryForm.min_quantity)
      };

      if (editingInventory) {
        await axios.put(`${API}/inventory/${editingInventory.id}`, data, getAuthHeader());
        toast({ title: 'Success', description: 'Inventory updated successfully' });
      } else {
        await axios.post(`${API}/inventory`, data, getAuthHeader());
        toast({ title: 'Success', description: 'Inventory item added successfully' });
      }
      
      setShowInventoryDialog(false);
      setEditingInventory(null);
      setInventoryForm({ name: '', quantity: '', unit: '', category: '', min_quantity: '', expiry_date: '' });
      fetchData();
    } catch (error) {
      toast({ title: 'Error', description: error.response?.data?.detail || 'Failed to save inventory', variant: 'destructive' });
    }
  };

  const handleDeleteResident = async (id) => {
    if (!window.confirm('Are you sure you want to delete this resident?')) return;
    try {
      await axios.delete(`${API}/residents/${id}`, getAuthHeader());
      toast({ title: 'Success', description: 'Resident deleted successfully' });
      fetchData();
    } catch (error) {
      toast({ title: 'Error', description: 'Failed to delete resident', variant: 'destructive' });
    }
  };

  const handleDeleteInventory = async (id) => {
    if (!window.confirm('Are you sure you want to delete this item?')) return;
    try {
      await axios.delete(`${API}/inventory/${id}`, getAuthHeader());
      toast({ title: 'Success', description: 'Inventory item deleted successfully' });
      fetchData();
    } catch (error) {
      toast({ title: 'Error', description: 'Failed to delete inventory item', variant: 'destructive' });
    }
  };

  const openEditResident = (resident) => {
    setEditingResident(resident);
    setResidentForm({
      name: resident.name,
      age: resident.age.toString(),
      room_number: resident.room_number,
      preferences: resident.preferences.join(', '),
      dislikes: resident.dislikes.join(', '),
      allergies: resident.allergies.join(', '),
      dietary_restrictions: resident.dietary_restrictions.join(', '),
      medical_conditions: resident.medical_conditions.join(', ')
    });
    setShowResidentDialog(true);
  };

  const openEditInventory = (item) => {
    setEditingInventory(item);
    setInventoryForm({
      name: item.name,
      quantity: item.quantity.toString(),
      unit: item.unit,
      category: item.category,
      min_quantity: item.min_quantity.toString(),
      expiry_date: item.expiry_date || ''
    });
    setShowInventoryDialog(true);
  };

  return (
    <div className="min-h-screen bg-background p-6">
      <div className="max-w-7xl mx-auto">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-4xl font-heading font-bold text-text-primary mb-2">Admin Dashboard</h1>
            <p className="text-text-secondary">Manage residents, inventory, and system operations</p>
          </div>
          <div className="bg-primary rounded-2xl p-4 shadow-lg">
            <ChefHat className="w-8 h-8 text-white" />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <Card data-testid="stat-card-residents" className="bg-white rounded-2xl p-6 border border-[#E5E5E5] shadow-[0_8px_30px_rgba(0,0,0,0.04)]">
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center">
                <Users className="w-6 h-6 text-primary" />
              </div>
              <span className="text-3xl font-bold text-text-primary">{stats.residents}</span>
            </div>
            <h3 className="text-text-secondary font-medium">Total Residents</h3>
          </Card>

          <Card data-testid="stat-card-inventory" className="bg-white rounded-2xl p-6 border border-[#E5E5E5] shadow-[0_8px_30px_rgba(0,0,0,0.04)]">
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 rounded-xl bg-secondary/10 flex items-center justify-center">
                <Package className="w-6 h-6 text-secondary" />
              </div>
              <span className="text-3xl font-bold text-text-primary">{stats.inventory_items}</span>
            </div>
            <h3 className="text-text-secondary font-medium">Inventory Items</h3>
          </Card>

          <Card data-testid="stat-card-alerts" className="bg-white rounded-2xl p-6 border border-[#E5E5E5] shadow-[0_8px_30px_rgba(0,0,0,0.04)]">
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 rounded-xl bg-accent-red/10 flex items-center justify-center">
                <AlertTriangle className="w-6 h-6 text-accent-red" />
              </div>
              <span className="text-3xl font-bold text-text-primary">{stats.low_stock_alerts}</span>
            </div>
            <h3 className="text-text-secondary font-medium">Low Stock Alerts</h3>
          </Card>

          <Card data-testid="stat-card-meal-plans" className="bg-white rounded-2xl p-6 border border-[#E5E5E5] shadow-[0_8px_30px_rgba(0,0,0,0.04)]">
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 rounded-xl bg-accent-yellow/20 flex items-center justify-center">
                <Calendar className="w-6 h-6 text-accent-yellow" />
              </div>
              <span className="text-3xl font-bold text-text-primary">{stats.meal_plans_today}</span>
            </div>
            <h3 className="text-text-secondary font-medium">Today's Meal Plans</h3>
          </Card>
        </div>

        {alerts.length > 0 && (
          <Card data-testid="alerts-section" className="bg-accent-red/5 border border-accent-red/20 rounded-2xl p-6 mb-8">
            <div className="flex items-center gap-3 mb-4">
              <AlertTriangle className="w-6 h-6 text-accent-red" />
              <h2 className="text-xl font-heading font-bold text-text-primary">Inventory Alerts</h2>
            </div>
            <div className="space-y-3">
              {alerts.map((alert) => (
                <div key={alert.id} data-testid={`alert-item-${alert.id}`} className="bg-white rounded-xl p-4 flex items-center justify-between">
                  <div>
                    <p className="font-bold text-text-primary">{alert.name}</p>
                    <p className="text-sm text-text-secondary">
                      Current: {alert.quantity} {alert.unit} | Minimum: {alert.min_quantity} {alert.unit}
                    </p>
                  </div>
                  <span className={`px-4 py-1.5 rounded-full text-sm font-bold ${
                    alert.severity === 'critical' ? 'bg-accent-red text-white' : 'bg-accent-yellow text-text-primary'
                  }`}>
                    {alert.severity === 'critical' ? 'Out of Stock' : 'Low Stock'}
                  </span>
                </div>
              ))}
            </div>
          </Card>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <Card className="bg-white rounded-2xl p-6 border border-[#E5E5E5] shadow-[0_8px_30px_rgba(0,0,0,0.04)]">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-heading font-bold text-text-primary">Residents</h2>
              <Dialog open={showResidentDialog} onOpenChange={setShowResidentDialog}>
                <DialogTrigger asChild>
                  <Button data-testid="add-resident-button" onClick={() => { setEditingResident(null); setResidentForm({ name: '', age: '', room_number: '', preferences: '', dislikes: '', allergies: '', dietary_restrictions: '', medical_conditions: '' }); }} className="bg-primary hover:bg-primary-hover text-white rounded-full px-6 py-2 font-semibold shadow-md">
                    <Plus className="w-4 h-4 mr-2" /> Add Resident
                  </Button>
                </DialogTrigger>
                <DialogContent className="bg-white max-w-2xl max-h-[90vh] overflow-y-auto">
                  <DialogHeader>
                    <DialogTitle className="text-2xl font-heading font-bold">{editingResident ? 'Edit Resident' : 'Add New Resident'}</DialogTitle>
                  </DialogHeader>
                  <form onSubmit={handleResidentSubmit} className="space-y-4 mt-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-bold text-text-secondary mb-2">Name</label>
                        <Input data-testid="resident-form-name" value={residentForm.name} onChange={(e) => setResidentForm({ ...residentForm, name: e.target.value })} required className="rounded-xl" />
                      </div>
                      <div>
                        <label className="block text-sm font-bold text-text-secondary mb-2">Age</label>
                        <Input data-testid="resident-form-age" type="number" value={residentForm.age} onChange={(e) => setResidentForm({ ...residentForm, age: e.target.value })} required className="rounded-xl" />
                      </div>
                    </div>
                    <div>
                      <label className="block text-sm font-bold text-text-secondary mb-2">Room Number</label>
                      <Input data-testid="resident-form-room" value={residentForm.room_number} onChange={(e) => setResidentForm({ ...residentForm, room_number: e.target.value })} required className="rounded-xl" />
                    </div>
                    <div>
                      <label className="block text-sm font-bold text-text-secondary mb-2">Preferences (comma separated)</label>
                      <Input data-testid="resident-form-preferences" value={residentForm.preferences} onChange={(e) => setResidentForm({ ...residentForm, preferences: e.target.value })} placeholder="e.g., chicken, rice, vegetables" className="rounded-xl" />
                    </div>
                    <div>
                      <label className="block text-sm font-bold text-text-secondary mb-2">Dislikes (comma separated)</label>
                      <Input data-testid="resident-form-dislikes" value={residentForm.dislikes} onChange={(e) => setResidentForm({ ...residentForm, dislikes: e.target.value })} placeholder="e.g., spicy food, mushrooms" className="rounded-xl" />
                    </div>
                    <div>
                      <label className="block text-sm font-bold text-text-secondary mb-2">Allergies (comma separated)</label>
                      <Input data-testid="resident-form-allergies" value={residentForm.allergies} onChange={(e) => setResidentForm({ ...residentForm, allergies: e.target.value })} placeholder="e.g., peanuts, shellfish" className="rounded-xl" />
                    </div>
                    <div>
                      <label className="block text-sm font-bold text-text-secondary mb-2">Dietary Restrictions (comma separated)</label>
                      <Input data-testid="resident-form-dietary" value={residentForm.dietary_restrictions} onChange={(e) => setResidentForm({ ...residentForm, dietary_restrictions: e.target.value })} placeholder="e.g., vegetarian, low-sodium" className="rounded-xl" />
                    </div>
                    <div>
                      <label className="block text-sm font-bold text-text-secondary mb-2">Medical Conditions (comma separated)</label>
                      <Input data-testid="resident-form-medical" value={residentForm.medical_conditions} onChange={(e) => setResidentForm({ ...residentForm, medical_conditions: e.target.value })} placeholder="e.g., diabetes, hypertension" className="rounded-xl" />
                    </div>
                    <Button data-testid="resident-form-submit" type="submit" className="w-full bg-primary hover:bg-primary-hover text-white rounded-full py-3 font-bold">
                      {editingResident ? 'Update Resident' : 'Create Resident'}
                    </Button>
                  </form>
                </DialogContent>
              </Dialog>
            </div>
            <div className="space-y-3 max-h-[500px] overflow-y-auto">
              {residents.map((resident) => (
                <div key={resident.id} data-testid={`resident-item-${resident.id}`} className="bg-background-subtle rounded-xl p-4 hover:shadow-md border border-[#E5E5E5]">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <h3 className="font-bold text-text-primary text-lg">{resident.name}</h3>
                      <p className="text-sm text-text-secondary">Room {resident.room_number} • Age {resident.age}</p>
                      {resident.allergies.length > 0 && (
                        <p className="text-sm text-accent-red mt-1">Allergies: {resident.allergies.join(', ')}</p>
                      )}
                    </div>
                    <div className="flex gap-2">
                      <Button data-testid={`edit-resident-${resident.id}`} onClick={() => openEditResident(resident)} variant="ghost" size="sm" className="p-2 hover:bg-white rounded-lg">
                        <Edit className="w-4 h-4 text-text-secondary" />
                      </Button>
                      <Button data-testid={`delete-resident-${resident.id}`} onClick={() => handleDeleteResident(resident.id)} variant="ghost" size="sm" className="p-2 hover:bg-white rounded-lg">
                        <Trash2 className="w-4 h-4 text-accent-red" />
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </Card>

          <Card className="bg-white rounded-2xl p-6 border border-[#E5E5E5] shadow-[0_8px_30px_rgba(0,0,0,0.04)]">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-heading font-bold text-text-primary">Inventory</h2>
              <Dialog open={showInventoryDialog} onOpenChange={setShowInventoryDialog}>
                <DialogTrigger asChild>
                  <Button data-testid="add-inventory-button" onClick={() => { setEditingInventory(null); setInventoryForm({ name: '', quantity: '', unit: '', category: '', min_quantity: '', expiry_date: '' }); }} className="bg-secondary hover:bg-secondary-hover text-white rounded-full px-6 py-2 font-semibold shadow-md">
                    <Plus className="w-4 h-4 mr-2" /> Add Item
                  </Button>
                </DialogTrigger>
                <DialogContent className="bg-white max-w-lg">
                  <DialogHeader>
                    <DialogTitle className="text-2xl font-heading font-bold">{editingInventory ? 'Edit Inventory' : 'Add Inventory Item'}</DialogTitle>
                  </DialogHeader>
                  <form onSubmit={handleInventorySubmit} className="space-y-4 mt-4">
                    <div>
                      <label className="block text-sm font-bold text-text-secondary mb-2">Name</label>
                      <Input data-testid="inventory-form-name" value={inventoryForm.name} onChange={(e) => setInventoryForm({ ...inventoryForm, name: e.target.value })} required className="rounded-xl" />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-bold text-text-secondary mb-2">Quantity</label>
                        <Input data-testid="inventory-form-quantity" type="number" step="0.01" value={inventoryForm.quantity} onChange={(e) => setInventoryForm({ ...inventoryForm, quantity: e.target.value })} required className="rounded-xl" />
                      </div>
                      <div>
                        <label className="block text-sm font-bold text-text-secondary mb-2">Unit</label>
                        <Input data-testid="inventory-form-unit" value={inventoryForm.unit} onChange={(e) => setInventoryForm({ ...inventoryForm, unit: e.target.value })} required placeholder="kg, lbs, units" className="rounded-xl" />
                      </div>
                    </div>
                    <div>
                      <label className="block text-sm font-bold text-text-secondary mb-2">Category</label>
                      <Input data-testid="inventory-form-category" value={inventoryForm.category} onChange={(e) => setInventoryForm({ ...inventoryForm, category: e.target.value })} required placeholder="Vegetables, Protein, etc" className="rounded-xl" />
                    </div>
                    <div>
                      <label className="block text-sm font-bold text-text-secondary mb-2">Minimum Quantity</label>
                      <Input data-testid="inventory-form-min" type="number" step="0.01" value={inventoryForm.min_quantity} onChange={(e) => setInventoryForm({ ...inventoryForm, min_quantity: e.target.value })} required className="rounded-xl" />
                    </div>
                    <div>
                      <label className="block text-sm font-bold text-text-secondary mb-2">Expiry Date (Optional)</label>
                      <Input data-testid="inventory-form-expiry" type="date" value={inventoryForm.expiry_date} onChange={(e) => setInventoryForm({ ...inventoryForm, expiry_date: e.target.value })} className="rounded-xl" />
                    </div>
                    <Button data-testid="inventory-form-submit" type="submit" className="w-full bg-secondary hover:bg-secondary-hover text-white rounded-full py-3 font-bold">
                      {editingInventory ? 'Update Item' : 'Add Item'}
                    </Button>
                  </form>
                </DialogContent>
              </Dialog>
            </div>
            <div className="space-y-3 max-h-[500px] overflow-y-auto">
              {inventory.map((item) => (
                <div key={item.id} data-testid={`inventory-item-${item.id}`} className="bg-background-subtle rounded-xl p-4 hover:shadow-md border border-[#E5E5E5]">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <h3 className="font-bold text-text-primary">{item.name}</h3>
                      <p className="text-sm text-text-secondary">{item.category}</p>
                      <div className="flex items-center gap-4 mt-2">
                        <span className={`text-sm font-bold ${
                          item.quantity <= item.min_quantity ? 'text-accent-red' : 'text-secondary'
                        }`}>
                          {item.quantity} {item.unit}
                        </span>
                        <span className="text-xs text-text-muted">Min: {item.min_quantity}</span>
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <Button data-testid={`edit-inventory-${item.id}`} onClick={() => openEditInventory(item)} variant="ghost" size="sm" className="p-2 hover:bg-white rounded-lg">
                        <Edit className="w-4 h-4 text-text-secondary" />
                      </Button>
                      <Button data-testid={`delete-inventory-${item.id}`} onClick={() => handleDeleteInventory(item.id)} variant="ghost" size="sm" className="p-2 hover:bg-white rounded-lg">
                        <Trash2 className="w-4 h-4 text-accent-red" />
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
};