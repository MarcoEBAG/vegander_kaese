from fastapi import FastAPI, APIRouter, HTTPException
from fastapi.responses import StreamingResponse
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict
from typing import List, Optional
import uuid
from datetime import datetime, timezone
from io import BytesIO
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.units import cm
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle
from reportlab.lib import colors
from reportlab.lib.enums import TA_LEFT, TA_CENTER
import asyncio
import json
import threading

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# MQTT Client (will be initialized when config is available)
mqtt_client = None
mqtt_thread = None
mqtt_running = False

# Create the main app without a prefix
app = FastAPI()

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

# =============== MODELS ===============

class Ingredient(BaseModel):
    name: str
    amount: float
    unit: str
    notes: Optional[str] = None

class RecipeStep(BaseModel):
    step_number: int
    description: str
    temperature: Optional[str] = None
    humidity: Optional[str] = None
    duration: Optional[str] = None

class RecipeCreate(BaseModel):
    name: str
    description: Optional[str] = None
    base_amount: float = 200  # Basis-Menge in Gramm (z.B. 200g Mandeln)
    base_ingredient: str = "Mandeln"
    ingredients: List[Ingredient]
    steps: List[RecipeStep]
    notes: Optional[str] = None
    fermentation_temp: Optional[str] = None
    fermentation_humidity: Optional[str] = None
    ripening_days: Optional[int] = None

