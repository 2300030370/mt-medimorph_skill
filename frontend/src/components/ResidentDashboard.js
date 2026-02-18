import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../contexts/AuthContext';
import { Calendar, Heart, AlertCircle, ChefHat, Clock } from 'lucide-react';
import { Card } from './ui/card';
import { format } from 'date-fns';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

export const ResidentDashboard = () => {
  const { user, getAuthHeader } = useAuth();
  const [resident, setResident] = useState(null);
  const [mealPlans, setMealPlans] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [residentsRes, mealPlansRes] = await Promise.all([
        axios.get(`${API}/residents`, getAuthHeader()),
        axios.get(`${API}/meal-plans`, getAuthHeader())
      ]);
      
      if (residentsRes.data.length > 0) {
        setResident(residentsRes.data[0]);
      }
      setMealPlans(mealPlansRes.data);
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <div className="min-h-screen bg-background flex items-center justify-center"><p>Loading...</p></div>;
  }

  const todayMealPlan = mealPlans.find(plan => plan.date === format(new Date(), 'yyyy-MM-dd'));

  return (
    <div className="min-h-screen bg-background p-6">
      <div className="max-w-5xl mx-auto">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-4xl font-heading font-bold text-text-primary mb-2">
              Welcome, {resident?.name || user.name}!
            </h1>
            <p className="text-text-secondary text-lg">Your personalized meal plan</p>
          </div>
          <div className="bg-primary rounded-2xl p-4 shadow-lg">
            <ChefHat className="w-8 h-8 text-white" />
          </div>
        </div>

        {resident && (
          <Card data-testid="resident-profile-card" className="bg-white rounded-2xl p-8 mb-8 border border-[#E5E5E5] shadow-[0_8px_30px_rgba(0,0,0,0.04)]">
            <h2 className="text-2xl font-heading font-bold text-text-primary mb-6 flex items-center gap-3">
              <Heart className="w-6 h-6 text-primary" />
              Your Health Profile
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <h3 className="text-sm font-bold text-text-secondary uppercase tracking-wide mb-2">Personal Info</h3>
                <p className="text-text-primary"><span className="font-semibold">Room:</span> {resident.room_number}</p>
                <p className="text-text-primary"><span className="font-semibold">Age:</span> {resident.age} years</p>
              </div>
              {resident.preferences.length > 0 && (
                <div>
                  <h3 className="text-sm font-bold text-text-secondary uppercase tracking-wide mb-2">Food Preferences</h3>
                  <div className="flex flex-wrap gap-2">
                    {resident.preferences.map((pref, i) => (
                      <span key={i} className="px-3 py-1.5 bg-secondary/10 text-secondary rounded-full text-sm font-medium">
                        {pref}
                      </span>
                    ))}
                  </div>
                </div>
              )}
              {resident.allergies.length > 0 && (
                <div>
                  <h3 className="text-sm font-bold text-text-secondary uppercase tracking-wide mb-2 flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 text-accent-red" />
                    Allergies
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {resident.allergies.map((allergy, i) => (
                      <span key={i} className="px-3 py-1.5 bg-accent-red/10 text-accent-red rounded-full text-sm font-bold">
                        {allergy}
                      </span>
                    ))}
                  </div>
                </div>
              )}
              {resident.dietary_restrictions.length > 0 && (
                <div>
                  <h3 className="text-sm font-bold text-text-secondary uppercase tracking-wide mb-2">Dietary Restrictions</h3>
                  <div className="flex flex-wrap gap-2">
                    {resident.dietary_restrictions.map((restriction, i) => (
                      <span key={i} className="px-3 py-1.5 bg-accent-blue/10 text-accent-blue rounded-full text-sm font-medium">
                        {restriction}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </Card>
        )}

        {todayMealPlan && (
          <Card data-testid="todays-meals-card" className="bg-white rounded-2xl p-8 mb-8 border border-[#E5E5E5] shadow-[0_8px_30px_rgba(0,0,0,0.04)]">
            <h2 className="text-2xl font-heading font-bold text-text-primary mb-6 flex items-center gap-3">
              <Calendar className="w-6 h-6 text-primary" />
              Today's Meals
            </h2>
            <div className="space-y-6">
              {Object.entries(todayMealPlan.meals).map(([mealType, meal]) => (
                <div key={mealType} data-testid={`meal-${mealType}`} className="bg-background-subtle rounded-2xl p-6 border border-[#E5E5E5]">
                  <div className="flex items-start justify-between mb-4">
                    <div>
                      <span className="text-sm font-bold text-text-secondary uppercase tracking-wide">{mealType}</span>
                      <h3 className="text-2xl font-heading font-bold text-text-primary mt-1">{meal.name}</h3>
                    </div>
                    <div className="flex items-center gap-2 text-text-muted">
                      <Clock className="w-4 h-4" />
                      <span className="text-sm">{meal.preparation_time}</span>
                    </div>
                  </div>
                  <p className="text-text-secondary mb-4">{meal.description}</p>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <h4 className="text-sm font-bold text-text-secondary uppercase tracking-wide mb-2">Ingredients</h4>
                      <ul className="space-y-1">
                        {meal.ingredients.map((ingredient, i) => (
                          <li key={i} className="text-text-primary flex items-center gap-2">
                            <span className="w-1.5 h-1.5 bg-primary rounded-full"></span>
                            {ingredient}
                          </li>
                        ))}
                      </ul>
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-text-secondary uppercase tracking-wide mb-2">Nutrition Info</h4>
                      <div className="grid grid-cols-2 gap-2">
                        {Object.entries(meal.nutritional_info).map(([key, value]) => (
                          <div key={key} className="bg-white rounded-lg p-3">
                            <p className="text-xs text-text-muted uppercase">{key}</p>
                            <p className="text-lg font-bold text-text-primary">{value}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        )}

        {!todayMealPlan && (
          <Card className="bg-white rounded-2xl p-12 border border-[#E5E5E5] shadow-[0_8px_30px_rgba(0,0,0,0.04)] text-center">
            <Calendar className="w-16 h-16 text-text-muted mx-auto mb-4" />
            <h3 className="text-xl font-bold text-text-primary mb-2">No Meal Plan Yet</h3>
            <p className="text-text-secondary">Your personalized meal plan will appear here once generated by the kitchen staff.</p>
          </Card>
        )}

        <Card className="bg-white rounded-2xl p-8 border border-[#E5E5E5] shadow-[0_8px_30px_rgba(0,0,0,0.04)]">
          <h2 className="text-2xl font-heading font-bold text-text-primary mb-6">Recent Meal Plans</h2>
          {mealPlans.length > 0 ? (
            <div className="space-y-3">
              {mealPlans.slice(0, 5).map((plan) => (
                <div key={plan.id} data-testid={`past-meal-${plan.id}`} className="bg-background-subtle rounded-xl p-4 flex items-center justify-between hover:shadow-md border border-[#E5E5E5]">
                  <div>
                    <p className="font-bold text-text-primary">{format(new Date(plan.date), 'MMMM dd, yyyy')}</p>
                    <p className="text-sm text-text-secondary">
                      {Object.keys(plan.meals).length} meal{Object.keys(plan.meals).length !== 1 ? 's' : ''} planned
                    </p>
                  </div>
                  <Calendar className="w-5 h-5 text-primary" />
                </div>
              ))}
            </div>
          ) : (
            <p className="text-center text-text-muted">No meal plans history yet</p>
          )}
        </Card>
      </div>
    </div>
  );
};