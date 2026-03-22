import { useState, useEffect } from "react";
import axios from "axios";
import { toast } from "sonner";
import { 
  Upload, 
  Download, 
  File,
  Check,
  X
} from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

export const ExportRecipesButton = ({ recipeId = null, recipeName = "Rezepte" }) => {
  const handleExport = async () => {
    try {
      const url = recipeId 
        ? `${API}/recipes/${recipeId}/export`
        : `${API}/recipes/export/all`;
      
      const response = await axios.get(url);
      const data = response.data;
      
      // Create download
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const downloadUrl = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = downloadUrl;
      link.setAttribute('download', `${recipeName.replace(/\s+/g, '_')}_export.json`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(downloadUrl);
      
      toast.success(`${data.recipes.length} Rezept(e) exportiert`);
    } catch (error) {
      toast.error("Fehler beim Export");
      console.error(error);
    }
  };

  return (
    <Button
      variant="outline"
      onClick={handleExport}
      className="border-[#7B8B6F] text-[#7B8B6F] hover:bg-[#7B8B6F]/10"
      data-testid={recipeId ? `export-recipe-${recipeId}` : "export-all-recipes"}
    >
      <Download size={18} className="mr-2" />
      {recipeId ? "Exportieren" : "Alle exportieren"}
    </Button>
  );
};

export const ImportRecipesDialog = ({ open, onOpenChange, onImportComplete }) => {
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [importing, setImporting] = useState(false);

  const handleFileChange = async (e) => {
    const selectedFile = e.target.files?.[0];
    if (!selectedFile) return;
    
    setFile(selectedFile);
    
    try {
      const text = await selectedFile.text();
      const data = JSON.parse(text);
      
      if (!data.recipes || !Array.isArray(data.recipes)) {
        toast.error("Ungültiges Dateiformat");
        setFile(null);
        return;
      }
      
      setPreview(data);
    } catch (error) {
      toast.error("Datei konnte nicht gelesen werden");
      setFile(null);
    }
  };

  const handleImport = async () => {
    if (!preview) return;
    
    setImporting(true);
    try {
      const response = await axios.post(`${API}/recipes/import`, preview);
      toast.success(response.data.message);
      onOpenChange(false);
      onImportComplete?.();
      setFile(null);
      setPreview(null);
    } catch (error) {
      toast.error("Fehler beim Import");
      console.error(error);
    } finally {
      setImporting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(isOpen) => {
      if (!isOpen) {
        setFile(null);
        setPreview(null);
      }
      onOpenChange(isOpen);
    }}>
      <DialogContent className="max-w-lg bg-white">
        <DialogHeader>
          <DialogTitle style={{ fontFamily: "'Cormorant Garamond', serif" }}>
            Rezepte importieren
          </DialogTitle>
          <DialogDescription>
            Importieren Sie Rezepte aus einer JSON-Datei
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          <div>
            <Label>JSON-Datei auswählen</Label>
            <Input
              type="file"
              accept=".json,application/json"
              onChange={handleFileChange}
              className="mt-2 border-[#EAE6DF] file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:bg-[#7B8B6F] file:text-white file:cursor-pointer"
              data-testid="import-file-input"
            />
          </div>

          {preview && (
            <div className="bg-[#FBF9F6] rounded-lg p-4">
              <div className="flex items-center gap-2 mb-2">
                <File size={20} className="text-[#7B8B6F]" />
                <span className="font-medium text-[#2D3748]">Vorschau</span>
              </div>
              <p className="text-sm text-[#515A6E]">
                {preview.recipes.length} Rezept(e) gefunden:
              </p>
              <ul className="mt-2 space-y-1">
                {preview.recipes.slice(0, 5).map((recipe, index) => (
                  <li key={index} className="text-sm flex items-center gap-2">
                    <Check size={14} className="text-green-500" />
                    {recipe.name}
                  </li>
                ))}
                {preview.recipes.length > 5 && (
                  <li className="text-sm text-[#515A6E]">
                    ... und {preview.recipes.length - 5} weitere
                  </li>
                )}
              </ul>
            </div>
          )}
        </div>

        <DialogFooter>
          <Button 
            variant="outline" 
            onClick={() => onOpenChange(false)}
          >
            Abbrechen
          </Button>
          <Button 
            onClick={handleImport}
            disabled={!preview || importing}
            className="bg-[#7B8B6F] hover:bg-[#65735B] text-white"
            data-testid="confirm-import"
          >
            {importing ? "Importiere..." : (
              <>
                <Upload size={18} className="mr-2" />
                Importieren
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
