from fastapi import FastAPI, APIRouter, HTTPException, Depends, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict, EmailStr
from typing import List, Optional, Dict, Any
import uuid
from datetime import datetime, timezone, timedelta
from passlib.context import CryptContext
from jose import JWTError, jwt
from emergentintegrations.llm.chat import LlmChat, UserMessage

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

app = FastAPI()
api_router = APIRouter(prefix="/api")

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
security = HTTPBearer()

JWT_SECRET_KEY = os.environ.get('JWT_SECRET_KEY', 'your-secret-key')
JWT_ALGORITHM = os.environ.get('JWT_ALGORITHM', 'HS256')
JWT_EXPIRATION_HOURS = int(os.environ.get('JWT_EXPIRATION_HOURS', 24))

EMERGENT_LLM_KEY = os.environ.get('EMERGENT_LLM_KEY')


class User(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    email: EmailStr
    name: str
    role: str
    password_hash: str
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


class UserCreate(BaseModel):
    email: EmailStr
    name: str
    password: str
    role: str


class UserLogin(BaseModel):
    email: EmailStr
    password: str


class UserResponse(BaseModel):
    id: str
    email: str
    name: str
    role: str


class TokenResponse(BaseModel):
    token: str
    user: UserResponse


class Resident(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: Optional[str] = None
    name: str
    age: int
    room_number: str
    preferences: List[str] = []
    dislikes: List[str] = []
    allergies: List[str] = []
    dietary_restrictions: List[str] = []
    medical_conditions: List[str] = []
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


class ResidentCreate(BaseModel):
    user_id: Optional[str] = None
    name: str
    age: int
    room_number: str
    preferences: List[str] = []
    dislikes: List[str] = []
    allergies: List[str] = []
    dietary_restrictions: List[str] = []
    medical_conditions: List[str] = []


class ResidentUpdate(BaseModel):
    name: Optional[str] = None
    age: Optional[int] = None
    room_number: Optional[str] = None
    preferences: Optional[List[str]] = None
    dislikes: Optional[List[str]] = None
    allergies: Optional[List[str]] = None
    dietary_restrictions: Optional[List[str]] = None
    medical_conditions: Optional[List[str]] = None


class Ingredient(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    quantity: float
    unit: str
    category: str
    min_quantity: float
    expiry_date: Optional[str] = None
    last_updated: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


class IngredientCreate(BaseModel):
    name: str
    quantity: float
    unit: str
    category: str
    min_quantity: float
    expiry_date: Optional[str] = None


class IngredientUpdate(BaseModel):
    name: Optional[str] = None
    quantity: Optional[float] = None
    unit: Optional[str] = None
    category: Optional[str] = None
    min_quantity: Optional[float] = None
    expiry_date: Optional[str] = None


class Meal(BaseModel):
    name: str
    description: str
    ingredients: List[str]
    nutritional_info: Dict[str, Any]
    preparation_time: str
    meal_type: str


class MealPlan(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    resident_id: str
    resident_name: str
    date: str
    meals: Dict[str, Meal]
    generated_by_ai: bool = True
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


class MealPlanCreate(BaseModel):
    resident_id: str
    date: str


class MealGenerationRequest(BaseModel):
    resident_ids: List[str]
    meal_type: str
    date: str


def hash_password(password: str) -> str:
    return pwd_context.hash(password)


def verify_password(plain_password: str, hashed_password: str) -> bool:
    return pwd_context.verify(plain_password, hashed_password)


def create_token(user_id: str, role: str) -> str:
    expiration = datetime.now(timezone.utc) + timedelta(hours=JWT_EXPIRATION_HOURS)
    payload = {
        "user_id": user_id,
        "role": role,
        "exp": expiration
    }
    return jwt.encode(payload, JWT_SECRET_KEY, algorithm=JWT_ALGORITHM)


def decode_token(token: str) -> dict:
    try:
        payload = jwt.decode(token, JWT_SECRET_KEY, algorithms=[JWT_ALGORITHM])
        return payload
    except JWTError:
        raise HTTPException(status_code=401, detail="Invalid token")


async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    token = credentials.credentials
    payload = decode_token(token)
    user = await db.users.find_one({"id": payload["user_id"]}, {"_id": 0})
    if not user:
        raise HTTPException(status_code=401, detail="User not found")
    return user


@api_router.post("/auth/register", response_model=TokenResponse)
async def register(user_data: UserCreate):
    existing = await db.users.find_one({"email": user_data.email}, {"_id": 0})
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    user_dict = user_data.model_dump()
    password = user_dict.pop("password")
    user_dict["password_hash"] = hash_password(password)
    
    user_obj = User(**user_dict)
    doc = user_obj.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    
    await db.users.insert_one(doc)
    
    token = create_token(user_obj.id, user_obj.role)
    user_response = UserResponse(
        id=user_obj.id,
        email=user_obj.email,
        name=user_obj.name,
        role=user_obj.role
    )
    
    return TokenResponse(token=token, user=user_response)


@api_router.post("/auth/login", response_model=TokenResponse)
async def login(login_data: UserLogin):
    user = await db.users.find_one({"email": login_data.email}, {"_id": 0})
    if not user:
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    if not verify_password(login_data.password, user["password_hash"]):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    token = create_token(user["id"], user["role"])
    user_response = UserResponse(
        id=user["id"],
        email=user["email"],
        name=user["name"],
        role=user["role"]
    )
    
    return TokenResponse(token=token, user=user_response)


@api_router.get("/auth/me", response_model=UserResponse)
async def get_me(current_user: dict = Depends(get_current_user)):
    return UserResponse(
        id=current_user["id"],
        email=current_user["email"],
        name=current_user["name"],
        role=current_user["role"]
    )


@api_router.post("/residents", response_model=Resident)
async def create_resident(resident_data: ResidentCreate, current_user: dict = Depends(get_current_user)):
    resident_obj = Resident(**resident_data.model_dump())
    doc = resident_obj.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    doc['updated_at'] = doc['updated_at'].isoformat()
    
    await db.residents.insert_one(doc)
    return resident_obj


@api_router.get("/residents", response_model=List[Resident])
async def get_residents(current_user: dict = Depends(get_current_user)):
    if current_user["role"] == "resident":
        residents = await db.residents.find({"user_id": current_user["id"]}, {"_id": 0}).to_list(1000)
    else:
        residents = await db.residents.find({}, {"_id": 0}).to_list(1000)
    
    for resident in residents:
        if isinstance(resident.get('created_at'), str):
            resident['created_at'] = datetime.fromisoformat(resident['created_at'])
        if isinstance(resident.get('updated_at'), str):
            resident['updated_at'] = datetime.fromisoformat(resident['updated_at'])
    
    return residents


@api_router.get("/residents/{resident_id}", response_model=Resident)
async def get_resident(resident_id: str, current_user: dict = Depends(get_current_user)):
    resident = await db.residents.find_one({"id": resident_id}, {"_id": 0})
    if not resident:
        raise HTTPException(status_code=404, detail="Resident not found")
    
    if isinstance(resident.get('created_at'), str):
        resident['created_at'] = datetime.fromisoformat(resident['created_at'])
    if isinstance(resident.get('updated_at'), str):
        resident['updated_at'] = datetime.fromisoformat(resident['updated_at'])
    
    return Resident(**resident)


@api_router.put("/residents/{resident_id}", response_model=Resident)
async def update_resident(resident_id: str, update_data: ResidentUpdate, current_user: dict = Depends(get_current_user)):
    resident = await db.residents.find_one({"id": resident_id}, {"_id": 0})
    if not resident:
        raise HTTPException(status_code=404, detail="Resident not found")
    
    update_dict = {k: v for k, v in update_data.model_dump().items() if v is not None}
    update_dict['updated_at'] = datetime.now(timezone.utc).isoformat()
    
    await db.residents.update_one({"id": resident_id}, {"$set": update_dict})
    
    updated_resident = await db.residents.find_one({"id": resident_id}, {"_id": 0})
    if isinstance(updated_resident.get('created_at'), str):
        updated_resident['created_at'] = datetime.fromisoformat(updated_resident['created_at'])
    if isinstance(updated_resident.get('updated_at'), str):
        updated_resident['updated_at'] = datetime.fromisoformat(updated_resident['updated_at'])
    
    return Resident(**updated_resident)


@api_router.delete("/residents/{resident_id}")
async def delete_resident(resident_id: str, current_user: dict = Depends(get_current_user)):
    if current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Only admins can delete residents")
    
    result = await db.residents.delete_one({"id": resident_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Resident not found")
    
    return {"message": "Resident deleted successfully"}


@api_router.post("/inventory", response_model=Ingredient)
async def create_ingredient(ingredient_data: IngredientCreate, current_user: dict = Depends(get_current_user)):
    ingredient_obj = Ingredient(**ingredient_data.model_dump())
    doc = ingredient_obj.model_dump()
    doc['last_updated'] = doc['last_updated'].isoformat()
    
    await db.inventory.insert_one(doc)
    return ingredient_obj


@api_router.get("/inventory", response_model=List[Ingredient])
async def get_inventory(current_user: dict = Depends(get_current_user)):
    ingredients = await db.inventory.find({}, {"_id": 0}).to_list(1000)
    
    for ingredient in ingredients:
        if isinstance(ingredient.get('last_updated'), str):
            ingredient['last_updated'] = datetime.fromisoformat(ingredient['last_updated'])
    
    return ingredients


@api_router.get("/inventory/alerts")
async def get_inventory_alerts(current_user: dict = Depends(get_current_user)):
    ingredients = await db.inventory.find({}, {"_id": 0}).to_list(1000)
    
    low_stock = []
    for ingredient in ingredients:
        if ingredient['quantity'] <= ingredient['min_quantity']:
            low_stock.append({
                "id": ingredient['id'],
                "name": ingredient['name'],
                "quantity": ingredient['quantity'],
                "unit": ingredient['unit'],
                "min_quantity": ingredient['min_quantity'],
                "severity": "critical" if ingredient['quantity'] == 0 else "warning"
            })
    
    return {"alerts": low_stock, "count": len(low_stock)}


@api_router.put("/inventory/{ingredient_id}", response_model=Ingredient)
async def update_ingredient(ingredient_id: str, update_data: IngredientUpdate, current_user: dict = Depends(get_current_user)):
    ingredient = await db.inventory.find_one({"id": ingredient_id}, {"_id": 0})
    if not ingredient:
        raise HTTPException(status_code=404, detail="Ingredient not found")
    
    update_dict = {k: v for k, v in update_data.model_dump().items() if v is not None}
    update_dict['last_updated'] = datetime.now(timezone.utc).isoformat()
    
    await db.inventory.update_one({"id": ingredient_id}, {"$set": update_dict})
    
    updated_ingredient = await db.inventory.find_one({"id": ingredient_id}, {"_id": 0})
    if isinstance(updated_ingredient.get('last_updated'), str):
        updated_ingredient['last_updated'] = datetime.fromisoformat(updated_ingredient['last_updated'])
    
    return Ingredient(**updated_ingredient)


@api_router.delete("/inventory/{ingredient_id}")
async def delete_ingredient(ingredient_id: str, current_user: dict = Depends(get_current_user)):
    result = await db.inventory.delete_one({"id": ingredient_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Ingredient not found")
    
    return {"message": "Ingredient deleted successfully"}


@api_router.post("/meals/generate")
async def generate_meals(request: MealGenerationRequest, current_user: dict = Depends(get_current_user)):
    residents_data = []
    for resident_id in request.resident_ids:
        resident = await db.residents.find_one({"id": resident_id}, {"_id": 0})
        if resident:
            residents_data.append(resident)
    
    if not residents_data:
        raise HTTPException(status_code=404, detail="No residents found")
    
    inventory = await db.inventory.find({}, {"_id": 0}).to_list(1000)
    available_ingredients = [f"{ing['name']} ({ing['quantity']} {ing['unit']})" for ing in inventory if ing['quantity'] > 0]
    
    meal_plans = []
    
    for resident in residents_data:
        prompt = f"""Generate a personalized {request.meal_type} meal for:
Name: {resident['name']}
Age: {resident['age']}
Preferences: {', '.join(resident.get('preferences', [])) or 'None specified'}
Dislikes: {', '.join(resident.get('dislikes', [])) or 'None'}
Allergies: {', '.join(resident.get('allergies', [])) or 'None'}
Dietary Restrictions: {', '.join(resident.get('dietary_restrictions', [])) or 'None'}
Medical Conditions: {', '.join(resident.get('medical_conditions', [])) or 'None'}

Available Ingredients: {', '.join(available_ingredients[:30])}

Create a healthy, balanced meal that:
1. Avoids all allergens and dislikes
2. Respects dietary restrictions
3. Uses available ingredients
4. Meets nutritional needs for their age and conditions
5. Includes foods they prefer

Respond ONLY with valid JSON in this exact format:
{{
  "name": "Meal Name",
  "description": "Brief description",
  "ingredients": ["ingredient1", "ingredient2", "ingredient3"],
  "nutritional_info": {{"calories": 500, "protein": "25g", "carbs": "60g", "fat": "15g"}},
  "preparation_time": "30 minutes",
  "meal_type": "{request.meal_type}"
}}"""

        try:
            chat = LlmChat(
                api_key=EMERGENT_LLM_KEY,
                session_id=f"meal_gen_{resident['id']}_{request.date}",
                system_message="You are a professional nutritionist creating personalized, safe meals. Always respond with valid JSON only."
            )
            chat.with_model("anthropic", "claude-sonnet-4-5-20250929")
            
            user_message = UserMessage(text=prompt)
            response = await chat.send_message(user_message)
            
            import json
            response_text = response.strip()
            if response_text.startswith("```json"):
                response_text = response_text[7:]
            if response_text.startswith("```"):
                response_text = response_text[3:]
            if response_text.endswith("```"):
                response_text = response_text[:-3]
            response_text = response_text.strip()
            
            meal_data = json.loads(response_text)
            meal = Meal(**meal_data)
            
            meal_plan = MealPlan(
                resident_id=resident['id'],
                resident_name=resident['name'],
                date=request.date,
                meals={request.meal_type: meal}
            )
            
            doc = meal_plan.model_dump()
            doc['created_at'] = doc['created_at'].isoformat()
            await db.meal_plans.insert_one(doc)
            
            meal_plans.append(meal_plan)
            
        except Exception as e:
            logging.error(f"Error generating meal for {resident['name']}: {str(e)}")
            continue
    
    return {"meal_plans": meal_plans, "count": len(meal_plans)}


@api_router.get("/meal-plans")
async def get_meal_plans(date: Optional[str] = None, resident_id: Optional[str] = None, current_user: dict = Depends(get_current_user)):
    query = {}
    if date:
        query["date"] = date
    if resident_id:
        query["resident_id"] = resident_id
    elif current_user["role"] == "resident":
        resident = await db.residents.find_one({"user_id": current_user["id"]}, {"_id": 0})
        if resident:
            query["resident_id"] = resident["id"]
    
    meal_plans = await db.meal_plans.find(query, {"_id": 0}).to_list(1000)
    
    for plan in meal_plans:
        if isinstance(plan.get('created_at'), str):
            plan['created_at'] = datetime.fromisoformat(plan['created_at'])
    
    return meal_plans


@api_router.get("/dashboard/stats")
async def get_dashboard_stats(current_user: dict = Depends(get_current_user)):
    residents_count = await db.residents.count_documents({})
    inventory_count = await db.inventory.count_documents({})
    
    low_stock_count = await db.inventory.count_documents({
        "$expr": {"$lte": ["$quantity", "$min_quantity"]}
    })
    
    today = datetime.now(timezone.utc).strftime("%Y-%m-%d")
    meal_plans_today = await db.meal_plans.count_documents({"date": today})
    
    return {
        "residents": residents_count,
        "inventory_items": inventory_count,
        "low_stock_alerts": low_stock_count,
        "meal_plans_today": meal_plans_today
    }


app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
