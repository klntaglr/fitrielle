// Costs are estimates for 2 servings. Main items follow DA Bantay Presyo based reports (Dec 2026); spices, oil, oats, greens like water spinach and sweet potato are rough guesses.
const r = (cost, minutes, items, steps) => ({ cost, minutes, items, steps });
const tinola = r('₱130–185', 40, ['500 g chicken', '250 g bok choy', 'Ginger, onion, garlic', 'Salt, oil, water'], ['Saute ginger, onion and garlic.', 'Add chicken and cook until lightly browned.', 'Add 4 cups water and simmer 25 minutes, until cooked through.', 'Add bok choy for 2 minutes, then season.']);
const mung = r('₱65–95', 50, ['200 g mung beans', '1 bundle water spinach', 'Garlic, onion, tomato', 'Salt, oil, water'], ['Boil mung beans 35 minutes until soft.', 'Saute garlic, onion and tomato.', 'Add the beans and simmer 5 minutes.', 'Stir in water spinach and season.']);
export const recipes = {
  'Ginger chicken soup with bok choy': tinola,
  'Mung bean stew with water spinach': mung,
  'Grilled round scad with long beans': r('₱170–280', 30, ['500 g round scad', '250 g long beans', 'Garlic, calamansi', 'Salt, oil'], ['Clean the fish, then salt it and add calamansi.', 'Grill 6 to 8 minutes per side.', 'Saute garlic and long beans for 5 minutes.']),
  'Eggplant omelet with tomato': r('₱65–120', 25, ['300 g eggplant', '3 eggs', '2 tomatoes', 'Salt, oil'], ['Grill the eggplant until soft, then peel.', 'Flatten it and dip in beaten egg.', 'Fry 2 to 3 minutes per side.', 'Serve with sliced tomato.']),
  'Oats with saba banana': r('₱40–70', 10, ['1 cup oats', '2 saba bananas', 'Water, pinch of salt'], ['Boil the bananas until soft and slice.', 'Simmer oats in 2 cups water for 5 minutes.', 'Top with banana.']),
  'Rice with ginger chicken soup and bok choy': r('₱140–200', 45, [...tinola.items, '1 cup rice'], ['Cook the rice.', ...tinola.steps]),
  'Boiled sweet potato with eggs': r('₱60–100', 30, ['500 g sweet potato', '4 eggs', 'Pinch of salt'], ['Boil sweet potato 20 to 25 minutes.', 'Boil eggs 10 minutes, then peel.']),
  'Steamed tilapia with tomato': r('₱90–150', 30, ['500 g tilapia', '2 tomatoes', 'Ginger, onion', 'Salt'], ['Stuff the fish with tomato, ginger and onion.', 'Steam 20 minutes until it flakes.']),
  'Milkfish sour soup': r('₱150–220', 35, ['500 g milkfish', 'Tamarind or calamansi', 'Water spinach, tomato', 'Salt, water'], ['Boil water with tomato and the souring fruit.', 'Add fish and simmer 15 minutes.', 'Add greens and season.']),
  'Chicken and cabbage saute': r('₱120–170', 30, ['400 g chicken breast', '300 g cabbage', 'Garlic, onion', 'Salt, oil'], ['Saute garlic and onion.', 'Cook sliced chicken through.', 'Add cabbage and cook 5 minutes.']),
  'Tofu and okra saute': r('₱60–110', 20, ['300 g firm tofu', '200 g okra', 'Garlic, tomato', 'Salt, oil'], ['Brown the tofu.', 'Saute garlic and tomato.', 'Add okra and tofu, cook 5 minutes.']),
  'Squash and long bean stew': r('₱70–120', 30, ['500 g squash', '200 g long beans', 'Garlic, onion', 'Salt, water'], ['Saute garlic and onion.', 'Simmer squash in 1 cup water for 12 minutes.', 'Add long beans for 5 minutes.']),
  'Tuna and tomato rice bowl': r('₱70–120', 15, ['1 can tuna in water', '1 cup rice', '2 tomatoes', 'Onion, calamansi'], ['Cook the rice.', 'Mix tuna, tomato and onion.', 'Serve on rice with calamansi.']),
  'Chicken adobo with rice': r('₱150–210', 45, ['500 g chicken', 'Soy sauce, vinegar', 'Garlic, bay leaf', '1 cup rice'], ['Simmer chicken with soy sauce, vinegar, garlic and bay leaf for 30 minutes.', 'Serve with cooked rice.']),
  'Garlic rice with egg': r('₱45–75', 15, ['2 cups cooked rice', '2 eggs', 'Garlic', 'Salt, oil'], ['Fry garlic, then add rice and salt.', 'Fry the eggs and serve on top.']),
  'Banana peanut oats': r('₱55–90', 10, ['1 cup oats', '2 bananas', '2 tbsp peanut butter', 'Water'], ['Simmer oats in 2 cups water.', 'Top with banana and peanut butter.']),
  'Fried milkfish with rice': r('₱160–230', 30, ['500 g milkfish', '1 cup rice', 'Salt, oil, vinegar'], ['Salt the fish.', 'Fry 5 to 7 minutes per side.', 'Serve with rice.']),
  'Beef and bok choy with rice': r('₱220–300', 35, ['300 g lean beef', '250 g bok choy', 'Garlic, onion, salt', '1 cup rice'], ['Brown thin beef slices with garlic and onion.', 'Add bok choy for 3 minutes.', 'Serve with rice.']),
  'Corn and egg soup': r('₱55–90', 20, ['2 ears corn', '2 eggs', 'Onion, salt, water'], ['Simmer corn kernels with onion for 12 minutes.', 'Stir in beaten eggs and season.']),
  'Mung bean stew with brown rice': r('₱80–115', 55, [...mung.items, '1 cup brown rice'], ['Cook the brown rice.', ...mung.steps]),
};

