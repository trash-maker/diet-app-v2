import { MEAL_SLOTS, MEAL_SLOT_LABELS } from '@diet-app/nutrition';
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

/** Landing page: presenta la webapp e porta alla pianificazione. */
export function HomePage() {
  const { theme, setTheme } = useTheme();

  return (
    <>
      <SiteHeader links={NAV_LINKS} appTo={routes.planning} theme={theme} onThemeChange={setTheme} />
      <main>
        <Hero
          startTo={routes.planning}
          howItWorksHref={`#${SECTION_IDS.howItWorks}`}
          illustrationTones={ILLUSTRATION_TONES}
        />
        <FeatureGrid id={SECTION_IDS.features} features={FEATURES} />
        <MealsStrip meals={MEAL_NAMES} />
        <HowItWorks id={SECTION_IDS.howItWorks} steps={STEPS} />
        <CtaBanner to={routes.planning} />
      </main>
      <SiteFooter copyright={COPYRIGHT} repoUrl={REPO_URL} />
    </>
  );
}