class Recipe(RecipeCreate):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class ProductionLogEntry(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    step_number: int
    step_description: str
    date: str
    start_time: str
    end_time: Optional[str] = None
    temperature: Optional[float] = None
    humidity: Optional[float] = None
    notes: Optional[str] = None
    completed: bool = False

class ProductionCreate(BaseModel):
    recipe_id: str
    recipe_name: str
    target_amount: float  # Ziel-Menge in Gramm
    notes: Optional[str] = None

class Production(ProductionCreate):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    status: str = "in_progress"  # in_progress, completed, cancelled
    ingredients: List[Ingredient] = []  # Umgerechnete Zutaten
    log_entries: List[ProductionLogEntry] = []
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    completed_at: Optional[datetime] = None

class LogEntryCreate(BaseModel):
    step_number: int
    step_description: str
    date: str
    start_time: str
    end_time: Optional[str] = None
    temperature: Optional[float] = None
    humidity: Optional[float] = None
    notes: Optional[str] = None
    completed: bool = False

class ReminderCreate(BaseModel):
    production_id: str
    title: str
    description: Optional[str] = None
    due_at: str  # ISO datetime string
    step_number: Optional[int] = None

class Reminder(ReminderCreate):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    status: str = "pending"  # pending, triggered, dismissed
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class SensorData(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    production_id: str
    temperature: Optional[float] = None
    humidity: Optional[float] = None
    timestamp: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    source: str = "manual"  # manual or mqtt

class MQTTConfig(BaseModel):
    broker_host: str
    broker_port: int = 1883
    topic_temperature: str = "kaeserei/temperature"
    topic_humidity: str = "kaeserei/humidity"
    username: Optional[str] = None
    password: Optional[str] = None

class PushSubscription(BaseModel):
    endpoint: str
    keys: dict

# =============== HELPER FUNCTIONS ===============

def calculate_scaled_ingredients(base_ingredients: List[Ingredient], base_amount: float, target_amount: float) -> List[Ingredient]:
    """Berechnet die skalierten Zutaten basierend auf dem Verhältnis"""
    ratio = target_amount / base_amount
    scaled = []
    for ing in base_ingredients:
        scaled.append(Ingredient(
            name=ing.name,
            amount=round(ing.amount * ratio, 2),
            unit=ing.unit,
            notes=ing.notes
        ))
    return scaled

# =============== API ROUTES ===============

@api_router.get("/")
async def root():
    return {"message": "Käserei Rezepte & Protokolle API"}

# --- RECIPES ---

@api_router.post("/recipes", response_model=Recipe)
async def create_recipe(recipe_data: RecipeCreate):
    recipe = Recipe(**recipe_data.model_dump())
    doc = recipe.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    doc['updated_at'] = doc['updated_at'].isoformat()
    await db.recipes.insert_one(doc)
    return recipe

@api_router.get("/recipes", response_model=List[Recipe])
async def get_recipes():
    recipes = await db.recipes.find({}, {"_id": 0}).to_list(1000)
    for r in recipes:
        if isinstance(r.get('created_at'), str):
            r['created_at'] = datetime.fromisoformat(r['created_at'])
        if isinstance(r.get('updated_at'), str):
            r['updated_at'] = datetime.fromisoformat(r['updated_at'])
    return recipes

@api_router.get("/recipes/{recipe_id}", response_model=Recipe)
async def get_recipe(recipe_id: str):
    recipe = await db.recipes.find_one({"id": recipe_id}, {"_id": 0})
    if not recipe:
        raise HTTPException(status_code=404, detail="Rezept nicht gefunden")
    if isinstance(recipe.get('created_at'), str):
        recipe['created_at'] = datetime.fromisoformat(recipe['created_at'])
    if isinstance(recipe.get('updated_at'), str):
        recipe['updated_at'] = datetime.fromisoformat(recipe['updated_at'])
    return recipe

@api_router.put("/recipes/{recipe_id}", response_model=Recipe)
async def update_recipe(recipe_id: str, recipe_data: RecipeCreate):
    existing = await db.recipes.find_one({"id": recipe_id}, {"_id": 0})
    if not existing:
        raise HTTPException(status_code=404, detail="Rezept nicht gefunden")
    
    updated = recipe_data.model_dump()
    updated['id'] = recipe_id
    updated['created_at'] = existing.get('created_at')
    updated['updated_at'] = datetime.now(timezone.utc).isoformat()
    
    await db.recipes.update_one({"id": recipe_id}, {"$set": updated})
    updated['created_at'] = datetime.fromisoformat(updated['created_at']) if isinstance(updated['created_at'], str) else updated['created_at']
    updated['updated_at'] = datetime.fromisoformat(updated['updated_at']) if isinstance(updated['updated_at'], str) else updated['updated_at']
    return updated

@api_router.delete("/recipes/{recipe_id}")
async def delete_recipe(recipe_id: str):
    result = await db.recipes.delete_one({"id": recipe_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Rezept nicht gefunden")
    return {"message": "Rezept gelöscht"}

@api_router.get("/recipes/{recipe_id}/scale")
async def scale_recipe(recipe_id: str, target_amount: float):
    """Berechnet die Zutaten für eine bestimmte Zielmenge"""
    recipe = await db.recipes.find_one({"id": recipe_id}, {"_id": 0})
    if not recipe:
        raise HTTPException(status_code=404, detail="Rezept nicht gefunden")
    
    base_ingredients = [Ingredient(**i) for i in recipe.get('ingredients', [])]
    scaled = calculate_scaled_ingredients(base_ingredients, recipe['base_amount'], target_amount)
    
    return {
        "recipe_id": recipe_id,
        "recipe_name": recipe['name'],
        "base_amount": recipe['base_amount'],
        "target_amount": target_amount,
        "ratio": target_amount / recipe['base_amount'],
        "ingredients": [i.model_dump() for i in scaled]
    }

# --- PRODUCTIONS ---

@api_router.post("/productions", response_model=Production)
async def create_production(production_data: ProductionCreate):
    # Rezept laden
    recipe = await db.recipes.find_one({"id": production_data.recipe_id}, {"_id": 0})
    if not recipe:
        raise HTTPException(status_code=404, detail="Rezept nicht gefunden")
    
    # Zutaten umrechnen
    base_ingredients = [Ingredient(**i) for i in recipe.get('ingredients', [])]
    scaled_ingredients = calculate_scaled_ingredients(
        base_ingredients, 
        recipe['base_amount'], 
        production_data.target_amount
    )
    
    production = Production(
        **production_data.model_dump(),
        ingredients=scaled_ingredients
    )
    
    doc = production.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    doc['updated_at'] = doc['updated_at'].isoformat()
    if doc.get('completed_at'):
        doc['completed_at'] = doc['completed_at'].isoformat()
    
    await db.productions.insert_one(doc)
    return production

@api_router.get("/productions", response_model=List[Production])
async def get_productions():
    productions = await db.productions.find({}, {"_id": 0}).to_list(1000)
    for p in productions:
        if isinstance(p.get('created_at'), str):
            p['created_at'] = datetime.fromisoformat(p['created_at'])
        if isinstance(p.get('updated_at'), str):
            p['updated_at'] = datetime.fromisoformat(p['updated_at'])
        if p.get('completed_at') and isinstance(p['completed_at'], str):
            p['completed_at'] = datetime.fromisoformat(p['completed_at'])
    return productions

@api_router.get("/productions/{production_id}", response_model=Production)
async def get_production(production_id: str):
    production = await db.productions.find_one({"id": production_id}, {"_id": 0})
    if not production:
        raise HTTPException(status_code=404, detail="Produktion nicht gefunden")
    if isinstance(production.get('created_at'), str):
        production['created_at'] = datetime.fromisoformat(production['created_at'])
    if isinstance(production.get('updated_at'), str):
        production['updated_at'] = datetime.fromisoformat(production['updated_at'])
    if production.get('completed_at') and isinstance(production['completed_at'], str):
        production['completed_at'] = datetime.fromisoformat(production['completed_at'])
    return production

@api_router.put("/productions/{production_id}/status")
async def update_production_status(production_id: str, status: str):
    if status not in ["in_progress", "completed", "cancelled"]:
        raise HTTPException(status_code=400, detail="Ungültiger Status")
    
    update_data = {
        "status": status,
        "updated_at": datetime.now(timezone.utc).isoformat()
    }
    if status == "completed":
        update_data["completed_at"] = datetime.now(timezone.utc).isoformat()
    
    result = await db.productions.update_one(
        {"id": production_id},
        {"$set": update_data}
    )
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Produktion nicht gefunden")
    return {"message": "Status aktualisiert"}

@api_router.delete("/productions/{production_id}")
async def delete_production(production_id: str):
    result = await db.productions.delete_one({"id": production_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Produktion nicht gefunden")
    return {"message": "Produktion gelöscht"}

# --- LOG ENTRIES ---

@api_router.post("/productions/{production_id}/logs")
async def add_log_entry(production_id: str, log_entry: LogEntryCreate):
    entry = ProductionLogEntry(**log_entry.model_dump())
    
    result = await db.productions.update_one(
        {"id": production_id},
        {
            "$push": {"log_entries": entry.model_dump()},
            "$set": {"updated_at": datetime.now(timezone.utc).isoformat()}
        }
    )
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Produktion nicht gefunden")
    return entry

@api_router.put("/productions/{production_id}/logs/{log_id}")
async def update_log_entry(production_id: str, log_id: str, log_entry: LogEntryCreate):
    entry_data = log_entry.model_dump()
    entry_data['id'] = log_id
    
    result = await db.productions.update_one(
        {"id": production_id, "log_entries.id": log_id},
        {
            "$set": {
                "log_entries.$": entry_data,
                "updated_at": datetime.now(timezone.utc).isoformat()
            }
        }
    )
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Log-Eintrag nicht gefunden")
    return {"message": "Log aktualisiert"}

@api_router.delete("/productions/{production_id}/logs/{log_id}")
async def delete_log_entry(production_id: str, log_id: str):
    result = await db.productions.update_one(
        {"id": production_id},
        {
            "$pull": {"log_entries": {"id": log_id}},
            "$set": {"updated_at": datetime.now(timezone.utc).isoformat()}
        }
    )
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Produktion nicht gefunden")
    return {"message": "Log gelöscht"}

# --- PDF EXPORT ---

@api_router.get("/recipes/{recipe_id}/pdf")
async def export_recipe_pdf(recipe_id: str, target_amount: Optional[float] = None):
    recipe = await db.recipes.find_one({"id": recipe_id}, {"_id": 0})
    if not recipe:
        raise HTTPException(status_code=404, detail="Rezept nicht gefunden")
    
    buffer = BytesIO()
    doc = SimpleDocTemplate(buffer, pagesize=A4, topMargin=2*cm, bottomMargin=2*cm)
    
    styles = getSampleStyleSheet()
    styles.add(ParagraphStyle(name='TitleDE', fontName='Helvetica-Bold', fontSize=18, alignment=TA_CENTER, spaceAfter=20))
    styles.add(ParagraphStyle(name='Heading2DE', fontName='Helvetica-Bold', fontSize=14, spaceAfter=10, spaceBefore=15))
    styles.add(ParagraphStyle(name='BodyDE', fontName='Helvetica', fontSize=11, spaceAfter=6))
    
    elements = []
    
    # Titel
    elements.append(Paragraph(recipe['name'], styles['TitleDE']))
    
    if recipe.get('description'):
        elements.append(Paragraph(recipe['description'], styles['BodyDE']))
    
    elements.append(Spacer(1, 0.5*cm))
    
    # Zutaten
    elements.append(Paragraph("Zutaten", styles['Heading2DE']))
    
    # Wenn target_amount angegeben, skalieren
    ingredients = recipe.get('ingredients', [])
    display_amount = target_amount if target_amount else recipe['base_amount']
    if target_amount:
        base_ingredients = [Ingredient(**i) for i in ingredients]
        scaled = calculate_scaled_ingredients(base_ingredients, recipe['base_amount'], target_amount)
        ingredients = [i.model_dump() for i in scaled]
    
    elements.append(Paragraph(f"(für {display_amount}g {recipe.get('base_ingredient', 'Basis')})", styles['BodyDE']))
    
    # Zutaten-Tabelle
    table_data = [["Zutat", "Menge", "Einheit"]]
    for ing in ingredients:
        table_data.append([ing['name'], str(ing['amount']), ing['unit']])
    
    table = Table(table_data, colWidths=[8*cm, 3*cm, 3*cm])
    table.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, 0), colors.Color(0.48, 0.55, 0.44)),
        ('TEXTCOLOR', (0, 0), (-1, 0), colors.white),
        ('ALIGN', (0, 0), (-1, -1), 'LEFT'),
        ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
        ('FONTSIZE', (0, 0), (-1, -1), 10),
        ('BOTTOMPADDING', (0, 0), (-1, 0), 12),
        ('GRID', (0, 0), (-1, -1), 0.5, colors.grey),
    ]))
    elements.append(table)
    
    elements.append(Spacer(1, 0.5*cm))
    
    # Schritte
    elements.append(Paragraph("Zubereitungsschritte", styles['Heading2DE']))
    for step in recipe.get('steps', []):
        step_text = f"<b>{step['step_number']}.</b> {step['description']}"
        if step.get('temperature'):
            step_text += f" (Temp: {step['temperature']})"
        if step.get('humidity'):
            step_text += f" (Luftfeuchtigkeit: {step['humidity']})"
        if step.get('duration'):
            step_text += f" ({step['duration']})"
        elements.append(Paragraph(step_text, styles['BodyDE']))
    
    if recipe.get('notes'):
        elements.append(Spacer(1, 0.5*cm))
        elements.append(Paragraph("Hinweise", styles['Heading2DE']))
        elements.append(Paragraph(recipe['notes'], styles['BodyDE']))
    
    doc.build(elements)
    buffer.seek(0)
    
    filename = f"Rezept_{recipe['name'].replace(' ', '_')}.pdf"
    return StreamingResponse(
        buffer,
        media_type="application/pdf",
        headers={"Content-Disposition": f"attachment; filename={filename}"}
    )

@api_router.get("/productions/{production_id}/pdf")
async def export_production_pdf(production_id: str):
    production = await db.productions.find_one({"id": production_id}, {"_id": 0})
    if not production:
        raise HTTPException(status_code=404, detail="Produktion nicht gefunden")
    
    buffer = BytesIO()
    doc = SimpleDocTemplate(buffer, pagesize=A4, topMargin=2*cm, bottomMargin=2*cm)
    
    styles = getSampleStyleSheet()
    styles.add(ParagraphStyle(name='TitleDE', fontName='Helvetica-Bold', fontSize=18, alignment=TA_CENTER, spaceAfter=20))
    styles.add(ParagraphStyle(name='Heading2DE', fontName='Helvetica-Bold', fontSize=14, spaceAfter=10, spaceBefore=15))
    styles.add(ParagraphStyle(name='BodyDE', fontName='Helvetica', fontSize=11, spaceAfter=6))
    
    elements = []
    
    # Titel
    elements.append(Paragraph(f"Produktionsprotokoll: {production['recipe_name']}", styles['TitleDE']))
    
    # Info
    created_at = production.get('created_at')
    if isinstance(created_at, str):
        created_at = datetime.fromisoformat(created_at)
    
    elements.append(Paragraph(f"Erstellt am: {created_at.strftime('%d.%m.%Y %H:%M')}", styles['BodyDE']))
    elements.append(Paragraph(f"Zielmenge: {production['target_amount']}g", styles['BodyDE']))
    elements.append(Paragraph(f"Status: {production['status']}", styles['BodyDE']))
    
    elements.append(Spacer(1, 0.5*cm))
    
    # Zutaten
    elements.append(Paragraph("Verwendete Zutaten", styles['Heading2DE']))
    table_data = [["Zutat", "Menge", "Einheit"]]
    for ing in production.get('ingredients', []):
        table_data.append([ing['name'], str(ing['amount']), ing['unit']])
    
    table = Table(table_data, colWidths=[8*cm, 3*cm, 3*cm])
    table.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, 0), colors.Color(0.48, 0.55, 0.44)),
        ('TEXTCOLOR', (0, 0), (-1, 0), colors.white),
        ('ALIGN', (0, 0), (-1, -1), 'LEFT'),
        ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
        ('FONTSIZE', (0, 0), (-1, -1), 10),
        ('BOTTOMPADDING', (0, 0), (-1, 0), 12),
        ('GRID', (0, 0), (-1, -1), 0.5, colors.grey),
    ]))
    elements.append(table)
    
    elements.append(Spacer(1, 0.5*cm))
    
    # Protokoll-Einträge
    if production.get('log_entries'):
        elements.append(Paragraph("Protokoll-Einträge", styles['Heading2DE']))
        
        log_data = [["Schritt", "Datum", "Start", "Ende", "Temp", "Luftf.", "Status"]]
        for entry in production['log_entries']:
            log_data.append([
                f"{entry['step_number']}",
                entry.get('date', '-'),
                entry.get('start_time', '-'),
                entry.get('end_time', '-'),
                f"{entry.get('temperature', '-')}°C" if entry.get('temperature') else '-',
                f"{entry.get('humidity', '-')}%" if entry.get('humidity') else '-',
                "✓" if entry.get('completed') else "○"
            ])
        
        log_table = Table(log_data, colWidths=[1.5*cm, 2.5*cm, 2*cm, 2*cm, 2*cm, 2*cm, 1.5*cm])
        log_table.setStyle(TableStyle([
            ('BACKGROUND', (0, 0), (-1, 0), colors.Color(0.83, 0.64, 0.45)),
            ('TEXTCOLOR', (0, 0), (-1, 0), colors.white),
            ('ALIGN', (0, 0), (-1, -1), 'CENTER'),
            ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
            ('FONTSIZE', (0, 0), (-1, -1), 9),
            ('BOTTOMPADDING', (0, 0), (-1, 0), 12),
            ('GRID', (0, 0), (-1, -1), 0.5, colors.grey),
        ]))
        elements.append(log_table)
    
    if production.get('notes'):
        elements.append(Spacer(1, 0.5*cm))
        elements.append(Paragraph("Notizen", styles['Heading2DE']))
        elements.append(Paragraph(production['notes'], styles['BodyDE']))
    
    doc.build(elements)
    buffer.seek(0)
    
    filename = f"Protokoll_{production['recipe_name'].replace(' ', '_')}.pdf"
    return StreamingResponse(
        buffer,
        media_type="application/pdf",
        headers={"Content-Disposition": f"attachment; filename={filename}"}
    )

