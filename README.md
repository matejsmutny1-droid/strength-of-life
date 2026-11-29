# StrengthofLife

Statický web pre Miroslava Hájeka. Nasadenie cez GitHub Pages z vetvy `main`, koreň repozitára. Nevyžaduje build ani balíčky.

- Náhľad: https://matejsmutny1-droid.github.io/strength-of-life/
- Produkčná doména: https://strengthoflife.sk/
- Administrácia obsahu: https://strengthoflife.sk/admin/
- Lokálny náhľad: `python3 -m http.server 8765 --bind 127.0.0.1`
- Kontroly bez odoslania e-mailov: `node --test tests/forms.test.cjs tests/offers.test.cjs tests/content.test.cjs`
- Kontrola lokálnych odkazov a súborov: `python3 tests/check_site.py`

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

Tlačidlo Pozrieť koncept otvorí neverejný náhľad pre prihláseného trénera. Verejný návštevník ani klient bez roly trénera si skrytý koncept nezobrazí, ani keď dostane jeho adresu. Pred publikovaním skontrolujte aktuálne termíny a cenu.

Zverejnenie a skrytie sa prejaví pri ďalšom načítaní stránky, bez Git commitu alebo nasadenia. Skryté ponuky nie sú čitateľné ani cez verejné API alebo priamy odkaz. Nahrané fotografie sú určené na verejné použitie a zostávajú dostupné cez svoju URL aj po skrytí ponuky; nevkladajte súkromné ani klientské materiály. Formát fotografie: JPG/PNG/WebP do 5 MB.

Pôvodná adresa `letny-kemp.html` otvára spravovanú ponuku; keď je skrytá, návštevník dostane informáciu, že práve nie je dostupná.

Databázové overenie v `tests/offers-rls.sql` kontroluje neprístupnosť konceptov a zápisu pre návštevníka/klienta aj ukladanie, zverejnenie a skrytie trénerom. Všetky skúšobné zmeny sa vrátia späť cez ROLLBACK. Test bol úspešne spustený na projekte 29. 11. 2026.

## Texty, kontakty a ceny

V administrácii vyberte **Texty a kontakty** a konkrétnu stránku. K dispozícii je 180 jednoduchých polí vrátane nadpisov, odsekov, cien, textov tlačidiel, názvov tréningových skupín, názvov záložiek a spoločných kontaktov/menu. Uloženie zachová existujúci dizajn. Pri zmene telefónu sa upravia aj odkazy na volanie a WhatsApp, pri zmene Instagramu odkaz na profil. Názov tréningovej skupiny sa zmení aj v odosielanej prihláške.

E-mail zobrazený na webe je samostatný od príjemcu formulárov vo Formspree. Zmena verejného e-mailu nepresmeruje doručovanie formulárov; editor na to upozorňuje.

Texty sa ukladajú cez migráciu `003_site_content.sql`; oprávnenia a atómové uloženie vynucuje databáza. Súbežne zmenené hodnoty neprepíše staršia otvorená verzia editora. Tlačidlo Obnoviť pôvodné texty odstráni iba úpravy vybranej stránky. Pri nedostupnej databáze verejný web stále zobrazí pôvodný statický obsah.

`scripts/build_content_fields.py` udržiava značky a definície polí v `admin/content-fields.json` bez zmeny pôvodného rozloženia HTML. Spúšťajte ho pri vývojovej úprave predvolených textov. Ochranu prístupu, uloženie, konflikt verzií a obnovu overuje `tests/content-rls.sql`; testovacie zmeny sa vracajú cez ROLLBACK.

## Pripojenie domény

V GitHub Pages je nastavená vlastná doména `strengthoflife.sk`, uložená aj v súbore `CNAME`. DNS spravuje Websupport. Koreň domény má štyri A záznamy `185.199.108.153`, `185.199.109.153`, `185.199.110.153`, `185.199.111.153`; `www` má CNAME na `matejsmutny1-droid.github.io`. Pôvodné webové A/AAAA záznamy boli nahradené, e-mailové MX/TXT a adresy poštových služieb zostali zachované. GitHub náhľad po pripojení presmeruje na vlastnú doménu.

Pri budúcej zmene hostingu postupujte podľa [aktuálneho návodu GitHubu](https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site/managing-a-custom-domain-for-your-github-pages-site). HTTPS musí byť aktívne pred ostrým spustením. Samotný push na GitHub nenastaví DNS ani e-mailovú schránku.

Overenie 29. 11. 2026: hlavná doména má platný HTTPS certifikát. Cez HTTPS prešlo 27 kontrol verejných stránok a potrebných súborov. Formspree pre oba formuláre povoľuje CORS z novej domény; tento test neposielal e-mail. GitHub ešte žiada rozšírený certifikát pre `www` (`https_certificate.state: dns_changed`); HTTPS na `www` zatiaľ neprešlo overením, preto používajte `https://strengthoflife.sk/`.

Enforce HTTPS bolo po vydaní prvého certifikátu úspešne zapnuté a presmerovania overené. Pri obnove certifikátu pre `www` ho GitHub znovu vypol a API momentálne odmieta zapnutie hlásením „The certificate has not finished being issued“. Po dokončení obnovy treba znovu zapnúť Enforce HTTPS a overiť HTTP aj HTTPS na oboch adresách. Reset pripojenia domény podľa návodu GitHubu zatiaľ neprebehol: automatická kontrola ho odmietla pre možný krátky výpadok a vyžaduje výslovné potvrdenie používateľa.

Verejný kontaktný e-mail je zatiaľ potvrdený Gmail. `hello@strengthoflife.sk` nahraďte až po vytvorení a overení schránky. Canonical adresy a sitemap už smerujú na finálnu doménu.

## Obsah ponechaný na neskoršie doplnenie

Galéria zostáva vo fáze „pripravujeme“. Kemp je dočasne skrytý z verejnej ponuky; pôvodné termíny z leta 2026 zostávajú zachované pre neskoršiu úpravu. Favicon je samostatná značka SL v existujúcich farbách; hlavné logo sa nemenilo.

Informácie o spracovaní údajov sú v `ochrana-osobnych-udajov.html`. Prevádzkovateľ má pred spustením potvrdiť, že uvedená identita, postupy uchovávania údajov a využívané služby zodpovedajú jeho skutočnému nastaveniu; prípadné firemné údaje doplňte podľa reálneho prevádzkovateľa.

## Klientsky portál

Samostatný návod je v `klientsky-portal/README.md`. Supabase Auth Site URL je `https://strengthoflife.sk/klientsky-portal/`; povolené návratové URL zahŕňajú túto adresu aj varianty `?signup=1`, `?recovery=1` a `?invite=1`. Po zmene domény sa existujúci používatelia prihlásia znovu. Registrácia je aktuálne povolená bez potvrdzovania e-mailu (`mailer_autoconfirm: true`). Vlastný SMTP odosielateľ zatiaľ nie je zapnutý; pre obnovu hesla a prípadné zapnutie potvrdzovania registrácií ho treba nakonfigurovať a overiť doručenie. Kontaktné formuláre používajú samostatnú službu Formspree.
