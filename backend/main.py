from fastapi import FastAPI, UploadFile, File, Form, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from PIL import Image
import io
import torch
import requests
import json
from typing import List, Optional
import logging
from pydantic import BaseModel
import random

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

app = FastAPI(title="AI Recipe Generator API", version="1.0.0")

# CORS middleware for frontend communication
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://127.0.0.1:3000"],  # Specific origins for development
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Global variables for models
yolo_model = None
ollama_url = "http://localhost:11434/api/generate"
llama_model_name = "gpt-oss-20b"  # Using GPT-OSS 20B model

# Pydantic models
class DetectedIngredient(BaseModel):
    name: str
    confidence: float

class Recipe(BaseModel):
    id: int
    title: str
    description: str
    ingredients: List[str]
    instructions: List[str]
    cookTime: str  # Changed to match frontend expectation
    servings: int

class RecipeResponse(BaseModel):
    detected_ingredients: List[DetectedIngredient]
    recipes: List[Recipe]

@app.on_event("startup")
async def load_models():
    """Load YOLOv8 model on startup"""
    global yolo_model
    try:
        # Try to import and load YOLO with better error handling
        from ultralytics import YOLO
        yolo_model = YOLO('yolov8n.pt')
        logger.info("YOLOv8 model loaded successfully")
    except ImportError:
        logger.warning("Ultralytics not installed. Install with: pip install ultralytics")
        yolo_model = None
    except Exception as e:
        logger.error(f"Failed to load YOLOv8 model: {e}")
        logger.info("Using mock ingredient detection instead")
        yolo_model = None

def detect_ingredients_from_image(image: Image.Image) -> List[DetectedIngredient]:
    """Detect ingredients in the uploaded image"""
    if yolo_model is None:
        return mock_ingredient_detection()
    
    try:
        # Run YOLO inference
        results = yolo_model(image)
        detected_ingredients = []
        
        # Process results (this is a simplified version)
        # In a real implementation, you'd need proper food class mapping
        for result in results:
            if hasattr(result, 'boxes') and result.boxes is not None:
                for box in result.boxes:
                    # This is a placeholder - you'd need proper food detection
                    pass
        
        # For now, return mock data even with YOLO loaded
        return mock_ingredient_detection()
        
    except Exception as e:
        logger.error(f"Error in YOLO detection: {e}")
        return mock_ingredient_detection()

def mock_ingredient_detection() -> List[DetectedIngredient]:
    """Mock ingredient detection for testing"""
    all_ingredients = [
        DetectedIngredient(name="tomato", confidence=0.92),
        DetectedIngredient(name="cheese", confidence=0.87),
        DetectedIngredient(name="bread", confidence=0.95),
        DetectedIngredient(name="lettuce", confidence=0.78),
        DetectedIngredient(name="onion", confidence=0.84),
        DetectedIngredient(name="egg", confidence=0.91),
        DetectedIngredient(name="milk", confidence=0.88),
        DetectedIngredient(name="chicken", confidence=0.85),
        DetectedIngredient(name="carrot", confidence=0.82),
        DetectedIngredient(name="potato", confidence=0.89)
    ]
    # Return 3-6 random ingredients
    num_ingredients = random.randint(3, 6)
    return random.sample(all_ingredients, k=num_ingredients)