# --- REMINDERS ---

@api_router.post("/reminders", response_model=Reminder)
async def create_reminder(reminder_data: ReminderCreate):
    reminder = Reminder(**reminder_data.model_dump())
    doc = reminder.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    await db.reminders.insert_one(doc)
    return reminder

@api_router.get("/reminders")
async def get_reminders(production_id: Optional[str] = None, status: Optional[str] = None):
    query = {}
    if production_id:
        query["production_id"] = production_id
    if status:
        query["status"] = status
    
    reminders = await db.reminders.find(query, {"_id": 0}).sort("due_at", 1).to_list(100)
    for r in reminders:
        if isinstance(r.get('created_at'), str):
            r['created_at'] = datetime.fromisoformat(r['created_at'])
    return reminders

@api_router.get("/reminders/pending")
async def get_pending_reminders():
    """Get all pending reminders that are due"""
    now = datetime.now(timezone.utc).isoformat()
    reminders = await db.reminders.find(
        {"status": "pending"},
        {"_id": 0}
    ).sort("due_at", 1).to_list(100)
    
    # Mark triggered reminders
    triggered = []
    for r in reminders:
        if r.get('due_at') and r['due_at'] <= now:
            triggered.append(r)
    
    return triggered

@api_router.put("/reminders/{reminder_id}/status")
async def update_reminder_status(reminder_id: str, status: str):
    if status not in ["pending", "triggered", "dismissed"]:
        raise HTTPException(status_code=400, detail="Ungültiger Status")
    
    result = await db.reminders.update_one(
        {"id": reminder_id},
        {"$set": {"status": status}}
    )
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Erinnerung nicht gefunden")
    return {"message": "Status aktualisiert"}

