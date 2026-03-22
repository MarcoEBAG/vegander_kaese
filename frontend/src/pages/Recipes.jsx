import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import axios from "axios";
import { toast } from "sonner";
import { 
  Plus, 
  MagnifyingGlass, 
  Trash, 
  PencilSimple,
  BookOpen,
  FilePdf,
  Upload,
  Download
} from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { ExportRecipesButton, ImportRecipesDialog } from "@/components/ImportExport";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

export default function Recipes() {
  const [recipes, setRecipes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [showImportDialog, setShowImportDialog] = useState(false);
  const [selectedRecipe, setSelectedRecipe] = useState(null);
  const [formData, setFormData] = useState({
    name: "",
    description: "",
    base_amount: 200,
    base_ingredient: "Mandeln",
    ingredients: [],
    steps: [],
    notes: "",
    fermentation_temp: "",
    fermentation_humidity: "",
    ripening_days: null
  });
  const [newIngredient, setNewIngredient] = useState({ name: "", amount: "", unit: "g", notes: "" });
  const [newStep, setNewStep] = useState({ description: "", temperature: "", humidity: "", duration: "" });

  useEffect(() => {
    fetchRecipes();
  }, []);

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

  const handleCreateRecipe = async () => {
    if (!formData.name.trim()) {
      toast.error("Bitte geben Sie einen Rezeptnamen ein");
      return;
    }
    if (formData.ingredients.length === 0) {
      toast.error("Bitte fügen Sie mindestens eine Zutat hinzu");
      return;
    }

    try {
      const dataToSend = {
        ...formData,
        steps: formData.steps.map((s, i) => ({ ...s, step_number: i + 1 }))
      };
      await axios.post(`${API}/recipes`, dataToSend);
      toast.success("Rezept erfolgreich erstellt");
      setShowCreateDialog(false);
      resetForm();
      fetchRecipes();
    } catch (error) {
      toast.error("Fehler beim Erstellen des Rezepts");
      console.error(error);
    }
  };

  const handleDeleteRecipe = async () => {
    if (!selectedRecipe) return;
    try {
      await axios.delete(`${API}/recipes/${selectedRecipe.id}`);
      toast.success("Rezept gelöscht");
      setShowDeleteDialog(false);
      setSelectedRecipe(null);
      fetchRecipes();
    } catch (error) {
      toast.error("Fehler beim Löschen des Rezepts");
      console.error(error);
    }
  };

  const handleExportPdf = async (recipe) => {
    try {
      const response = await axios.get(`${API}/recipes/${recipe.id}/pdf`, {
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

  const addIngredient = () => {
    if (!newIngredient.name || !newIngredient.amount) return;
    setFormData({
      ...formData,
      ingredients: [...formData.ingredients, { ...newIngredient, amount: parseFloat(newIngredient.amount) }]
    });
    setNewIngredient({ name: "", amount: "", unit: "g", notes: "" });
  };

  const removeIngredient = (index) => {
    setFormData({
      ...formData,
      ingredients: formData.ingredients.filter((_, i) => i !== index)
    });
  };

  const addStep = () => {
    if (!newStep.description) return;
    setFormData({
      ...formData,
      steps: [...formData.steps, { ...newStep }]
    });
    setNewStep({ description: "", temperature: "", humidity: "", duration: "" });
  };

  const removeStep = (index) => {
    setFormData({
      ...formData,
      steps: formData.steps.filter((_, i) => i !== index)
    });
  };

  const resetForm = () => {
    setFormData({
      name: "",
      description: "",
      base_amount: 200,
      base_ingredient: "Mandeln",
      ingredients: [],
      steps: [],
      notes: "",
      fermentation_temp: "",
      fermentation_humidity: "",
      ripening_days: null
    });
    setNewIngredient({ name: "", amount: "", unit: "g", notes: "" });
    setNewStep({ description: "", temperature: "", humidity: "", duration: "" });
  };

  const filteredRecipes = recipes.filter(recipe =>
    recipe.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (loading) {
    return (
      <div className="page-container">
        <div className="flex items-center justify-center h-64">
          <div className="text-muted-foreground">Laden...</div>
        </div>
      </div>
    );
  }

  return (
    <div className="page-container" data-testid="recipes-page">
      <div className="page-header flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="page-title">Rezepte</h1>
          <p className="page-subtitle">Verwalten Sie Ihre Käserezepte</p>
        </div>
        <div className="flex gap-2">
          <Button 
            variant="outline"
            onClick={() => setShowImportDialog(true)}
            className="border-[#D4A373] text-[#D4A373] hover:bg-[#D4A373]/10"
            data-testid="import-recipes-button"
          >
            <Upload size={18} className="mr-2" />
            Importieren
          </Button>
          <ExportRecipesButton />
          <Button 
            onClick={() => setShowCreateDialog(true)}
            className="bg-[#7B8B6F] hover:bg-[#65735B] text-white rounded-full"
            data-testid="create-recipe-button"
          >
            <Plus size={18} className="mr-2" />
            Neues Rezept
          </Button>
        </div>
      </div>

      {/* Search */}
      <div className="relative mb-6">
        <MagnifyingGlass size={20} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#515A6E]" />
        <Input
          placeholder="Rezepte suchen..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="pl-10 border-[#EAE6DF] focus:border-[#7B8B6F] focus:ring-[#7B8B6F]/20"
          data-testid="recipe-search-input"
        />
      </div>

      {/* Recipe Grid */}
      {filteredRecipes.length === 0 ? (
        <div className="card">
          <div className="empty-state">
            <BookOpen size={48} className="empty-state-icon" weight="duotone" />
            <h3>Keine Rezepte gefunden</h3>
            <p>Erstellen Sie Ihr erstes Käserezept</p>
            <Button 
              onClick={() => setShowCreateDialog(true)}
              className="bg-[#7B8B6F] hover:bg-[#65735B] text-white rounded-full"
              data-testid="create-first-recipe-button"
            >
              <Plus size={18} className="mr-2" />
              Rezept erstellen
            </Button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredRecipes.map((recipe, index) => (
            <div 
              key={recipe.id} 
              className={`card animate-fade-in-up stagger-${(index % 5) + 1}`}
              data-testid={`recipe-card-${recipe.id}`}
            >
              <div className="card-body">
                <h3 
                  className="text-xl font-medium text-[#2D3748] mb-2"
                  style={{ fontFamily: "'Cormorant Garamond', serif" }}
                >
                  {recipe.name}
                </h3>
                {recipe.description && (
                  <p className="text-[#515A6E] text-sm mb-4 line-clamp-2">
                    {recipe.description}
                  </p>
                )}
                <div className="flex items-center gap-2 text-sm text-[#515A6E] mb-4">
                  <span className="bg-[#FBF9F6] px-2 py-1 rounded">
                    Basis: {recipe.base_amount}g {recipe.base_ingredient}
                  </span>
                  <span className="bg-[#FBF9F6] px-2 py-1 rounded">
                    {recipe.ingredients?.length || 0} Zutaten
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <Link to={`/rezepte/${recipe.id}`} className="flex-1">
                    <Button 
                      variant="outline" 
                      className="w-full border-[#EAE6DF] hover:border-[#7B8B6F] hover:text-[#7B8B6F]"
                      data-testid={`view-recipe-${recipe.id}`}
                    >
                      Ansehen
                    </Button>
                  </Link>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => handleExportPdf(recipe)}
                    className="text-[#D4A373] hover:text-[#C09366] hover:bg-[#D4A373]/10"
                    data-testid={`export-pdf-${recipe.id}`}
                  >
                    <FilePdf size={20} />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => {
                      setSelectedRecipe(recipe);
                      setShowDeleteDialog(true);
                    }}
                    className="text-red-500 hover:text-red-600 hover:bg-red-50"
                    data-testid={`delete-recipe-${recipe.id}`}
                  >
                    <Trash size={20} />
                  </Button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create Recipe Dialog */}
      <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto bg-white">
          <DialogHeader>
            <DialogTitle style={{ fontFamily: "'Cormorant Garamond', serif" }}>
              Neues Rezept erstellen
            </DialogTitle>
            <DialogDescription>
              Fügen Sie die Details für Ihr neues Käserezept hinzu.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-6 py-4">
            {/* Basic Info */}
            <div className="space-y-4">
              <div>
                <Label>Rezeptname *</Label>
                <Input
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="z.B. Mandel-Koji-Camembert"
                  className="border-[#EAE6DF] focus:border-[#7B8B6F]"
                  data-testid="recipe-name-input"
                />
              </div>
              <div>
                <Label>Beschreibung</Label>
                <Textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Kurze Beschreibung des Rezepts..."
                  className="border-[#EAE6DF] focus:border-[#7B8B6F]"
                  data-testid="recipe-description-input"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Basismenge (g)</Label>
                  <Input
                    type="number"
                    value={formData.base_amount}
                    onChange={(e) => setFormData({ ...formData, base_amount: parseFloat(e.target.value) || 200 })}
                    className="border-[#EAE6DF] focus:border-[#7B8B6F]"
                    data-testid="recipe-base-amount-input"
                  />
                </div>
                <div>
                  <Label>Basis-Zutat</Label>
                  <Input
                    value={formData.base_ingredient}
                    onChange={(e) => setFormData({ ...formData, base_ingredient: e.target.value })}
                    placeholder="z.B. Mandeln"
                    className="border-[#EAE6DF] focus:border-[#7B8B6F]"
                    data-testid="recipe-base-ingredient-input"
                  />
                </div>
              </div>
            </div>

            {/* Ingredients */}
            <div>
              <Label className="text-base font-medium">Zutaten *</Label>
              <div className="mt-2 space-y-2">
                {formData.ingredients.map((ing, index) => (
                  <div 
                    key={index} 
                    className="flex items-center gap-2 bg-[#FBF9F6] p-2 rounded-lg"
                    data-testid={`ingredient-item-${index}`}
                  >
                    <span className="flex-1">{ing.name}</span>
                    <span className="text-[#515A6E]">{ing.amount} {ing.unit}</span>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => removeIngredient(index)}
                      className="h-8 w-8 text-red-500"
                    >
                      <Trash size={16} />
                    </Button>
                  </div>
                ))}
              </div>
              <div className="mt-3 grid grid-cols-4 gap-2">
                <Input
                  placeholder="Zutat"
                  value={newIngredient.name}
                  onChange={(e) => setNewIngredient({ ...newIngredient, name: e.target.value })}
                  className="col-span-2 border-[#EAE6DF]"
                  data-testid="new-ingredient-name"
                />
                <Input
                  type="number"
                  placeholder="Menge"
                  value={newIngredient.amount}
                  onChange={(e) => setNewIngredient({ ...newIngredient, amount: e.target.value })}
                  className="border-[#EAE6DF]"
                  data-testid="new-ingredient-amount"
                />
                <div className="flex gap-2">
                  <select
                    value={newIngredient.unit}
                    onChange={(e) => setNewIngredient({ ...newIngredient, unit: e.target.value })}
                    className="flex-1 px-2 border border-[#EAE6DF] rounded-md text-sm"
                    data-testid="new-ingredient-unit"
                  >
                    <option value="g">g</option>
                    <option value="ml">ml</option>
                    <option value="EL">EL</option>
                    <option value="TL">TL</option>
                    <option value="Stück">Stück</option>
                  </select>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={addIngredient}
                    className="border-[#7B8B6F] text-[#7B8B6F]"
                    data-testid="add-ingredient-button"
                  >
                    <Plus size={16} />
                  </Button>
                </div>
              </div>
            </div>

            {/* Steps */}
            <div>
              <Label className="text-base font-medium">Zubereitungsschritte</Label>
              <div className="mt-2 space-y-2">
                {formData.steps.map((step, index) => (
                  <div 
                    key={index} 
                    className="flex items-start gap-2 bg-[#FBF9F6] p-3 rounded-lg"
                    data-testid={`step-item-${index}`}
                  >
                    <span className="bg-[#7B8B6F] text-white w-6 h-6 rounded-full flex items-center justify-center text-sm flex-shrink-0">
                      {index + 1}
                    </span>
                    <div className="flex-1">
                      <p className="text-sm">{step.description}</p>
                      {(step.temperature || step.humidity || step.duration) && (
                        <p className="text-xs text-[#515A6E] mt-1">
                          {step.temperature && `Temp: ${step.temperature}`}
                          {step.humidity && ` | Luftf.: ${step.humidity}`}
                          {step.duration && ` | Dauer: ${step.duration}`}
                        </p>
                      )}
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => removeStep(index)}
                      className="h-8 w-8 text-red-500"
                    >
                      <Trash size={16} />
                    </Button>
                  </div>
                ))}
              </div>
              <div className="mt-3 space-y-2">
                <Textarea
                  placeholder="Schritt beschreiben..."
                  value={newStep.description}
                  onChange={(e) => setNewStep({ ...newStep, description: e.target.value })}
                  className="border-[#EAE6DF]"
                  data-testid="new-step-description"
                />
                <div className="grid grid-cols-3 gap-2">
                  <Input
                    placeholder="Temperatur"
                    value={newStep.temperature}
                    onChange={(e) => setNewStep({ ...newStep, temperature: e.target.value })}
                    className="border-[#EAE6DF]"
                    data-testid="new-step-temperature"
                  />
                  <Input
                    placeholder="Luftfeuchtigkeit"
                    value={newStep.humidity}
                    onChange={(e) => setNewStep({ ...newStep, humidity: e.target.value })}
                    className="border-[#EAE6DF]"
                    data-testid="new-step-humidity"
                  />
                  <div className="flex gap-2">
                    <Input
                      placeholder="Dauer"
                      value={newStep.duration}
                      onChange={(e) => setNewStep({ ...newStep, duration: e.target.value })}
                      className="border-[#EAE6DF]"
                      data-testid="new-step-duration"
                    />
                    <Button
                      type="button"
                      variant="outline"
                      onClick={addStep}
                      className="border-[#7B8B6F] text-[#7B8B6F]"
                      data-testid="add-step-button"
                    >
                      <Plus size={16} />
                    </Button>
                  </div>
                </div>
              </div>
            </div>

            {/* Notes */}
            <div>
              <Label>Zusätzliche Hinweise</Label>
              <Textarea
                value={formData.notes}
                onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                placeholder="Tipps, Sicherheitshinweise, etc..."
                className="border-[#EAE6DF] focus:border-[#7B8B6F]"
                data-testid="recipe-notes-input"
              />
            </div>
          </div>

          <DialogFooter>
            <Button 
              variant="outline" 
              onClick={() => {
                setShowCreateDialog(false);
                resetForm();
              }}
              data-testid="cancel-create-recipe"
            >
              Abbrechen
            </Button>
            <Button 
              onClick={handleCreateRecipe}
              className="bg-[#7B8B6F] hover:bg-[#65735B] text-white"
              data-testid="save-recipe-button"
            >
              Rezept speichern
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation */}
      <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <AlertDialogContent className="bg-white">
          <AlertDialogHeader>
            <AlertDialogTitle>Rezept löschen?</AlertDialogTitle>
            <AlertDialogDescription>
              Möchten Sie das Rezept "{selectedRecipe?.name}" wirklich löschen? 
              Diese Aktion kann nicht rückgängig gemacht werden.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel data-testid="cancel-delete-recipe">Abbrechen</AlertDialogCancel>
            <AlertDialogAction 
              onClick={handleDeleteRecipe}
              className="bg-red-500 hover:bg-red-600"
              data-testid="confirm-delete-recipe"
            >
              Löschen
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Import Dialog */}
      <ImportRecipesDialog
        open={showImportDialog}
        onOpenChange={setShowImportDialog}
        onImportComplete={fetchRecipes}
      />
    </div>
  );
}
