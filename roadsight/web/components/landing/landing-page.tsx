import { Hero } from './hero';
import { MethodMarquee } from './method-marquee';
import { Pipeline } from './pipeline';
import { FinalCta, Impact, LandingFooter, Network, Privacy, Roles } from './sections';
import { SiteHeader } from './site-header';

/** Page d'accueil publique : présentation, méthode, chiffres, réseau, rôles et engagements de confidentialité. */
export function LandingPage() {
  return (
    <div className="min-h-dvh bg-surface text-on-surface">
      <SiteHeader />
      <main id="contenu">
        <Hero />
        <MethodMarquee />
        <Pipeline />
        <Impact />
        <Network />
        <Roles />
        <Privacy />
        <FinalCta />
      </main>
      <LandingFooter />
    </div>
  );
}
