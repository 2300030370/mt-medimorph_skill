import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../contexts/AuthContext';
import { ChefHat, Calendar, Sparkles, Users, AlertCircle, Clock, Package } from 'lucide-react';
import { Button } from './ui/button';
import { Card } from './ui/card';
import { useToast } from '../hooks/use-toast';
import { format } from 'date-fns';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

export const KitchenDashboard = () => {
  const { getAuthHeader } = useAuth();
  const { toast } = useToast();
  const [residents, setResidents] = useState([]);
  const [mealPlans, setMealPlans] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [selectedDate, setSelectedDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [selectedMealType, setSelectedMealType] = useState('breakfast');
  const [selectedResidents, setSelectedResidents] = useState([]);
  const [generating, setGenerating] = useState(false);

  useEffect(() => {
    fetchData();
  }, [selectedDate]);

  const fetchData = async () => {
    try {
      const [residentsRes, mealPlansRes, alertsRes] = await Promise.all([
        axios.get(`${API}/residents`, getAuthHeader()),
        axios.get(`${API}/meal-plans?date=${selectedDate}`, getAuthHeader()),
        axios.get(`${API}/inventory/alerts`, getAuthHeader())
      ]);
      setResidents(residentsRes.data);
      setMealPlans(mealPlansRes.data);
      setAlerts(alertsRes.data.alerts);
    } catch (error) {
      console.error('Error fetching data:', error);
    }
  };

  const handleGenerateMeals = async () => {
    if (selectedResidents.length === 0) {
      toast({ title: 'Error', description: 'Please select at least one resident', variant: 'destructive' });
      return;
    }

    setGenerating(true);
    try {
      await axios.post(
        `${API}/meals/generate`,
        {
          resident_ids: selectedResidents,
          meal_type: selectedMealType,
          date: selectedDate
        },
        getAuthHeader()
      );
      toast({ title: 'Success!', description: `AI-generated meal plans created for ${selectedResidents.length} resident(s)` });
      setSelectedResidents([]);
      fetchData();
    } catch (error) {
      toast({ title: 'Error', description: error.response?.data?.detail || 'Failed to generate meals', variant: 'destructive' });
    } finally {
      setGenerating(false);
    }
  };

  const toggleResidentSelection = (residentId) => {
    setSelectedResidents(prev => 
      prev.includes(residentId) ? prev.filter(id => id !== residentId) : [...prev, residentId]
    );
  };

  const selectAllResidents = () => {
    if (selectedResidents.length === residents.length) {
      setSelectedResidents([]);
    } else {
      setSelectedResidents(residents.map(r => r.id));
    }
  };

  const todayMealPlans = mealPlans.filter(plan => plan.date === selectedDate);

  return (
    <div className="min-h-screen bg-background p-6">
      <div className="max-w-7xl mx-auto">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-4xl font-heading font-bold text-text-primary mb-2">Kitchen Dashboard</h1>
            <p className="text-text-secondary">Manage daily meal preparation and inventory</p>
          </div>
          <div className="bg-primary rounded-2xl p-4 shadow-lg">
            <ChefHat className="w-8 h-8 text-white" />
          </div>
        </div>

        {alerts.length > 0 && (
          <Card data-testid="kitchen-alerts" className="bg-accent-red/5 border border-accent-red/20 rounded-2xl p-6 mb-8">
            <div className="flex items-center gap-3 mb-4">
              <AlertCircle className="w-6 h-6 text-accent-red" />
              <h2 className="text-xl font-heading font-bold text-text-primary">Inventory Alerts</h2>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {alerts.map((alert) => (
                <div key={alert.id} data-testid={`kitchen-alert-${alert.id}`} className="bg-white rounded-xl p-4 flex items-center justify-between">
                  <div>
                    <p className="font-bold text-text-primary">{alert.name}</p>
                    <p className="text-sm text-text-secondary">{alert.quantity} {alert.unit} remaining</p>
                  </div>
                  <Package className="w-5 h-5 text-accent-red" />
                </div>
              ))}
            </div>
          </Card>
        )}

        <Card className="bg-white rounded-2xl p-8 mb-8 border border-[#E5E5E5] shadow-[0_8px_30px_rgba(0,0,0,0.04)]">
          <div className="flex items-center gap-3 mb-6">
            <Sparkles className="w-6 h-6 text-primary" />
            <h2 className="text-2xl font-heading font-bold text-text-primary">AI Meal Generator</h2>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
            <div>
              <label className="block text-sm font-bold text-text-secondary mb-2 uppercase tracking-wide">Date</label>
              <input
                data-testid="meal-date-picker"
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="w-full bg-white border-2 border-[#E5E5E5] rounded-xl px-4 py-3 text-lg focus:border-primary focus:ring-4 focus:ring-primary/10 outline-none"
              />
            </div>
            <div>
              <label className="block text-sm font-bold text-text-secondary mb-2 uppercase tracking-wide">Meal Type</label>
              <select
                data-testid="meal-type-select"
                value={selectedMealType}
                onChange={(e) => setSelectedMealType(e.target.value)}
                className="w-full bg-white border-2 border-[#E5E5E5] rounded-xl px-4 py-3 text-lg focus:border-primary focus:ring-4 focus:ring-primary/10 outline-none"
              >
                <option value="breakfast">Breakfast</option>
                <option value="lunch">Lunch</option>
                <option value="dinner">Dinner</option>
                <option value="snack">Snack</option>
              </select>
            </div>
            <div className="flex items-end">
              <Button
                data-testid="generate-meals-button"
                onClick={handleGenerateMeals}
                disabled={generating || selectedResidents.length === 0}
                className="w-full bg-primary hover:bg-primary-hover text-white rounded-full px-8 py-3 font-bold shadow-lg hover:shadow-xl transform hover:-translate-y-0.5 active:translate-y-0 disabled:opacity-50"
              >
                {generating ? (
                  <>Generating...</>
                ) : (
                  <><Sparkles className="w-5 h-5 mr-2" /> Generate Meals</>
                )}
              </Button>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-4">
              <label className="block text-sm font-bold text-text-secondary uppercase tracking-wide">Select Residents</label>
              <Button
                data-testid="select-all-residents-button"
                onClick={selectAllResidents}
                variant="ghost"
                className="text-primary font-semibold"
              >
                {selectedResidents.length === residents.length ? 'Deselect All' : 'Select All'}
              </Button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 max-h-60 overflow-y-auto">
              {residents.map((resident) => (
                <div
                  key={resident.id}
                  data-testid={`resident-selector-${resident.id}`}
                  onClick={() => toggleResidentSelection(resident.id)}
                  className={`p-4 rounded-xl border-2 cursor-pointer ${
                    selectedResidents.includes(resident.id)
                      ? 'border-primary bg-primary/5'
                      : 'border-[#E5E5E5] bg-white hover:border-primary/30'
                  }`}
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="font-bold text-text-primary">{resident.name}</p>
                      <p className="text-sm text-text-secondary">Room {resident.room_number}</p>
                    </div>
                    {selectedResidents.includes(resident.id) && (
                      <div className="w-6 h-6 rounded-full bg-primary flex items-center justify-center">
                        <span className="text-white text-sm">✓</span>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </Card>

        <Card className="bg-white rounded-2xl p-8 border border-[#E5E5E5] shadow-[0_8px_30px_rgba(0,0,0,0.04)]">
          <div className="flex items-center gap-3 mb-6">
            <Calendar className="w-6 h-6 text-primary" />
            <h2 className="text-2xl font-heading font-bold text-text-primary">Today's Meal Preparations</h2>
          </div>
          
          {todayMealPlans.length > 0 ? (
            <div className="space-y-4">
              {todayMealPlans.map((plan) => (
                <Card key={plan.id} data-testid={`meal-plan-${plan.id}`} className="bg-background-subtle rounded-2xl p-6 border border-[#E5E5E5]">
                  <div className="flex items-start justify-between mb-4">
                    <div>
                      <h3 className="text-xl font-heading font-bold text-text-primary">{plan.resident_name}</h3>
                      <p className="text-text-secondary">Room: {residents.find(r => r.id === plan.resident_id)?.room_number || 'N/A'}</p>
                    </div>
                    <Users className="w-6 h-6 text-primary" />
                  </div>
                  
                  {Object.entries(plan.meals).map(([mealType, meal]) => (
                    <div key={mealType} data-testid={`meal-detail-${mealType}`} className="mb-4 pb-4 border-b border-[#E5E5E5] last:border-0">
                      <div className="flex items-center justify-between mb-3">
                        <div>
                          <span className="text-xs font-bold text-text-secondary uppercase tracking-wide">{mealType}</span>
                          <h4 className="text-lg font-bold text-text-primary">{meal.name}</h4>
                        </div>
                        <div className="flex items-center gap-2 text-text-muted">
                          <Clock className="w-4 h-4" />
                          <span className="text-sm">{meal.preparation_time}</span>
                        </div>
                      </div>
                      
                      <div className="bg-white rounded-xl p-4">
                        <h5 className="text-sm font-bold text-text-secondary mb-2">Ingredients:</h5>
                        <ul className="grid grid-cols-2 md:grid-cols-3 gap-2">
                          {meal.ingredients.map((ingredient, i) => (
                            <li key={i} className="text-sm text-text-primary flex items-center gap-2">
                              <span className="w-1.5 h-1.5 bg-primary rounded-full"></span>
                              {ingredient}
                            </li>
                          ))}
                        </ul>
                      </div>
                      
                      {residents.find(r => r.id === plan.resident_id)?.allergies.length > 0 && (
                        <div className="mt-3 bg-accent-red/5 border border-accent-red/20 rounded-xl p-3">
                          <div className="flex items-center gap-2 text-accent-red">
                            <AlertCircle className="w-4 h-4" />
                            <span className="text-sm font-bold">Allergies: {residents.find(r => r.id === plan.resident_id)?.allergies.join(', ')}</span>
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                </Card>
              ))}
            </div>
          ) : (
            <div className="text-center py-12">
              <Calendar className="w-16 h-16 text-text-muted mx-auto mb-4" />
              <h3 className="text-xl font-bold text-text-primary mb-2">No Meal Plans for Selected Date</h3>
              <p className="text-text-secondary">Generate meal plans using the AI generator above</p>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
};