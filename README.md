# StrengthofLife

Statický web pre Miroslava Hájeka. Nasadenie cez GitHub Pages z vetvy `main`, koreň repozitára. Nevyžaduje build ani balíčky.

- Náhľad: https://matejsmutny1-droid.github.io/strength-of-life/
- Produkčná doména po pripojení: https://strengthoflife.sk/
- Lokálny náhľad: `python3 -m http.server 8765 --bind 127.0.0.1`
- Kontroly bez odoslania e-mailov: `node --test tests/forms.test.cjs tests/offers.test.cjs`

## Formuláre

Príjemca je nastavený vo Formspree, nie v HTML:

| Formulár | Formspree ID | Príjemca |
| --- | --- | --- |
| Kontakt | `mbgjzznv` | `miroslavhajek5@gmail.com` |
| Športová príprava detí | `xzebjjng` | `miroslavhajek5@gmail.com` |
| Záujem o sezónnu ponuku / kemp | `mbgjzznv`, odlíšený predmetom správy | `miroslavhajek5@gmail.com` |

Príjemcovia a zapnutie e-mailových akcií boli overené v rozhraní Formspree 29. 11. 2026. Testy simulujú úspech aj chyby služby a neposielajú skúšobné e-maily. Doručenie až do schránky treba potvrdiť po reálnom testovacom odoslaní.

Spoločný skript `js/forms.js` kontroluje výber aspoň jednej tréningovej skupiny, bráni opakovanému odoslaniu počas požiadavky a ponecháva údaje pri chybe. Pole `email` zabezpečuje správny Reply-To. Pole `_gotcha` je honeypot; ďalšie pravidlá ochrany pred spamom sa nastavujú vo Formspree. Vypnutie JavaScriptu zachová štandardné odoslanie POST, ale nie kontrolu skupiny checkboxov. Tlačidlo Mám záujem pri sezónnej ponuke otvorí kontaktný formulár s vyplneným názvom ponuky.

## Správa sezónnych ponúk

Admin je na `/admin/` (na náhľade `/strength-of-life/admin/`). Prihlasuje sa rovnakým účtom s rolou `trainer` ako do klientského portálu. Bežný klient ani neprihlásený návštevník nemôže upravovať ponuky; oprávnenia vynucuje databázové RLS, nielen skryté tlačidlá.

Po migrácii `klientsky-portal/supabase/migrations/002_site_offers.sql` je k dispozícii skrytý pôvodný letný kemp s nezmenenými termínmi. Admin môže:

1. Pridať novú ponuku alebo použiť vzor Letný kemp / Zimná príprava.
2. Upraviť názov, popisy, termíny, cenu, cieľovú skupinu, miesto a fotografiu.
3. Uložiť koncept a tlačidlom Zverejniť ho pridať na úvodnú stránku aj medzi služby.
4. Jedným kliknutím ponuku skryť bez jej vymazania; pri ďalšej sezóne ju duplikovať a upraviť termíny.

Zverejnenie a skrytie sa prejaví pri ďalšom načítaní stránky, bez Git commitu alebo nasadenia. Skryté ponuky nie sú čitateľné ani cez verejné API alebo priamy odkaz. Nahrané fotografie sú určené na verejné použitie a zostávajú dostupné cez svoju URL aj po skrytí ponuky; nevkladajte súkromné ani klientské materiály. Formát fotografie: JPG/PNG/WebP do 5 MB.

Kmeňové stránky a dizajn sa cez túto administráciu nemenia. Pôvodná adresa `letny-kemp.html` otvára spravovanú ponuku; keď je skrytá, návštevník dostane informáciu, že práve nie je dostupná.

## Pripojenie domény

Doména sa pripája v **Settings → Pages → Custom domain** a DNS u registrátora podľa [aktuálneho návodu GitHubu](https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site/managing-a-custom-domain-for-your-github-pages-site). Až po zaregistrovaní a správnom nastavení domény má zmysel pridať `CNAME`; skoré pridanie by presmerovalo funkčný náhľad na ešte nepripravenú doménu. HTTPS musí byť aktívne pred ostrým spustením. Samotný push na GitHub nenastaví DNS ani e-mailovú schránku.

Verejný kontaktný e-mail je zatiaľ potvrdený Gmail. `hello@strengthoflife.sk` nahraďte až po vytvorení a overení schránky. Canonical adresy a sitemap už smerujú na finálnu doménu.

## Obsah ponechaný na neskoršie doplnenie

Galéria zostáva vo fáze „pripravujeme“. Kemp je dočasne skrytý z verejnej ponuky; pôvodné termíny z leta 2026 zostávajú zachované pre neskoršiu úpravu. Favicon je samostatná značka SL v existujúcich farbách; hlavné logo sa nemenilo.

Informácie o spracovaní údajov sú v `ochrana-osobnych-udajov.html`. Prevádzkovateľ má pred spustením potvrdiť, že uvedená identita, postupy uchovávania údajov a využívané služby zodpovedajú jeho skutočnému nastaveniu; prípadné firemné údaje doplňte podľa reálneho prevádzkovateľa.

## Klientsky portál

Samostatný návod je v `klientsky-portal/README.md`. Pri prepnutí na vlastnú doménu nastavte aj produkčné Auth URL v Supabase a overte registráciu, obnovu hesla a oddelenie prístupov medzi klientmi. Zmena verejného webu nenahrádza overenie týchto nastavení.
