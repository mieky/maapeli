import { Sign } from './Sign';
import { landmarks } from '../data/landmarks';
import { landmarkName, t } from '../i18n';

const Link = ({ href, children }: { href: string; children: string }) => <a href={href} target="_blank" rel="noreferrer">{children}</a>;

export function Credits({ onBack }: { onBack: () => void }) {
  return (
    <main className="home credits">
      <header>
        <button className="round-btn" onClick={onBack} aria-label={t.back}><Sign of="back" /></button>
        <div className="ask"><h1>{t.about}</h1></div>
      </header>
      <section>
        <h2>{t.story}</h2>
        <p>{t.storyText}</p>
      </section>
      <section>
        <dl>
          <dt>{t.madeBy}</dt><dd>Mike &amp; Claude Opus 5.6</dd>
          <dt>{t.testedBy}</dt><dd>Viima, Halla, Jessica</dd>
          <dt>{t.thanksTo}</dt><dd>Toni, Petri &amp; Koodiklinikka</dd>
        </dl>
      </section>
      <section>
        <h2>{t.privacy}</h2>
        <p>{t.privacyText}</p>
      </section>
      <section>
        <h2>{t.license}</h2>
        <p>© Mike Arvela. {t.licenseText} <Link href="https://polyformproject.org/licenses/noncommercial/1.0.0/">PolyForm Noncommercial 1.0.0</Link></p>
        <p>{t.sourceCode} <Link href="https://github.com/mieky/maapeli">GitHub</Link></p>
      </section>
      <section>
        <h2>{t.sources}</h2>
        <ul>
          <li>{t.modes.flags}: <Link href="https://github.com/hampusborgos/country-flags">country-flags</Link>, <Link href="https://github.com/lipis/flag-icons">flag-icons</Link> (MIT)</li>
          <li>{t.map}: <Link href="https://www.naturalearthdata.com/">Natural Earth</Link> (public domain), <Link href="https://github.com/topojson/world-atlas">world-atlas</Link> (ISC)</li>
          <li>{t.states}: <Link href="https://www.census.gov/">US Census Bureau</Link> (public domain), <Link href="https://github.com/topojson/us-atlas">us-atlas</Link> (ISC)</li>
        </ul>
      </section>
      <section>
        <h2>{t.facts}</h2>
        <p>{t.factsText} <Link href="https://data.worldbank.org/">World Bank</Link> (<Link href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</Link>). {t.languageSource} <Link href="https://cldr.unicode.org/">Unicode CLDR</Link>.</p>
      </section>
      <section>
        <h2>{t.photos}</h2>
        <p>{t.photosText}</p>
        <ul>
          {landmarks.map((l) => (
            <li key={l.id}>
              <Link href={l.source}>{landmarkName(l.id)}</Link>: {l.author}, {l.licenseUrl ? <Link href={l.licenseUrl}>{l.license}</Link> : l.license}
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
