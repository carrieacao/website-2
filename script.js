// API Configuration
const API_KEY = 'a3657c766d5346499d0c0fc0c1aec2cb'; // Get free API key from https://spoonacular.com/food-api
const BASE_URL = 'https://api.spoonacular.com/recipes';

// State
let currentRecipes = [];
let selectedRecipe = null;

// DOM Elements
const searchInput = document.getElementById('searchInput');
const searchBtn = document.getElementById('searchBtn');
const dietFilter = document.getElementById('dietFilter');
const mealFilter = document.getElementById('mealFilter');
const sortFilter = document.getElementById('sortFilter');
const recipesContainer = document.getElementById('recipesContainer');
const errorMessage = document.getElementById('errorMessage');
const loadingMessage = document.getElementById('loadingMessage');
const modal = document.getElementById('recipeModal');
const recipeDetails = document.getElementById('recipeDetails');

// Event Listeners
searchBtn.addEventListener('click', searchRecipes);
searchInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') searchRecipes();
});

dietFilter.addEventListener('change', applyFiltersAndSort);
mealFilter.addEventListener('change', applyFiltersAndSort);
sortFilter.addEventListener('change', applyFiltersAndSort);

// Close modal with event delegation on the modal itself
modal.addEventListener('click', (e) => {
    if (e.target.classList.contains('close')) {
        modal.classList.remove('show');
    } else if (e.target === modal) {
        modal.classList.remove('show');
    }
});

// Search Recipes
async function searchRecipes() {
    const query = searchInput.value.trim();
    
    if (!query) {
        showError('Please enter a search term');
        return;
    }

    hideError();
    showLoading();

    try {
        const diet = dietFilter.value;
        const type = mealFilter.value;
        
        let url = `${BASE_URL}/complexSearch?apiKey=${API_KEY}&query=${query}&number=12&addRecipeInformation=true&fillIngredients=true`;
        
        if (diet) url += `&diet=${diet}`;
        if (type) url += `&type=${type}`;

        const response = await fetch(url);
        
        if (!response.ok) {
            throw new Error('Failed to fetch recipes. Please check your API key.');
        }

        const data = await response.json();
        currentRecipes = data.results;

        hideLoading();

        if (currentRecipes.length === 0) {
            showError('No recipes found. Try different search terms or filters.');
            recipesContainer.innerHTML = '';
            return;
        }

        applyFiltersAndSort();

    } catch (error) {
        hideLoading();
        showError(`Error: ${error.message}`);
        console.error('Error fetching recipes:', error);
    }
}

// Apply Filters and Sort
function applyFiltersAndSort() {
    if (currentRecipes.length === 0) return;

    let filteredRecipes = [...currentRecipes];

    // Sort recipes using array methods
    const sortBy = sortFilter.value;
    
    filteredRecipes.sort((a, b) => {
        if (sortBy === 'time') {
            return (a.readyInMinutes || 0) - (b.readyInMinutes || 0);
        } else if (sortBy === 'calories') {
            const caloriesA = a.nutrition?.nutrients?.find(n => n.name === 'Calories')?.amount || 0;
            const caloriesB = b.nutrition?.nutrients?.find(n => n.name === 'Calories')?.amount || 0;
            return caloriesA - caloriesB;
        } else {
            return (b.aggregateLikes || 0) - (a.aggregateLikes || 0);
        }
    });

    displayRecipes(filteredRecipes);
}

// Display Recipes
function displayRecipes(recipes) {
    recipesContainer.innerHTML = '';

    recipes.forEach(recipe => {
        const card = createRecipeCard(recipe);
        recipesContainer.appendChild(card);
    });
}

// Create Recipe Card
function createRecipeCard(recipe) {
    const card = document.createElement('div');
    card.className = 'recipe-card';
    
    const image = recipe.image || `https://source.unsplash.com/300x200/?${encodeURIComponent(recipe.title)},food`;
    const title = recipe.title;
    const time = recipe.readyInMinutes || 'N/A';
    const servings = recipe.servings || 'N/A';

    const imgElement = document.createElement('img');
    imgElement.src = image;
    imgElement.alt = title;
    imgElement.className = 'recipe-image';
    imgElement.addEventListener('error', () => {
        imgElement.src = 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=300&h=200&fit=crop';
    });

    const infoDiv = document.createElement('div');
    infoDiv.className = 'recipe-info';
    infoDiv.innerHTML = `
        <h3 class="recipe-title">${title}</h3>
        <div class="recipe-meta">
            <span>⏱️ ${time} min</span>
            <span>🍽️ ${servings} servings</span>
        </div>
    `;

    card.appendChild(imgElement);
    card.appendChild(infoDiv);
    card.addEventListener('click', () => openRecipeDetail(recipe));

    return card;
}

