import React, { useState, useCallback, useRef } from 'react';
import { Upload, Camera, Utensils, Star, Clock, Users, ChefHat, ChevronDown, ChevronUp, Video, X } from 'lucide-react';

const RecipeGenerator = () => {
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [dietaryFilter, setDietaryFilter] = useState('none');
  const [loading, setLoading] = useState(false);
  const [detectedIngredients, setDetectedIngredients] = useState([]);
  const [recipes, setRecipes] = useState([]);
  const [savedRecipes, setSavedRecipes] = useState([]);
  const [error, setError] = useState(null);
  const [expandedRecipes, setExpandedRecipes] = useState({});
  const [showCamera, setShowCamera] = useState(false);
  const [isCameraActive, setIsCameraActive] = useState(false);
  const videoRef = useRef(null);
  const canvasRef = useRef(null);

  // Toggle recipe expansion
  const toggleRecipeExpansion = (recipeId) => {
    setExpandedRecipes(prev => ({
      ...prev,
      [recipeId]: !prev[recipeId]
    }));
  };

  // Camera functions
  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ 
        video: { facingMode: 'environment' } // Use back camera if available
      });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        setIsCameraActive(true);
        setShowCamera(true);
      }
    } catch (error) {
      console.error('Error accessing camera:', error);
      alert('Unable to access camera. Please make sure you have granted camera permissions.');
    }
  };

  const stopCamera = () => {
    if (videoRef.current && videoRef.current.srcObject) {
      const tracks = videoRef.current.srcObject.getTracks();
      tracks.forEach(track => track.stop());
      videoRef.current.srcObject = null;
    }
    setIsCameraActive(false);
    setShowCamera(false);
  };

  const capturePhoto = () => {
    if (videoRef.current && canvasRef.current) {
      const canvas = canvasRef.current;
      const video = videoRef.current;
      
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      
      const ctx = canvas.getContext('2d');
      ctx.drawImage(video, 0, 0);
      
      // Convert to blob and create file
      canvas.toBlob((blob) => {
        const file = new File([blob], 'camera-capture.jpg', { type: 'image/jpeg' });
        setSelectedFile(file);
        const url = URL.createObjectURL(file);
        setPreviewUrl(url);
        setError(null);
        stopCamera();
      }, 'image/jpeg', 0.9);
    }
  };

  // Handle file drop
  const onDrop = useCallback((acceptedFiles) => {
    const file = acceptedFiles[0];
    if (file && file.type.startsWith('image/')) {
      setSelectedFile(file);
      const url = URL.createObjectURL(file);
      setPreviewUrl(url);
      setError(null);
    }
  }, []);

  // Handle file input change
  const handleFileChange = (event) => {
    const file = event.target.files[0];
    if (file) {
      setSelectedFile(file);
      const url = URL.createObjectURL(file);
      setPreviewUrl(url);
      setError(null);
    }
  };

  // Mock API call for ingredient detection (fallback)
  const mockIngredientDetection = () => {
    const commonIngredients = [
      { name: 'tomato', confidence: 0.92 },
      { name: 'cheese', confidence: 0.87 },
      { name: 'bread', confidence: 0.95 },
      { name: 'lettuce', confidence: 0.78 },
      { name: 'onion', confidence: 0.84 },
      { name: 'egg', confidence: 0.91 },
      { name: 'milk', confidence: 0.88 },
      { name: 'potato', confidence: 0.85 },
      { name: 'carrot', confidence: 0.79 },
      { name: 'chicken', confidence: 0.93 }
    ];
    
    const selectedIngredients = commonIngredients
      .sort(() => 0.5 - Math.random())
      .slice(0, Math.floor(Math.random() * 4) + 3);
    
    return selectedIngredients;
  };

  // Mock recipe generation (fallback)
  const mockRecipeGeneration = (ingredients, dietary) => {
    const ingredientNames = ingredients.map(ing => ing.name);
    
    const recipes = [
      {
        id: 1,
        title: "Caprese Grilled Cheese",
        description: "A gourmet twist on classic grilled cheese with fresh tomatoes and melted cheese",
        ingredients: ingredientNames.filter(ing => ['cheese', 'tomato', 'bread'].includes(ing)),
        instructions: [
          "Heat oil in a large pan over medium heat",
          "Slice tomatoes into thick rounds and season with salt",
          "Butter one side of each bread slice generously",
          "Layer cheese and tomato between bread slices",
          "Grill in pan until golden brown and cheese melts completely",
          "Flip carefully and cook other side until crispy",
          "Let cool for 1-2 minutes before cutting",
          "Serve hot with a side salad or soup"
        ],
        cookTime: "15 min",
        servings: 2
      },
      {
        id: 2,
        title: "Fresh Garden Salad",
        description: "Crisp lettuce and vegetables with a simple vinaigrette",
        ingredients: ingredientNames.filter(ing => ['lettuce', 'tomato', 'onion', 'carrot'].includes(ing)),
        instructions: [
          "Wash and chop lettuce into bite-sized pieces",
          "Dice tomatoes and thinly slice onions",
          "Julienne carrots into thin strips",
          "Combine all vegetables in a large bowl",
          "Drizzle with olive oil and vinegar",
          "Season with salt and pepper to taste",
          "Toss gently to coat evenly",
          "Let sit for 5 minutes before serving to allow flavors to meld"
        ],
        cookTime: "10 min",
        servings: 4
      },
      {
        id: 3,
        title: "Scrambled Egg Toast",
        description: "Fluffy scrambled eggs served on toasted bread",
        ingredients: ingredientNames.filter(ing => ['egg', 'bread', 'milk', 'cheese'].includes(ing)),
        instructions: [
          "Toast bread slices until golden brown",
          "Crack eggs into a bowl and whisk with a splash of milk",
          "Heat butter in a non-stick pan over low heat",
          "Pour in eggs and let sit for 30 seconds",
          "Gently stir eggs with a spatula, creating soft curds",
          "Continue cooking while stirring gently until just set",
          "Season with salt and pepper",
          "Serve eggs over toasted bread and garnish with cheese"
        ],
        cookTime: "8 min",
        servings: 2
      },
      {
        id: 4,
        title: "Simple Stir Fry",
        description: "Quick and healthy stir fry with available ingredients",
        ingredients: ingredientNames.filter(ing => ['potato', 'onion', 'carrot', 'chicken'].includes(ing)),
        instructions: [
          "Heat oil in a large pan or wok over high heat",
          "Add chopped onions and cook for 2 minutes until fragrant",
          "Add diced potatoes and cook for 5 minutes, stirring frequently",
          "Add carrots and continue stir frying for 3-4 minutes",
          "If using chicken, add it now and cook until done",
          "Season with soy sauce, salt, and pepper",
          "Add a splash of water if needed to prevent sticking",
          "Cook for final 2-3 minutes until all vegetables are tender",
          "Garnish with fresh herbs if available",
          "Serve immediately over rice or noodles"
        ],
        cookTime: "15 min",
        servings: 2
      },
      {
        id: 5,
        title: "Creamy Potato Soup",
        description: "Comfort food at its finest with creamy, hearty potato soup",
        ingredients: ingredientNames.filter(ing => ['potato', 'onion', 'milk', 'cheese'].includes(ing)),
        instructions: [
          "Peel and dice potatoes into small cubes",
          "Sauté chopped onions in butter until translucent",
          "Add potatoes and enough water to cover",
          "Bring to boil and simmer for 15-20 minutes until tender",
          "Mash some potatoes for texture, leaving some chunks",
          "Gradually add milk while stirring",
          "Season with salt, pepper, and herbs",
          "Simmer for 5 more minutes until creamy",
          "Top with cheese and serve hot"
        ],
        cookTime: "25 min",
        servings: 4
      }
    ];

    return recipes.filter(recipe => recipe.ingredients.length > 0);
  };

  // Process the uploaded image
  const processImage = async () => {
    if (!selectedFile) return;

    setLoading(true);
    setError(null);
    
    try {
      // Create form data
      const formData = new FormData();
      formData.append('file', selectedFile);
      formData.append('dietary_filter', dietaryFilter);

      // Make API call to backend
      const response = await fetch('http://localhost:8000/generate-recipes', {
        method: 'POST',
        body: formData,
      });

      if (response.ok) {
        const data = await response.json();
        setDetectedIngredients(data.detected_ingredients || []);
        setRecipes(data.recipes || []);
      } else {
        throw new Error(`API Error: ${response.status} ${response.statusText}`);
      }
      
    } catch (error) {
      console.error('Error processing image:', error);
      setError(`Failed to connect to backend: ${error.message}`);
      
      // Fallback to mock data for demo
      const ingredients = mockIngredientDetection();
      setDetectedIngredients(ingredients);
      const generatedRecipes = mockRecipeGeneration(ingredients, dietaryFilter);
      setRecipes(generatedRecipes);
    } finally {
      setLoading(false);
    }
  };

  // Test backend connection
  const testBackend = async () => {
    try {
      const response = await fetch('http://localhost:8000/health');
      if (response.ok) {
        const data = await response.json();
        alert(`Backend is running! Status: ${data.status}`);
      } else {
        alert('Backend is not responding properly');
      }
    } catch (error) {
      alert('Cannot connect to backend. Make sure it\'s running on port 8000');
    }
  };

  // Save recipe to favorites (using memory instead of localStorage)
  const saveRecipe = (recipe) => {
    const updatedSaved = [...savedRecipes, recipe];
    setSavedRecipes(updatedSaved);
  };

  // Check if recipe is already saved
  const isRecipeSaved = (recipeId) => {
    return savedRecipes.some(recipe => recipe.id === recipeId);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-orange-50 to-red-50">
      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="flex justify-center items-center gap-3 mb-4">
            <ChefHat className="w-10 h-10 text-orange-600" />
            <h1 className="text-4xl font-bold text-gray-800">AI Recipe Generator</h1>
          </div>
          <p className="text-gray-600 text-lg">Upload a photo of your fridge and discover delicious recipes!</p>
          
          {/* Test Backend Button */}
          <button
            onClick={testBackend}
            className="mt-4 px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600 transition-colors"
          >
            Test Backend Connection
          </button>
        </div>

        {/* Error Message */}
        {error && (
          <div className="max-w-2xl mx-auto mb-4 p-4 bg-red-100 border border-red-400 text-red-700 rounded">
            <strong>Error:</strong> {error}
            <p className="text-sm mt-2">Using demo data instead. Make sure your backend is running on http://localhost:8000</p>
          </div>
        )}

        {/* Upload Section */}
        <div className="max-w-2xl mx-auto mb-8">
          <div className="bg-white rounded-xl shadow-lg p-6">
            <h2 className="text-2xl font-semibold mb-4 text-gray-800">Upload Your Fridge Photo</h2>
            
            {/* Dietary Filter */}
            <div className="mb-6">
              <label className="block text-sm font-medium text-gray-700 mb-2">Dietary Preferences</label>
              <select 
                value={dietaryFilter} 
                onChange={(e) => setDietaryFilter(e.target.value)}
                className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-orange-500"
              >
                <option value="none">No Preference</option>
                <option value="vegetarian">Vegetarian</option>
                <option value="vegan">Vegan</option>
                <option value="keto">Keto</option>
              </select>
            </div>

            {/* File Upload */}
            <div className="mb-6">
              <div className="flex gap-3 mb-4">
                <div className="flex-1">
                  <div className="relative border-2 border-dashed border-gray-300 rounded-lg p-8 text-center hover:border-orange-400 transition-colors">
                    {previewUrl ? (
                      <div className="space-y-4">
                        <img src={previewUrl} alt="Preview" className="max-h-64 mx-auto rounded-lg shadow-md" />
                        <p className="text-sm text-gray-600">{selectedFile?.name}</p>
                      </div>
                    ) : (
                      <div className="space-y-4">
                        <Upload className="w-16 h-16 text-gray-400 mx-auto" />
                        <div>
                          <p className="text-lg font-medium text-gray-700">Drop your image here, or click to browse</p>
                          <p className="text-sm text-gray-500">PNG, JPG up to 10MB</p>
                        </div>
                      </div>
                    )}
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleFileChange}
                      className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                    />
                  </div>
                </div>
                
                {/* Camera Button */}
                <div className="flex flex-col gap-2">
                  <button
                    onClick={startCamera}
                    className="bg-blue-600 text-white p-4 rounded-lg hover:bg-blue-700 transition-colors flex flex-col items-center justify-center min-h-[120px] min-w-[120px]"
                  >
                    <Camera className="w-8 h-8 mb-2" />
                    <span className="text-sm font-medium">Take Photo</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Process Button */}
            <button
              onClick={processImage}
              disabled={!selectedFile || loading}
              className="w-full bg-orange-600 text-white py-3 px-6 rounded-lg hover:bg-orange-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-2"
            >
              {loading ? (
                <>
                  <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                  Analyzing Your Fridge...
                </>
              ) : (
                <>
                  <Utensils className="w-5 h-5" />
                  Generate Recipes
                </>
              )}
            </button>
          </div>
        </div>

        {/* Results Section */}
        {detectedIngredients.length > 0 && (
          <div className="max-w-6xl mx-auto space-y-8">
            {/* Detected Ingredients */}
            <div className="bg-white rounded-xl shadow-lg p-6">
              <h3 className="text-xl font-semibold mb-4 text-gray-800">Detected Ingredients</h3>
              <div className="flex flex-wrap gap-3">
                {detectedIngredients.map((ingredient, index) => (
                  <div key={index} className="bg-green-100 text-green-800 px-3 py-2 rounded-full text-sm font-medium">
                    {ingredient.name} ({Math.round(ingredient.confidence * 100)}%)
                  </div>
                ))}
              </div>
            </div>

            {/* Generated Recipes */}
            <div className="bg-white rounded-xl shadow-lg p-6">
              <h3 className="text-xl font-semibold mb-6 text-gray-800">Recipe Suggestions</h3>
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                {recipes.map((recipe) => {
                  const isExpanded = expandedRecipes[recipe.id];
                  return (
                    <div key={recipe.id} className="border border-gray-200 rounded-lg p-5 hover:shadow-md transition-shadow">
                      <div className="flex justify-between items-start mb-3">
                        <h4 className="text-lg font-semibold text-gray-800">{recipe.title}</h4>
                        <button
                          onClick={() => saveRecipe(recipe)}
                          disabled={isRecipeSaved(recipe.id)}
                          className={`p-2 rounded-full transition-colors ${
                            isRecipeSaved(recipe.id) 
                              ? 'bg-yellow-100 text-yellow-600' 
                              : 'bg-gray-100 text-gray-600 hover:bg-yellow-100 hover:text-yellow-600'
                          }`}
                        >
                          <Star className="w-4 h-4" />
                        </button>
                      </div>
                      
                      <p className="text-gray-600 text-sm mb-4">{recipe.description}</p>
                      
                      <div className="flex items-center gap-4 mb-4 text-sm text-gray-500">
                        <div className="flex items-center gap-1">
                          <Clock className="w-4 h-4" />
                          {recipe.cookTime}
                        </div>
                        <div className="flex items-center gap-1">
                          <Users className="w-4 h-4" />
                          {recipe.servings} servings
                        </div>
                      </div>

                      <div className="mb-4">
                        <h5 className="font-medium text-gray-800 mb-2">Ingredients:</h5>
                        <div className="flex flex-wrap gap-1">
                          {recipe.ingredients?.map((ingredient, index) => (
                            <span key={index} className="bg-orange-100 text-orange-800 px-2 py-1 rounded text-xs">
                              {ingredient}
                            </span>
                          ))}
                        </div>
                      </div>

                      <div>
                        <h5 className="font-medium text-gray-800 mb-2">Instructions:</h5>
                        <ol className="text-sm text-gray-600 space-y-1">
                          {recipe.instructions?.slice(0, isExpanded ? recipe.instructions.length : 3).map((step, index) => (
                            <li key={index} className="flex">
                              <span className="font-medium mr-2">{index + 1}.</span>
                              <span>{step}</span>
                            </li>
                          ))}
                        </ol>
                        
                        {recipe.instructions?.length > 3 && (
                          <button
                            onClick={() => toggleRecipeExpansion(recipe.id)}
                            className="mt-3 flex items-center gap-2 text-orange-600 hover:text-orange-700 font-medium text-sm transition-colors"
                          >
                            {isExpanded ? (
                              <>
                                <ChevronUp className="w-4 h-4" />
                                Show Less
                              </>
                            ) : (
                              <>
                                <ChevronDown className="w-4 h-4" />
                                + {recipe.instructions.length - 3} more steps
                              </>
                            )}
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Saved Recipes Counter */}
            {savedRecipes.length > 0 && (
              <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-4 text-center">
                <p className="text-yellow-800">
                  <Star className="w-5 h-5 inline mr-2" />
                  You have {savedRecipes.length} saved recipe{savedRecipes.length !== 1 ? 's' : ''}!
                </p>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Camera Modal */}
      {showCamera && (
        <div className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl p-6 max-w-lg w-full mx-4">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-xl font-semibold text-gray-800">Take a Photo</h3>
              <button
                onClick={stopCamera}
                className="p-2 hover:bg-gray-100 rounded-full transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <div className="space-y-4">
              <div className="relative bg-gray-900 rounded-lg overflow-hidden">
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  className="w-full h-64 object-cover"
                />
                <canvas
                  ref={canvasRef}
                  className="hidden"
                />
              </div>
              
              <div className="flex gap-3">
                <button
                  onClick={capturePhoto}
                  disabled={!isCameraActive}
                  className="flex-1 bg-orange-600 text-white py-3 px-6 rounded-lg hover:bg-orange-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-2"
                >
                  <Camera className="w-5 h-5" />
                  Capture Photo
                </button>
                <button
                  onClick={stopCamera}
                  className="px-6 py-3 bg-gray-500 text-white rounded-lg hover:bg-gray-600 transition-colors"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default RecipeGenerator;
