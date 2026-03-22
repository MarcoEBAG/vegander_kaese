import { useState, useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import axios from "axios";
import { toast } from "sonner";
import { 
  Flask,
  CaretDown,
  Check,
  Scales
} from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Slider } from "@/components/ui/slider";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

export default function NewProduction() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const preselectedRecipeId = searchParams.get("recipe");

  const [recipes, setRecipes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  
  const [selectedRecipeId, setSelectedRecipeId] = useState("");
  const [selectedRecipe, setSelectedRecipe] = useState(null);
  const [targetAmount, setTargetAmount] = useState(200);
  const [scaledIngredients, setScaledIngredients] = useState([]);
  const [notes, setNotes] = useState("");

  useEffect(() => {
    fetchRecipes();
  }, []);

  useEffect(() => {
    if (preselectedRecipeId && recipes.length > 0) {
      handleRecipeSelect(preselectedRecipeId);
    }
  }, [preselectedRecipeId, recipes]);

  const fetchRecipes = async () => {
    try {
      const response = await axios.get(`${API}/recipes`);
      setRecipes(response.data);
    } catch (error) {
      toast.error("Fehler beim Laden der Rezepte");
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const handleRecipeSelect = (recipeId) => {
    setSelectedRecipeId(recipeId);
    const recipe = recipes.find(r => r.id === recipeId);
    if (recipe) {
      setSelectedRecipe(recipe);
      setTargetAmount(recipe.base_amount);
      setScaledIngredients(recipe.ingredients);
    }
  };

  useEffect(() => {
    if (selectedRecipe) {
      const ratio = targetAmount / selectedRecipe.base_amount;
      const scaled = selectedRecipe.ingredients.map(ing => ({
        ...ing,
        amount: Math.round(ing.amount * ratio * 100) / 100
      }));
      setScaledIngredients(scaled);
    }
  }, [targetAmount, selectedRecipe]);

  const handleAmountChange = (value) => {
    const newAmount = Math.max(50, Math.min(2000, value));
    setTargetAmount(newAmount);
  };

  const handleSubmit = async () => {
    if (!selectedRecipeId) {
      toast.error("Bitte wählen Sie ein Rezept aus");
      return;
    }

    setSubmitting(true);
    try {
      const response = await axios.post(`${API}/productions`, {
        recipe_id: selectedRecipeId,
        recipe_name: selectedRecipe.name,
        target_amount: targetAmount,
        notes: notes
      });
      
      toast.success("Produktion erfolgreich gestartet");
      navigate(`/produktionen/${response.data.id}`);
    } catch (error) {
      toast.error("Fehler beim Erstellen der Produktion");
      console.error(error);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="page-container">
        <div className="flex items-center justify-center h-64">
          <div className="text-muted-foreground">Laden...</div>
        </div>
      </div>
    );
  }

  const ratio = selectedRecipe ? targetAmount / selectedRecipe.base_amount : 1;

  return (
    <div className="page-container" data-testid="new-production-page">
      <div className="page-header">
        <h1 className="page-title">Neue Käseproduktion</h1>
        <p className="page-subtitle">Wählen Sie ein Rezept und bestimmen Sie die Menge</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recipe Selection & Amount */}
        <div className="lg:col-span-1 space-y-6">
          {/* Recipe Select */}
          <div className="card animate-fade-in-up">
            <div className="card-header">
              <h2 className="card-title">1. Rezept wählen</h2>
            </div>
            <div className="card-body">
              {recipes.length === 0 ? (
                <div className="text-center py-4">
                  <p className="text-[#515A6E] mb-4">Keine Rezepte vorhanden</p>
                  <Button
                    variant="outline"
                    onClick={() => navigate("/rezepte")}
                    className="border-[#7B8B6F] text-[#7B8B6F]"
                  >
                    Rezept erstellen
                  </Button>
                </div>
              ) : (
                <Select
                  value={selectedRecipeId}
                  onValueChange={handleRecipeSelect}
                >
                  <SelectTrigger 
                    className="w-full border-[#EAE6DF] focus:border-[#7B8B6F]"
                    data-testid="recipe-select-trigger"
                  >
                    <SelectValue placeholder="Rezept auswählen..." />
                  </SelectTrigger>
                  <SelectContent className="bg-white">
                    {recipes.map((recipe) => (
                      <SelectItem 
                        key={recipe.id} 
                        value={recipe.id}
                        data-testid={`recipe-option-${recipe.id}`}
                      >
                        {recipe.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            </div>
          </div>

          {/* Amount Selector */}
          {selectedRecipe && (
            <div className="card animate-fade-in-up stagger-1">
              <div className="card-header">
                <h2 className="card-title">2. Menge bestimmen</h2>
              </div>
              <div className="card-body space-y-6">
                <div>
                  <Label className="text-sm text-[#515A6E]">
                    Zielmenge {selectedRecipe.base_ingredient}
                  </Label>
                  <div className="flex items-center gap-3 mt-2">
                    <Input
                      type="number"
                      value={targetAmount}
                      onChange={(e) => handleAmountChange(parseFloat(e.target.value) || 0)}
                      className="w-24 text-center border-[#EAE6DF] focus:border-[#7B8B6F]"
                      data-testid="production-target-amount"
                    />
                    <span className="text-[#515A6E]">g</span>
                  </div>
                </div>

                <div>
                  <Slider
                    value={[targetAmount]}
                    onValueChange={([value]) => handleAmountChange(value)}
                    min={50}
                    max={2000}
                    step={10}
                    className="w-full"
                    data-testid="production-amount-slider"
                  />
                  <div className="flex justify-between text-xs text-[#515A6E] mt-1">
                    <span>50g</span>
                    <span>2000g</span>
                  </div>
                </div>

                <div className="bg-[#FBF9F6] rounded-lg p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <Scales size={18} className="text-[#D4A373]" />
                    <span className="font-medium text-[#2D3748]">Verhältnis</span>
                  </div>
                  <p className="text-2xl font-bold text-[#7B8B6F]" data-testid="production-ratio">
                    {ratio.toFixed(2)}x
                  </p>
                  <p className="text-xs text-[#515A6E]">
                    Basis: {selectedRecipe.base_amount}g
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Notes */}
          {selectedRecipe && (
            <div className="card animate-fade-in-up stagger-2">
              <div className="card-header">
                <h2 className="card-title">3. Notizen (optional)</h2>
              </div>
              <div className="card-body">
                <Textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Zusätzliche Notizen für diese Produktion..."
                  className="border-[#EAE6DF] focus:border-[#7B8B6F]"
                  data-testid="production-notes"
                />
              </div>
            </div>
          )}
        </div>

        {/* Preview */}
        <div className="lg:col-span-2">
          {selectedRecipe ? (
            <div className="card animate-fade-in-up">
              <div className="card-header">
                <h2 className="card-title">Vorschau: {selectedRecipe.name}</h2>
                <span className="text-sm text-[#515A6E]">
                  für {targetAmount}g {selectedRecipe.base_ingredient}
                </span>
              </div>
              <div className="card-body">
                {selectedRecipe.description && (
                  <p className="text-[#515A6E] mb-6">{selectedRecipe.description}</p>
                )}

                {/* Scaled Ingredients */}
                <div className="mb-6">
                  <h3 
                    className="text-lg font-medium text-[#2D3748] mb-4"
                    style={{ fontFamily: "'Cormorant Garamond', serif" }}
                  >
                    Berechnete Zutaten
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {scaledIngredients.map((ing, index) => (
                      <div 
                        key={index}
                        className="flex items-center justify-between p-3 bg-[#FBF9F6] rounded-lg"
                        data-testid={`preview-ingredient-${index}`}
                      >
                        <span className="font-medium text-[#2D3748]">{ing.name}</span>
                        <span className="text-[#7B8B6F] font-medium">
                          {ing.amount} {ing.unit}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Steps Preview */}
                {selectedRecipe.steps && selectedRecipe.steps.length > 0 && (
                  <div className="mb-6">
                    <h3 
                      className="text-lg font-medium text-[#2D3748] mb-4"
                      style={{ fontFamily: "'Cormorant Garamond', serif" }}
                    >
                      Zubereitungsschritte ({selectedRecipe.steps.length})
                    </h3>
                    <div className="space-y-2">
                      {selectedRecipe.steps.slice(0, 3).map((step, index) => (
                        <div 
                          key={index}
                          className="flex items-start gap-3 text-sm"
                        >
                          <span className="bg-[#7B8B6F] text-white w-6 h-6 rounded-full flex items-center justify-center text-xs flex-shrink-0">
                            {step.step_number}
                          </span>
                          <span className="text-[#515A6E] line-clamp-1">{step.description}</span>
                        </div>
                      ))}
                      {selectedRecipe.steps.length > 3 && (
                        <p className="text-sm text-[#515A6E] pl-9">
                          ... und {selectedRecipe.steps.length - 3} weitere Schritte
                        </p>
                      )}
                    </div>
                  </div>
                )}

                {/* Start Button */}
                <Button
                  onClick={handleSubmit}
                  disabled={submitting}
                  className="w-full bg-[#7B8B6F] hover:bg-[#65735B] text-white rounded-full h-12 text-base"
                  data-testid="start-production-button"
                >
                  {submitting ? (
                    "Wird erstellt..."
                  ) : (
                    <>
                      <Flask size={20} className="mr-2" />
                      Produktion starten
                    </>
                  )}
                </Button>
              </div>
            </div>
          ) : (
            <div className="card">
              <div className="empty-state">
                <Flask size={48} className="empty-state-icon" weight="duotone" />
                <h3>Rezept auswählen</h3>
                <p>Wählen Sie links ein Rezept aus, um die Produktion zu konfigurieren</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