async def generate_recipes_with_ollama(ingredients: List[str], dietary_filter: str) -> List[Recipe]:
    """Generate recipes using GPT-OSS 20B model via Ollama"""
    try:
        ingredients_str = ", ".join(ingredients)
        dietary_text = f"The user has {dietary_filter} dietary preferences. " if dietary_filter != "none" else ""
        
        # Optimized prompt for GPT-OSS 20B
        prompt = f"""You are a professional chef AI assistant. Generate 3 unique and creative recipes using the available ingredients.

Available Ingredients: {ingredients_str}
{dietary_text}

Requirements:
- Use primarily the available ingredients
- You may include common pantry items (salt, pepper, oil, garlic, herbs, spices)
- Each recipe should be different and appealing
- Provide clear, step-by-step instructions

Please respond ONLY with a JSON object in this exact format:
{{
  "recipes": [
    {{
      "id": 1,
      "title": "Recipe Name Here",
      "description": "Brief appetizing description in one sentence",
      "ingredients": ["ingredient1", "ingredient2", "ingredient3"],
      "instructions": ["Step 1 description", "Step 2 description", "Step 3 description", "Step 4 description", "Step 5 description"],
      "cookTime": "X min",
      "servings": 2
    }},
    {{
      "id": 2,
      "title": "Another Recipe Name",
      "description": "Another brief description",
      "ingredients": ["ingredient1", "ingredient2"],
      "instructions": ["Step 1", "Step 2", "Step 3"],
      "cookTime": "Y min", 
      "servings": 3
    }},
    {{
      "id": 3,
      "title": "Third Recipe Name",
      "description": "Third brief description",
      "ingredients": ["ingredient1", "ingredient2"],
      "instructions": ["Step 1", "Step 2", "Step 3"],
      "cookTime": "Z min",
      "servings": 2
    }}
  ]
}}

Return only the JSON, no other text or explanations."""

        payload = {
            "model": llama_model_name,
            "prompt": prompt,
            "stream": False,
            "options": {
                "temperature": 0.8,
                "top_k": 50,
                "top_p": 0.95,
                "repeat_penalty": 1.15,
                "num_predict": 2500,
                "num_ctx": 4096,
                "stop": ["Human:", "User:", "Assistant:", "###", "---"]
            }
        }
        
        response = requests.post(ollama_url, json=payload, timeout=120)
        
        if response.status_code == 200:
            result = response.json()
            response_text = result.get("response", "").strip()
            
            logger.info(f"GPT-OSS 20B raw response: {response_text[:200]}...")
            
            # Clean the response - GPT-OSS 20B might add extra text
            try:
                # Remove any markdown formatting
                if "```json" in response_text:
                    response_text = response_text.split("```json")[1].split("```")[0].strip()
                elif "```" in response_text:
                    response_text = response_text.split("```")[1].split("```")[0].strip()
                
                # Find the JSON object in the response
                start_idx = response_text.find("{")
                end_idx = response_text.rfind("}") + 1
                
                if start_idx != -1 and end_idx > start_idx:
                    json_str = response_text[start_idx:end_idx]
                    recipe_data = json.loads(json_str)
                    
                    recipes = []
                    for i, recipe_dict in enumerate(recipe_data.get("recipes", [])[:3]):
                        # Ensure all required fields are present
                        recipe = Recipe(
                            id=recipe_dict.get("id", i + 1),
                            title=recipe_dict.get("title", f"Recipe {i+1}").strip(),
                            description=recipe_dict.get("description", "A delicious recipe using your ingredients").strip(),
                            ingredients=recipe_dict.get("ingredients", ingredients[:3]),
                            instructions=recipe_dict.get("instructions", [
                                "Prepare your ingredients",
                                "Follow cooking method",
                                "Season to taste",
                                "Serve and enjoy"
                            ]),
                            cookTime=recipe_dict.get("cookTime", "20 min"),
                            servings=max(1, recipe_dict.get("servings", 2))
                        )
                        recipes.append(recipe)
                    
                    if recipes:
                        logger.info(f"Successfully generated {len(recipes)} recipes with GPT-OSS 20B")
                        return recipes
                    else:
                        logger.warning("GPT-OSS 20B returned no valid recipes")
                        
                else:
                    logger.warning("No valid JSON structure found in GPT-OSS 20B response")
                    
            except json.JSONDecodeError as e:
                logger.warning(f"Failed to parse JSON from GPT-OSS 20B: {e}")
                logger.debug(f"Attempted to parse: {response_text}")
        else:
            logger.error(f"GPT-OSS 20B request failed with status {response.status_code}: {response.text}")
    
    except requests.exceptions.Timeout:
        logger.error("Timeout waiting for GPT-OSS 20B response (120s)")
    except requests.exceptions.ConnectionError:
        logger.error("Failed to connect to Ollama service - is it running with GPT-OSS 20B model loaded?")
    except Exception as e:
        logger.error(f"Unexpected error with GPT-OSS 20B: {e}")
    
    # Fallback to mock recipes if GPT-OSS 20B fails
    logger.info("Using fallback recipe generation")
    return generate_fallback_recipes(ingredients, dietary_filter)

