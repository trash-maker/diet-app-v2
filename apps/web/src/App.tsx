import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { DataProvider, SessionGate } from '@/data';
import { HomePage } from '@/pages/home/HomePage';
import { NotFoundPage } from '@/pages/not-found/NotFoundPage';
import { ParticipantsPage } from '@/pages/participants/ParticipantsPage';
import { PlanningPage } from '@/pages/planning/PlanningPage';
import { RecipeFormPage } from '@/pages/recipe-form/RecipeFormPage';
import { RecipesPage } from '@/pages/recipes/RecipesPage';
import { ShoppingPage } from '@/pages/shopping/ShoppingPage';
import { routes } from './routes';

export function App() {
  return (
    <DataProvider>
      <BrowserRouter basename={import.meta.env.BASE_URL}>
        <Routes>
          <Route path={routes.home} element={<HomePage />} />
          {/* Le pagine dell'app richiedono una modalità scelta (per ora la demo). */}
          <Route element={<SessionGate />}>
            <Route path={routes.planning} element={<PlanningPage view="week" />} />
            <Route path={routes.planningDay} element={<PlanningPage view="day" />} />
            <Route path={routes.shopping} element={<ShoppingPage />} />
            <Route path={routes.recipes} element={<RecipesPage />} />
            <Route path={routes.recipeNew} element={<RecipeFormPage />} />
            <Route path={routes.recipeEdit} element={<RecipeFormPage />} />
            <Route path={routes.participants} element={<ParticipantsPage />} />
          </Route>
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </BrowserRouter>
    </DataProvider>
  );
}