@api_router.delete("/reminders/{reminder_id}")
async def delete_reminder(reminder_id: str):
    result = await db.reminders.delete_one({"id": reminder_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Erinnerung nicht gefunden")
    return {"message": "Erinnerung gelöscht"}

# --- DASHBOARD STATS ---

@api_router.get("/stats")
async def get_stats():
    recipe_count = await db.recipes.count_documents({})
    production_count = await db.productions.count_documents({})
    in_progress = await db.productions.count_documents({"status": "in_progress"})
    completed = await db.productions.count_documents({"status": "completed"})
    pending_reminders = await db.reminders.count_documents({"status": "pending"})
    
    # Letzte Produktionen
    recent_productions = await db.productions.find(
        {}, {"_id": 0}
    ).sort("created_at", -1).limit(5).to_list(5)
    
    # Anstehende Erinnerungen
    upcoming_reminders = await db.reminders.find(
        {"status": "pending"}, {"_id": 0}
    ).sort("due_at", 1).limit(5).to_list(5)
    
    return {
        "recipe_count": recipe_count,
        "production_count": production_count,
        "in_progress": in_progress,
        "completed": completed,
        "pending_reminders": pending_reminders,
        "recent_productions": recent_productions,
        "upcoming_reminders": upcoming_reminders
    }

# --- RECIPE IMPORT/EXPORT ---

@api_router.get("/recipes/export/all")
async def export_all_recipes():
    """Export all recipes as JSON"""
    recipes = await db.recipes.find({}, {"_id": 0}).to_list(1000)
    return {
        "version": "1.0",
        "exported_at": datetime.now(timezone.utc).isoformat(),
        "recipes": recipes
    }

@api_router.get("/recipes/{recipe_id}/export")
async def export_recipe(recipe_id: str):
    """Export a single recipe as JSON"""
    recipe = await db.recipes.find_one({"id": recipe_id}, {"_id": 0})
    if not recipe:
        raise HTTPException(status_code=404, detail="Rezept nicht gefunden")
    return {
        "version": "1.0",
        "exported_at": datetime.now(timezone.utc).isoformat(),
        "recipes": [recipe]
    }

@api_router.post("/recipes/import")
async def import_recipes(data: dict):
    """Import recipes from JSON"""
    if "recipes" not in data:
        raise HTTPException(status_code=400, detail="Ungültiges Format: 'recipes' fehlt")
    
    imported = 0
    skipped = 0
    
    for recipe_data in data["recipes"]:
        # Generate new ID to avoid conflicts
        recipe_data["id"] = str(uuid.uuid4())
        recipe_data["created_at"] = datetime.now(timezone.utc).isoformat()
        recipe_data["updated_at"] = datetime.now(timezone.utc).isoformat()
        
        try:
            await db.recipes.insert_one(recipe_data)
            imported += 1
        except Exception as e:
            logger.error(f"Error importing recipe: {e}")
            skipped += 1
    
    return {
        "message": f"{imported} Rezept(e) importiert, {skipped} übersprungen",
        "imported": imported,
        "skipped": skipped
    }

# --- SENSOR DATA (MQTT) ---

@api_router.post("/sensors/data")
async def add_sensor_data(data: SensorData):
    """Add sensor data (from MQTT or manual)"""
    doc = data.model_dump()
    doc['timestamp'] = doc['timestamp'].isoformat()
    await db.sensor_data.insert_one(doc)
    
    # Also update the latest sensor reading for the production
    await db.productions.update_one(
        {"id": data.production_id},
        {
            "$set": {
                "latest_temperature": data.temperature,
                "latest_humidity": data.humidity,
                "sensor_updated_at": doc['timestamp']
            }
        }
    )
    
    return data

@api_router.get("/sensors/data/{production_id}")
async def get_sensor_data(production_id: str, limit: int = 100):
    """Get sensor data history for a production"""
    data = await db.sensor_data.find(
        {"production_id": production_id},
        {"_id": 0}
    ).sort("timestamp", -1).limit(limit).to_list(limit)
    return data

@api_router.get("/mqtt/config")
async def get_mqtt_config():
    """Get MQTT configuration"""
    config = await db.settings.find_one({"type": "mqtt"}, {"_id": 0})
    if not config:
        return {
            "configured": False,
            "broker_host": "",
            "broker_port": 1883,
            "topic_temperature": "kaeserei/temperature",
            "topic_humidity": "kaeserei/humidity"
        }
    return {**config, "configured": True, "password": "***" if config.get("password") else None}

@api_router.post("/mqtt/config")
async def save_mqtt_config(config: MQTTConfig):
    """Save MQTT configuration"""
    doc = config.model_dump()
    doc["type"] = "mqtt"
    await db.settings.update_one(
        {"type": "mqtt"},
        {"$set": doc},
        upsert=True
    )
    return {"message": "MQTT-Konfiguration gespeichert"}

# =============== MQTT BACKGROUND LISTENER ===============

def on_mqtt_connect(client, userdata, flags, rc, properties=None):
    """Callback when MQTT client connects"""
    if rc == 0:
        logger.info("MQTT: Connected to broker successfully")
        # Subscribe to topics
        config = userdata.get('config', {})
        temp_topic = config.get('topic_temperature', 'kaeserei/temperature')
        humidity_topic = config.get('topic_humidity', 'kaeserei/humidity')
        client.subscribe(temp_topic)
        client.subscribe(humidity_topic)
        client.subscribe("kaeserei/+/temperature")  # Wildcard for production-specific
        client.subscribe("kaeserei/+/humidity")
        logger.info(f"MQTT: Subscribed to {temp_topic}, {humidity_topic}")
    else:
        logger.error(f"MQTT: Connection failed with code {rc}")

def on_mqtt_message(client, userdata, msg):
    """Callback when MQTT message is received"""
    try:
        topic = msg.topic
        payload = msg.payload.decode('utf-8')
        logger.info(f"MQTT: Received message on {topic}: {payload}")
        
        # Parse JSON payload
        try:
            data = json.loads(payload)
        except json.JSONDecodeError:
            # Try simple numeric value
            data = {"value": float(payload)}
        
        # Determine if temperature or humidity
        is_temperature = 'temperature' in topic.lower()
        is_humidity = 'humidity' in topic.lower()
        
        # Get production_id from payload or topic
        production_id = data.get('production_id')
        if not production_id:
            # Try to extract from topic like kaeserei/{production_id}/temperature
            parts = topic.split('/')
            if len(parts) >= 3:
                production_id = parts[1]
        
        if not production_id:
            logger.warning("MQTT: No production_id found in message")
            return
        
        # Get value
        value = data.get('value') or data.get('temperature') or data.get('humidity')
        if value is None:
            logger.warning("MQTT: No value found in message")
            return
        
        # Store data using sync MongoDB client
        from pymongo import MongoClient
        sync_client = MongoClient(mongo_url)
        sync_db = sync_client[os.environ['DB_NAME']]
        
        sensor_doc = {
            "id": str(uuid.uuid4()),
            "production_id": production_id,
            "temperature": float(value) if is_temperature else None,
            "humidity": float(value) if is_humidity else None,
            "timestamp": datetime.now(timezone.utc).isoformat(),
            "source": "mqtt"
        }
        
        sync_db.sensor_data.insert_one(sensor_doc)
        
        # Update production with latest reading
        update_field = "latest_temperature" if is_temperature else "latest_humidity"
        sync_db.productions.update_one(
            {"id": production_id},
            {"$set": {
                update_field: float(value),
                "sensor_updated_at": sensor_doc['timestamp']
            }}
        )
        
        sync_client.close()
        logger.info(f"MQTT: Stored sensor data for production {production_id}")
        
    except Exception as e:
        logger.error(f"MQTT: Error processing message: {e}")

def on_mqtt_disconnect(client, userdata, rc, properties=None):
    """Callback when MQTT client disconnects"""
    logger.warning(f"MQTT: Disconnected with code {rc}")
    if rc != 0:
        logger.info("MQTT: Unexpected disconnection, will attempt reconnect")

def mqtt_listener_thread(config):
    """Background thread for MQTT listener"""
    global mqtt_client, mqtt_running
    
    try:
        import paho.mqtt.client as paho_mqtt
        
        mqtt_client = paho_mqtt.Client(
            client_id=f"kaeserei-{uuid.uuid4().hex[:8]}",
            callback_api_version=paho_mqtt.CallbackAPIVersion.VERSION2
        )
        mqtt_client.user_data_set({'config': config})
        mqtt_client.on_connect = on_mqtt_connect
        mqtt_client.on_message = on_mqtt_message
        mqtt_client.on_disconnect = on_mqtt_disconnect
        
        # Set credentials if provided
        if config.get('username') and config.get('password'):
            mqtt_client.username_pw_set(config['username'], config['password'])
        
        # Connect
        broker_host = config.get('broker_host', 'localhost')
        broker_port = config.get('broker_port', 1883)
        
        logger.info(f"MQTT: Connecting to {broker_host}:{broker_port}")
        mqtt_client.connect(broker_host, broker_port, keepalive=60)
        
        mqtt_running = True
        mqtt_client.loop_forever()
        
    except Exception as e:
        logger.error(f"MQTT: Listener error: {e}")
        mqtt_running = False

@api_router.post("/mqtt/start")
async def start_mqtt_listener():
    """Start MQTT background listener"""
    global mqtt_thread, mqtt_running
    
    if mqtt_running:
        return {"status": "running", "message": "MQTT-Listener läuft bereits"}
    
    # Get config
    config = await db.settings.find_one({"type": "mqtt"}, {"_id": 0})
    if not config or not config.get('broker_host'):
        raise HTTPException(status_code=400, detail="MQTT nicht konfiguriert")
    
    # Start listener thread
    mqtt_thread = threading.Thread(target=mqtt_listener_thread, args=(config,), daemon=True)
    mqtt_thread.start()
    
    # Wait a bit for connection
    await asyncio.sleep(1)
    
    return {
        "status": "started",
        "message": "MQTT-Listener gestartet",
        "broker": f"{config['broker_host']}:{config.get('broker_port', 1883)}"
    }

@api_router.post("/mqtt/stop")
async def stop_mqtt_listener():
    """Stop MQTT background listener"""
    global mqtt_client, mqtt_running
    
    if not mqtt_running or not mqtt_client:
        return {"status": "stopped", "message": "MQTT-Listener war nicht aktiv"}
    
    try:
        mqtt_client.disconnect()
        mqtt_running = False
        return {"status": "stopped", "message": "MQTT-Listener gestoppt"}
    except Exception as e:
        logger.error(f"Error stopping MQTT: {e}")
        return {"status": "error", "message": str(e)}

@api_router.get("/mqtt/status")
async def get_mqtt_status():
    """Get MQTT listener status"""
    global mqtt_running
    
    config = await db.settings.find_one({"type": "mqtt"}, {"_id": 0})
    configured = bool(config and config.get('broker_host'))
    
    return {
        "configured": configured,
        "running": mqtt_running,
        "broker": f"{config['broker_host']}:{config.get('broker_port', 1883)}" if configured else None
    }


# --- PUSH NOTIFICATIONS ---

@api_router.post("/push/subscribe")
async def subscribe_push(subscription: PushSubscription):
    """Subscribe to push notifications"""
    doc = subscription.model_dump()
    doc["created_at"] = datetime.now(timezone.utc).isoformat()
    
    # Check if already subscribed
    existing = await db.push_subscriptions.find_one({"endpoint": subscription.endpoint})
    if existing:
        return {"message": "Bereits abonniert"}
    
    await db.push_subscriptions.insert_one(doc)
    return {"message": "Push-Benachrichtigungen aktiviert"}

@api_router.delete("/push/unsubscribe")
async def unsubscribe_push(endpoint: str):
    """Unsubscribe from push notifications"""
    await db.push_subscriptions.delete_one({"endpoint": endpoint})
    return {"message": "Push-Benachrichtigungen deaktiviert"}

@api_router.get("/push/vapid-key")
async def get_vapid_key():
    """Get VAPID public key for push notifications"""
    # Note: In production, generate your own VAPID keys
    # This is a placeholder - the actual key should be in .env
    vapid_key = os.environ.get('VAPID_PUBLIC_KEY', '')
    return {"publicKey": vapid_key}

# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
