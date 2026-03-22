import { useState, useEffect, useCallback } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import axios from "axios";
import { toast } from "sonner";
import { 
  ArrowLeft, 
  FilePdf, 
  Flask,
  Calculator,
  Scales
} from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

export default function RecipeDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [recipe, setRecipe] = useState(null);
  const [loading, setLoading] = useState(true);
  const [targetAmount, setTargetAmount] = useState(200);
  const [scaledIngredients, setScaledIngredients] = useState([]);

  useEffect(() => {
    fetchRecipe();
  }, [id]);

  const fetchRecipe = async () => {
    try {
      const response = await axios.get(`${API}/recipes/${id}`);
      setRecipe(response.data);
      setTargetAmount(response.data.base_amount);
      setScaledIngredients(response.data.ingredients);
    } catch (error) {
      toast.error("Fehler beim Laden des Rezepts");
      console.error(error);
      navigate("/rezepte");
    } finally {
      setLoading(false);
    }
  };

  const calculateScaledIngredients = useCallback((newAmount) => {
    if (!recipe) return;
    const ratio = newAmount / recipe.base_amount;
    const scaled = recipe.ingredients.map(ing => ({
      ...ing,
      amount: Math.round(ing.amount * ratio * 100) / 100
    }));
    setScaledIngredients(scaled);
  }, [recipe]);

  useEffect(() => {
    if (recipe) {
      calculateScaledIngredients(targetAmount);
    }
  }, [targetAmount, recipe, calculateScaledIngredients]);

  const handleAmountChange = (value) => {
    const newAmount = Math.max(50, Math.min(2000, value));
    setTargetAmount(newAmount);
  };

  const handleIngredientAmountChange = (index, newIngAmount) => {
    if (!recipe || newIngAmount <= 0) return;
    
    // Berechne das neue Verhältnis basierend auf der geänderten Zutat
    const originalIngAmount = recipe.ingredients[index].amount;
    const newRatio = newIngAmount / originalIngAmount;
    const newTargetAmount = Math.round(recipe.base_amount * newRatio * 100) / 100;
    
    setTargetAmount(newTargetAmount);
  };

  const handleExportPdf = async () => {
    try {
      const response = await axios.get(`${API}/recipes/${id}/pdf?target_amount=${targetAmount}`, {
        responseType: 'blob'
      });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `Rezept_${recipe.name.replace(/\s+/g, '_')}.pdf`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      toast.success("PDF wird heruntergeladen");
    } catch (error) {
      toast.error("Fehler beim PDF-Export");
      console.error(error);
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

  if (!recipe) return null;

  const ratio = targetAmount / recipe.base_amount;

  return (
    <div className="page-container" data-testid="recipe-detail-page">
      {/* Header */}
      <div className="flex items-center gap-4 mb-6">
        <Button
          variant="ghost"
          onClick={() => navigate("/rezepte")}
          className="p-2"
          data-testid="back-to-recipes"
        >
          <ArrowLeft size={20} />
        </Button>
        <div className="flex-1">
          <h1 className="page-title">{recipe.name}</h1>
          {recipe.description && (
            <p className="page-subtitle">{recipe.description}</p>
          )}
        </div>
        <div className="flex gap-2">
          <Link to={`/neue-produktion?recipe=${id}`}>
            <Button 
              className="bg-[#7B8B6F] hover:bg-[#65735B] text-white rounded-full"
              data-testid="start-production-button"
            >
              <Flask size={18} className="mr-2" />
              Produktion starten
            </Button>
          </Link>
          <Button
            variant="outline"
            onClick={handleExportPdf}
            className="rounded-full border-[#D4A373] text-[#D4A373] hover:bg-[#D4A373]/10"
            data-testid="export-pdf-button"
          >
            <FilePdf size={18} className="mr-2" />
            PDF Export
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Quantity Calculator */}
        <div className="lg:col-span-1">
          <div className="card sticky top-6">
            <div className="card-header">
              <h2 className="card-title flex items-center gap-2">
                <Calculator size={20} className="text-[#7B8B6F]" />
                Mengenrechner
              </h2>
            </div>
            <div className="card-body space-y-6">
              <div>
                <Label className="text-sm text-[#515A6E]">
                  Zielmenge {recipe.base_ingredient}
                </Label>
                <div className="flex items-center gap-3 mt-2">
                  <Input
                    type="number"
                    value={targetAmount}
                    onChange={(e) => handleAmountChange(parseFloat(e.target.value) || 0)}
                    className="w-24 text-center border-[#EAE6DF] focus:border-[#7B8B6F]"
                    data-testid="target-amount-input"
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
                  data-testid="amount-slider"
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
                <p className="text-2xl font-bold text-[#7B8B6F]" data-testid="ratio-display">
                  {ratio.toFixed(2)}x
                </p>
                <p className="text-xs text-[#515A6E]">
                  Basis: {recipe.base_amount}g {recipe.base_ingredient}
                </p>
              </div>

              <p className="text-xs text-[#515A6E]">
                Tipp: Ändern Sie die Menge oben oder direkt bei einer Zutat - 
                alle anderen Werte werden automatisch angepasst.
              </p>
            </div>
          </div>
        </div>

        {/* Recipe Content */}
        <div className="lg:col-span-2 space-y-6">
          {/* Ingredients */}
          <div className="card animate-fade-in-up">
            <div className="card-header">
              <h2 className="card-title">Zutaten</h2>
              <span className="text-sm text-[#515A6E]">
                für {targetAmount}g {recipe.base_ingredient}
              </span>
            </div>
            <div className="card-body">
              <div className="space-y-3">
                {scaledIngredients.map((ing, index) => (
                  <div 
                    key={index}
                    className="flex items-center gap-4 p-3 bg-[#FBF9F6] rounded-lg hover:bg-[#f5f2ed] transition-colors"
                    data-testid={`scaled-ingredient-${index}`}
                  >
                    <span className="flex-1 font-medium text-[#2D3748]">{ing.name}</span>
                    <div className="flex items-center gap-2">
                      <Input
                        type="number"
                        value={ing.amount}
                        onChange={(e) => handleIngredientAmountChange(index, parseFloat(e.target.value) || 0)}
                        className="w-20 text-right border-[#EAE6DF] focus:border-[#7B8B6F]"
                        step="0.1"
                        data-testid={`ingredient-amount-input-${index}`}
                      />
                      <span className="text-[#515A6E] w-12">{ing.unit}</span>
                    </div>
                    {ing.notes && (
                      <span className="text-xs text-[#515A6E] italic">{ing.notes}</span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Steps */}
          {recipe.steps && recipe.steps.length > 0 && (
            <div className="card animate-fade-in-up stagger-1">
              <div className="card-header">
                <h2 className="card-title">Zubereitungsschritte</h2>
              </div>
              <div className="card-body">
                <div className="space-y-4">
                  {recipe.steps.map((step, index) => (
                    <div 
                      key={index}
                      className="flex gap-4"
                      data-testid={`recipe-step-${index}`}
                    >
                      <div className="flex-shrink-0">
                        <span className="bg-[#7B8B6F] text-white w-8 h-8 rounded-full flex items-center justify-center font-medium">
                          {step.step_number}
                        </span>
                      </div>
                      <div className="flex-1">
                        <p className="text-[#2D3748]">{step.description}</p>
                        {(step.temperature || step.humidity || step.duration) && (
                          <div className="flex flex-wrap gap-2 mt-2">
                            {step.temperature && (
                              <span className="text-xs bg-[#FBF9F6] px-2 py-1 rounded text-[#515A6E]">
                                Temp: {step.temperature}
                              </span>
                            )}
                            {step.humidity && (
                              <span className="text-xs bg-[#FBF9F6] px-2 py-1 rounded text-[#515A6E]">
                                Luftf.: {step.humidity}
                              </span>
                            )}
                            {step.duration && (
                              <span className="text-xs bg-[#FBF9F6] px-2 py-1 rounded text-[#515A6E]">
                                Dauer: {step.duration}
                              </span>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Notes */}
          {recipe.notes && (
            <div className="card animate-fade-in-up stagger-2">
              <div className="card-header">
                <h2 className="card-title">Hinweise</h2>
              </div>
              <div className="card-body">
                <p className="text-[#515A6E] whitespace-pre-wrap">{recipe.notes}</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