def generate_fallback_recipes(ingredients: List[str], dietary_filter: str) -> List[Recipe]:
    """Generate fallback recipes when Ollama is not available"""
    base_recipes = [
        {
            "title": "Simple Stir Fry",
            "description": "Quick and healthy stir fry with available ingredients",
            "base_ingredients": ["onion", "carrot", "potato"],
            "instructions": [
                "Heat oil in a large pan",
                "Add chopped onions and cook for 2 minutes",
                "Add other vegetables and stir fry for 5-8 minutes",
                "Season with salt and pepper",
                "Serve hot"
            ],
            "cookTime": "15 min",
            "servings": 2
        },
        {
            "title": "Garden Salad",
            "description": "Fresh salad with crisp vegetables",
            "base_ingredients": ["lettuce", "tomato", "onion"],
            "instructions": [
                "Wash and chop all vegetables",
                "Combine in a large bowl",
                "Add olive oil and vinegar",
                "Season with salt and pepper",
                "Toss and serve"
            ],
            "cookTime": "10 min",
            "servings": 4
        },
        {
            "title": "Grilled Cheese Sandwich",
            "description": "Classic comfort food sandwich",
            "base_ingredients": ["bread", "cheese"],
            "instructions": [
                "Butter one side of each bread slice",
                "Place cheese between unbuttered sides",
                "Heat pan over medium heat",
                "Cook sandwich until golden brown",
                "Flip and cook other side"
            ],
            "cookTime": "8 min",
            "servings": 1
        }
    ]
    
    # Filter and adapt recipes based on available ingredients
    suitable_recipes = []
    for i, recipe_template in enumerate(base_recipes):
        # Check if we have at least one of the base ingredients
        available_base = [ing for ing in recipe_template["base_ingredients"] if ing in ingredients]
        if available_base or len(ingredients) >= 2:  # Use recipe if we have base ingredients or enough ingredients
            # Use available ingredients that match, or all available if few base matches
            recipe_ingredients = available_base if available_base else ingredients[:3]
            
            # Apply dietary filter
            if dietary_filter == "vegan" and any(ing in ["cheese", "egg", "milk", "chicken"] for ing in recipe_ingredients):
                continue
            elif dietary_filter == "keto" and any(ing in ["bread", "potato"] for ing in recipe_ingredients):
                continue
                
            recipe = Recipe(
                id=i + 1,
                title=recipe_template["title"],
                description=recipe_template["description"],
                ingredients=recipe_ingredients,
                instructions=recipe_template["instructions"],
                cookTime=recipe_template["cookTime"],
                servings=recipe_template["servings"]
            )
            suitable_recipes.append(recipe)
    
    return suitable_recipes[:3]

@app.get("/")
async def root():
    return {"message": "AI Recipe Generator API is running", "version": "1.0.0"}

@app.get("/health")
async def health_check():
    """Health check endpoint with GPT-OSS 20B status"""
    ollama_available = False
    gpt_oss_available = False
    
    try:
        # Check if Ollama is running
        response = requests.get("http://localhost:11434/api/tags", timeout=5)
        if response.status_code == 200:
            ollama_available = True
            # Check if GPT-OSS 20B model is available
            models = response.json()
            model_names = [model.get("name", "") for model in models.get("models", [])]
            gpt_oss_available = any("gpt-oss-20b" in name.lower() for name in model_names)
    except Exception as e:
        logger.debug(f"Ollama health check failed: {e}")
    
    return {
        "status": "healthy",
        "yolo_model_loaded": yolo_model is not None,
        "ollama_available": ollama_available,
        "gpt_oss_20b_available": gpt_oss_available,
        "model_name": llama_model_name
    }

@app.post("/generate-recipes")
async def generate_recipes(
    file: UploadFile = File(...),
    dietary_filter: str = Form(default="none")
):
    """Main endpoint to process image and generate recipes"""
    
    # Validate file type
    if not file.content_type or not file.content_type.startswith('image/'):
        raise HTTPException(status_code=400, detail="File must be an image")
    
    try:
        # Read and process image
        image_data = await file.read()
        image = Image.open(io.BytesIO(image_data))
        
        # Convert to RGB if necessary
        if image.mode != 'RGB':
            image = image.convert('RGB')
        
        # Detect ingredients
        detected_ingredients = detect_ingredients_from_image(image)
        
        if not detected_ingredients:
            detected_ingredients = mock_ingredient_detection()
        
        # Generate recipes
        ingredient_names = [ing.name for ing in detected_ingredients]
        recipes = await generate_recipes_with_ollama(ingredient_names, dietary_filter)
        
        return {
            "detected_ingredients": detected_ingredients,
            "recipes": recipes
        }
        
    except Exception as e:
        logger.error(f"Error processing request: {e}")
        raise HTTPException(status_code=500, detail=f"Internal server error: {str(e)}")

@app.post("/mock-generate-recipes")
async def mock_generate_recipes(dietary_filter: str = Form(default="none")):
    """Mock endpoint for testing without image upload"""
    detected_ingredients = mock_ingredient_detection()
    ingredient_names = [ing.name for ing in detected_ingredients]
    recipes = generate_fallback_recipes(ingredient_names, dietary_filter)
    
    return {
        "detected_ingredients": detected_ingredients,
        "recipes": recipes
    }

# Add the endpoint that your frontend is trying to call
@app.post("/predict_base64")
async def predict_base64():
    """Deprecated endpoint - redirects to new endpoint"""
    raise HTTPException(status_code=404, detail="This endpoint is deprecated. Use /generate-recipes instead.")

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000, reload=True)