export const tips = {
  'Ginger chicken soup with bok choy': ['Bone-in cuts give a tastier broth.', 'Skim the foam early for a clearer soup.'],
  'Mung bean stew with water spinach': ['Pick beans that look whole and dry.', 'Soaking for an hour shortens the boiling.'],
  'Grilled round scad with long beans': ['Fresh fish has clear eyes and firm flesh.', 'Oil the grill lightly so the skin does not stick.'],
  'Eggplant omelet with tomato': ['Choose firm, glossy eggplant.', 'Let the grilled eggplant cool before peeling.'],
  'Oats with saba banana': ['Ripe bananas mean no added sugar is needed.', 'Stir often so the oats do not stick.'],
  'Rice with ginger chicken soup and bok choy': ['Bone-in cuts give a tastier broth.', 'Start the rice first so both finish together.'],
  'Boiled sweet potato with eggs': ['Pick similar sizes so they cook evenly.', 'Cool the eggs in cold water for easier peeling.'],
  'Mung bean stew with brown rice': ['Brown rice keeps best in a sealed container.', 'Start the rice first, since it takes longer.'],
  'Steamed tilapia with tomato': ['Ask the vendor to clean the fish.', 'It is done when the flesh is opaque and flakes.'],
  'Milkfish sour soup': ['Boneless milkfish is easier to eat.', 'Add the greens last so they stay bright.'],
  'Chicken and cabbage saute': ['A tight, heavy cabbage is freshest.', 'Slice chicken thinly and check no pink is left.'],
  'Tofu and okra saute': ['Smaller okra pods are more tender.', 'Pat the tofu dry so it browns well.'],
  'Squash and long bean stew': ['Deep yellow squash tastes sweeter.', 'Cut the squash evenly so it softens together.'],
  'Tuna and tomato rice bowl': ['Choose tuna packed in water.', 'Drain the tuna well before mixing.'],
  'Chicken adobo with rice': ['Lower sodium soy sauce also works.', 'Simmer uncovered at the end to thicken the sauce.'],
  'Garlic rice with egg': ['Chilled leftover rice works best.', 'Use low heat so the garlic does not burn.'],
  'Banana peanut oats': ['Check the label for added sugar.', 'Add the peanut butter off the heat.'],
  'Fried milkfish with rice': ['Boneless milkfish is easier to eat.', 'Pat the fish dry to reduce oil splatter.'],
  'Beef and bok choy with rice': ['Lean cuts have less visible fat.', 'Slice across the grain for tender beef.'],
  'Corn and egg soup': ['Fresh corn has moist, green husks.', 'Stir slowly while pouring in the egg.'],
};