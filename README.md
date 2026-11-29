# StrengthofLife

Statický web pre Miroslava Hájeka. Nasadenie cez GitHub Pages z vetvy `main`, koreň repozitára. Nevyžaduje build ani balíčky.

- Náhľad: https://matejsmutny1-droid.github.io/strength-of-life/
- Produkčná doména po pripojení: https://strengthoflife.sk/
- Lokálny náhľad: `python3 -m http.server 8765 --bind 127.0.0.1`
- Kontrola spracovania formulárov bez odoslania e-mailov: `node --test tests/forms.test.cjs`

## Formuláre

Príjemca je nastavený vo Formspree, nie v HTML:

| Formulár | Formspree ID | Príjemca |
| --- | --- | --- |
| Kontakt | `mbgjzznv` | `miroslavhajek5@gmail.com` |
| Športová príprava detí | `xzebjjng` | `miroslavhajek5@gmail.com` |
| Letný kemp | `mbgjzznv`, odlíšený predmetom správy | `miroslavhajek5@gmail.com` |

Príjemcovia a zapnutie e-mailových akcií boli overené v rozhraní Formspree 29. 11. 2026. Testy simulujú úspech aj chyby služby a neposielajú skúšobné e-maily. Doručenie až do schránky treba potvrdiť po reálnom testovacom odoslaní.

Spoločný skript `js/forms.js` kontroluje výber aspoň jednej skupiny/termínu, bráni opakovanému odoslaniu počas požiadavky a ponecháva údaje pri chybe. Pole `email` zabezpečuje správny Reply-To. Pole `_gotcha` je honeypot; ďalšie pravidlá ochrany pred spamom sa nastavujú vo Formspree. Vypnutie JavaScriptu zachová štandardné odoslanie POST, ale nie kontrolu skupiny checkboxov.

## Pripojenie domény

Doména sa pripája v **Settings → Pages → Custom domain** a DNS u registrátora podľa [aktuálneho návodu GitHubu](https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site/managing-a-custom-domain-for-your-github-pages-site). Až po zaregistrovaní a správnom nastavení domény má zmysel pridať `CNAME`; skoré pridanie by presmerovalo funkčný náhľad na ešte nepripravenú doménu. HTTPS musí byť aktívne pred ostrým spustením. Samotný push na GitHub nenastaví DNS ani e-mailovú schránku.

Verejný kontaktný e-mail je zatiaľ potvrdený Gmail. `hello@strengthoflife.sk` nahraďte až po vytvorení a overení schránky. Canonical adresy a sitemap už smerujú na finálnu doménu.

## Obsah ponechaný na neskoršie doplnenie

Galéria zostáva vo fáze „pripravujeme“. Na výslovné želanie vlastníka sa nemenili termíny kempu z leta 2026; pred propagáciou ďalšej sezóny aktualizujte aj hodnoty termínov vo formulári. Favicon je samostatná značka SL v existujúcich farbách; hlavné logo sa nemenilo.

Informácie o spracovaní údajov sú v `ochrana-osobnych-udajov.html`. Prevádzkovateľ má pred spustením potvrdiť, že uvedená identita, postupy uchovávania údajov a využívané služby zodpovedajú jeho skutočnému nastaveniu; prípadné firemné údaje doplňte podľa reálneho prevádzkovateľa.

## Klientsky portál

Samostatný návod je v `klientsky-portal/README.md`. Pri prepnutí na vlastnú doménu nastavte aj produkčné Auth URL v Supabase a overte registráciu, obnovu hesla a oddelenie prístupov medzi klientmi. Zmena verejného webu nenahrádza overenie týchto nastavení.
