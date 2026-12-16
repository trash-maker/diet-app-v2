import { MEAL_SLOTS, MEAL_SLOT_LABELS } from '@diet-app/nutrition';
import { useNavigate } from 'react-router-dom';
import { useSession } from '@/data';
import { routes } from '@/routes';
import { useTheme } from '@/theme';
import { CtaBanner } from './components/cta-banner';
import { FeatureGrid } from './components/feature-grid';
import { Hero } from './components/hero';
import { HowItWorks } from './components/how-it-works';
import { MealsStrip } from './components/meals-strip';
import { SiteFooter } from './components/site-footer';
import { SiteHeader } from './components/site-header';
import { COPYRIGHT, FEATURES, REPO_URL, SECTION_IDS, STEPS } from './lib/content';
import { weekIllustrationTones } from './lib/week-illustration';

const NAV_LINKS = [
  { href: `#${SECTION_IDS.features}`, label: 'Funzionalità' },
  { href: `#${SECTION_IDS.howItWorks}`, label: 'Come funziona' },
];
const MEAL_NAMES = MEAL_SLOTS.map((slot) => MEAL_SLOT_LABELS[slot]);
const ILLUSTRATION_TONES = weekIllustrationTones();
const DEMO_NOTE = 'Senza registrazione: i dati restano su questo dispositivo.';

/** Landing page: presenta la webapp e porta nella demo. */
export function HomePage() {
  const { theme, setTheme } = useTheme();
  const { mode, startDemo } = useSession();
  const navigate = useNavigate();

  const startLabel = mode === 'demo' ? 'Continua la demo' : 'Prova la demo';
  const handleStart = () => {
    startDemo();
    navigate(routes.planning);
  };

  return (
    <>
      <SiteHeader links={NAV_LINKS} appLabel={startLabel} onApp={handleStart} theme={theme} onThemeChange={setTheme} />
      <main>
        <Hero
          startLabel={startLabel}
          onStart={handleStart}
          note={DEMO_NOTE}
          howItWorksHref={`#${SECTION_IDS.howItWorks}`}
          illustrationTones={ILLUSTRATION_TONES}
        />
        <FeatureGrid id={SECTION_IDS.features} features={FEATURES} />
        <MealsStrip meals={MEAL_NAMES} />
        <HowItWorks id={SECTION_IDS.howItWorks} steps={STEPS} />
        <CtaBanner
          title="Provala sulla tua settimana"
          lead="La demo parte con tre persone e tredici ricette già pronte: cambiale, pianifica e spunta la spesa."
          actionLabel={startLabel}
          onAction={handleStart}
        />
      </main>
      <SiteFooter copyright={COPYRIGHT} repoUrl={REPO_URL} />
    </>
  );
}
