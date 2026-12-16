import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { DataProvider, SessionGate } from '@/data';
import { HomePage } from '@/pages/home/HomePage';
import { FamilyPage } from '@/pages/family/FamilyPage';
import { JoinPage } from '@/pages/join/JoinPage';
import { LoginPage } from '@/pages/login/LoginPage';
import { PwaUpdate } from '@/pwa';
import { NotFoundPage } from '@/pages/not-found/NotFoundPage';
import { ParticipantsPage } from '@/pages/participants/ParticipantsPage';
import { PasswordPage } from '@/pages/password/PasswordPage';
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
          <Route path={routes.login} element={<LoginPage />} />
          <Route path={routes.password} element={<PasswordPage />} />
          <Route path={routes.join} element={<JoinPage />} />
          {/* Le pagine dell'app richiedono una modalità: la demo o l'account. */}
          <Route element={<SessionGate />}>
            <Route path={routes.planning} element={<PlanningPage view="week" />} />
            <Route path={routes.planningDay} element={<PlanningPage view="day" />} />
            <Route path={routes.shopping} element={<ShoppingPage />} />
            <Route path={routes.recipes} element={<RecipesPage />} />
            <Route path={routes.recipeNew} element={<RecipeFormPage />} />
            <Route path={routes.recipeEdit} element={<RecipeFormPage />} />
            <Route path={routes.participants} element={<ParticipantsPage />} />
            <Route path={routes.family} element={<FamilyPage />} />
          </Route>
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
        <PwaUpdate />
      </BrowserRouter>
    </DataProvider>
  );
}