// Open Recipe Detail Modal
async function openRecipeDetail(recipe) {
    selectedRecipe = recipe;
    modal.classList.add('show');
    
    try {
        const response = await fetch(`${BASE_URL}/${recipe.id}/information?apiKey=${API_KEY}&includeNutrition=true`);
        
        if (!response.ok) {
            throw new Error('Failed to fetch recipe details');
        }

        const detailedRecipe = await response.json();
        displayRecipeDetail(detailedRecipe);

    } catch (error) {
        recipeDetails.innerHTML = `<p style="padding: 30px; color: #ff4444;">Error loading recipe details: ${error.message}</p>`;
        console.error('Error fetching recipe details:', error);
    }
}

// Display Recipe Detail
function displayRecipeDetail(recipe) {
    const originalServings = recipe.servings;
    const ingredients = recipe.extendedIngredients;

    // Calculate total calories using reduce
    const totalCalories = recipe.nutrition?.nutrients?.reduce((total, nutrient) => {
        if (nutrient.name === 'Calories') return total + nutrient.amount;
        return total;
    }, 0) || 'N/A';

    const recipeImage = recipe.image || `https://source.unsplash.com/800x300/?${encodeURIComponent(recipe.title)},food`;

    recipeDetails.innerHTML = `
        <span class="close">&times;</span>
        <div class="recipe-detail-header">
            <img src="${recipeImage}" alt="${recipe.title}" class="recipe-detail-image" onerror="this.src='https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=800&h=300&fit=crop'">
        </div>
        <div class="recipe-detail-content">
            <h2 class="recipe-detail-title">${recipe.title}</h2>
            
            <div class="recipe-stats">
                <div class="stat">
                    <span class="stat-label">Ready In</span>
                    <span class="stat-value">${recipe.readyInMinutes} min</span>
                </div>
                <div class="stat">
                    <span class="stat-label">Servings</span>
                    <span class="stat-value">${originalServings}</span>
                </div>
                <div class="stat">
                    <span class="stat-label">Calories</span>
                    <span class="stat-value">${typeof totalCalories === 'number' ? Math.round(totalCalories) : totalCalories}</span>
                </div>
            </div>

            <div class="serving-adjuster">
                <h3>Adjust Servings</h3>
                <div class="slider-container">
                    <input type="range" id="servingSlider" min="1" max="20" value="${originalServings}">
                    <div class="serving-display">
                        <span id="currentServings">${originalServings}</span> servings
                    </div>
                </div>
            </div>

            <div class="ingredients-section">
                <h3>Ingredients</h3>
                <ul class="ingredients-list" id="ingredientsList">
                    ${generateIngredientsList(ingredients, originalServings, originalServings)}
                </ul>
            </div>
        </div>
    `;

    // Setup serving slider
    setupServingSlider(ingredients, originalServings);
}

// Generate Ingredients List
function generateIngredientsList(ingredients, originalServings, currentServings) {
    const scaleFactor = currentServings / originalServings;
    
    // Use map to transform ingredients array
    return ingredients.map(ingredient => {
        const amount = ingredient.amount ? (ingredient.amount * scaleFactor).toFixed(2) : '';
        const unit = ingredient.unit || '';
        const name = ingredient.name;
        
        return `<li class="ingredient-item">${amount} ${unit} ${name}</li>`;
    }).join('');
}

// Setup Serving Slider
function setupServingSlider(ingredients, originalServings) {
    const slider = document.getElementById('servingSlider');
    const currentServingsDisplay = document.getElementById('currentServings');
    const ingredientsList = document.getElementById('ingredientsList');

    slider.addEventListener('input', (e) => {
        const newServings = parseInt(e.target.value);
        currentServingsDisplay.textContent = newServings;
        
        // Update ingredients list with scaled amounts
        ingredientsList.innerHTML = generateIngredientsList(ingredients, originalServings, newServings);
    });
}

// Utility Functions
function showError(message) {
    errorMessage.textContent = message;
    errorMessage.classList.add('show');
}

function hideError() {
    errorMessage.classList.remove('show');
}

function showLoading() {
    loadingMessage.classList.add('show');
    recipesContainer.innerHTML = '';
}

function hideLoading() {
    loadingMessage.classList.remove('show');
}

// Initial load - show popular recipes
window.addEventListener('DOMContentLoaded', () => {
    searchInput.value = 'chicken';
    searchRecipes();
});