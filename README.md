# StrengthofLife

Statický web pre Miroslava Hájeka. Nasadenie cez GitHub Pages z vetvy `main`, koreň repozitára. Nevyžaduje build ani balíčky.

- Náhľad: https://matejsmutny1-droid.github.io/strength-of-life/
- Produkčná doména: https://strengthoflife.sk/
- Administrácia obsahu: https://strengthoflife.sk/admin/
- Lokálny náhľad: `python3 -m http.server 8765 --bind 127.0.0.1`
- Kontroly bez odoslania e-mailov: `node --test tests/forms.test.cjs tests/offers.test.cjs tests/content.test.cjs tests/reviews.test.cjs tests/reviews-manual.test.cjs`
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

V administrácii vyberte **Texty a kontakty** a konkrétnu stránku. K dispozícii je 313 jednoduchých polí vrátane nadpisov, odsekov, cien, textov tlačidiel, názvov tréningových skupín, názvov záložiek a spoločných kontaktov/menu. Uloženie zachová existujúci dizajn. Pri zmene telefónu sa upravia aj odkazy na volanie a WhatsApp, pri zmene Instagramu odkaz na profil. Názov tréningovej skupiny sa zmení aj v odosielanej prihláške.

E-mail zobrazený na webe je samostatný od príjemcu formulárov vo Formspree. Zmena verejného e-mailu nepresmeruje doručovanie formulárov; editor na to upozorňuje.

Osobný Instagram Miroslava Hájeka `@miroslav_hajek_tri` je od 14. 12. 2026 uvedený popri firemnom profile na kontaktnej stránke a v spoločnej pätičke. V administrácii sa upravuje samostatným poľom Osobný Instagram; jeho odkaz sa nepremení na firemný pri úprave kontaktov. V SEO je osobný profil prepojený s osobou trénera.

Texty sa ukladajú cez migráciu `003_site_content.sql`; oprávnenia a atómové uloženie vynucuje databáza. Súbežne zmenené hodnoty neprepíše staršia otvorená verzia editora. Tlačidlo Obnoviť pôvodné texty odstráni iba úpravy vybranej stránky. Pri nedostupnej databáze verejný web stále zobrazí pôvodný statický obsah.

`scripts/build_content_fields.py` udržiava značky a definície polí v `admin/content-fields.json` bez zmeny pôvodného rozloženia HTML. Spúšťajte ho pri vývojovej úprave predvolených textov. Ochranu prístupu, uloženie, konflikt verzií a obnovu overuje `tests/content-rls.sql`; testovacie zmeny sa vracajú cez ROLLBACK.

## Pripojenie domény

V GitHub Pages je nastavená vlastná doména `strengthoflife.sk`, uložená aj v súbore `CNAME`. DNS spravuje Websupport. Koreň domény má štyri A záznamy `185.199.108.153`, `185.199.109.153`, `185.199.110.153`, `185.199.111.153`; `www` má CNAME na `matejsmutny1-droid.github.io`. Pôvodné webové A/AAAA záznamy boli nahradené, e-mailové MX/TXT a adresy poštových služieb zostali zachované. GitHub náhľad po pripojení presmeruje na vlastnú doménu.

Pri budúcej zmene hostingu postupujte podľa [aktuálneho návodu GitHubu](https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site/managing-a-custom-domain-for-your-github-pages-site). HTTPS musí byť aktívne pred ostrým spustením. Samotný push na GitHub nenastaví DNS ani e-mailovú schránku.

Overenie 29. 11. 2026: hlavná doména má platný HTTPS certifikát. Cez HTTPS prešlo 27 kontrol verejných stránok a potrebných súborov. Formspree pre oba formuláre povoľuje CORS z novej domény; tento test neposielal e-mail. GitHub ešte žiada rozšírený certifikát pre `www` (`https_certificate.state: dns_changed`); HTTPS na `www` zatiaľ neprešlo overením, preto používajte `https://strengthoflife.sk/`.

Enforce HTTPS bolo po vydaní prvého certifikátu úspešne zapnuté a presmerovania overené. Pri obnove certifikátu pre `www` ho GitHub znovu vypol a API momentálne odmieta zapnutie hlásením „The certificate has not finished being issued“. Po dokončení obnovy treba znovu zapnúť Enforce HTTPS a overiť HTTP aj HTTPS na oboch adresách. Reset pripojenia domény podľa návodu GitHubu zatiaľ neprebehol: automatická kontrola ho odmietla pre možný krátky výpadok a vyžaduje výslovné potvrdenie používateľa.

Od 3. 12. 2026 je verejný kontaktný e-mail na webe `hello@strengthoflife.sk`, vrátane kontaktných odkazov, informácií o ochrane údajov, SEO údajov a predvolenej hodnoty administrácie. `miro@strengthoflife.sk` je Mirova osobná adresa. Oba aliasy sú vytvorené v ImprovMX a smerujú na `miroslavhajek5@gmail.com`. Poštové MX, SPF a DKIM sú uložené vo Websupporte; skutočné doručenie a odoslanie ešte treba overiť. Formuláre naďalej doručujú priamo na Mirov Gmail cez Formspree. Podrobnosti a dokončenie SMTP sú v [návode na poštu](docs/email-setup.md). Canonical adresy a sitemap smerujú na finálnu doménu.

## Obsah ponechaný na neskoršie doplnenie

Galéria zostáva vo fáze „pripravujeme“. Kemp je dočasne skrytý z verejnej ponuky; pôvodné termíny z leta 2026 zostávajú zachované pre neskoršiu úpravu. Favicon je samostatná značka SL v existujúcich farbách; hlavné logo sa nemenilo.

Informácie o spracovaní údajov sú v `ochrana-osobnych-udajov.html`. Prevádzkovateľ má pred spustením potvrdiť, že uvedená identita, postupy uchovávania údajov a využívané služby zodpovedajú jeho skutočnému nastaveniu; prípadné firemné údaje doplňte podľa reálneho prevádzkovateľa.

## Lokálne SEO a indexácia

Úvod a služby prirodzene uvádzajú meno Miroslav Hájek, osobný/kondičný tréner a lokalitu Rajec. Každá hlavná stránka má samostatný titulok, popis a canonical URL. Statické JSON-LD obsahuje overenú firmu, trénera, adresu, telefón a prepojenie na konkrétny profil Google Máp; služby majú vlastné údaje a hierarchiu BreadcrumbList. Zmeny kontaktov a SEO textov cez admin sa premietnu aj do JSON-LD. Hodnotenia, recenzie, otváracie hodiny ani kvalifikácie sa nevymýšľajú.

`python3 scripts/build_seo.py` obnoví predvolené titulky, popisy, JSON-LD, robots a sitemap; potom spustite `python3 scripts/build_content_fields.py`, aby admin ponúkal aktuálne predvolené texty. Kontrola: `python3 tests/check_seo.py`. Generátor SEO mení predvolené SEO texty podľa slovníka vo svojom zdroji, preto pri ich vývojovej úprave upravte aj tento slovník. Galéria zostáva vizuálne vo fáze pripravujeme, má noindex a je vynechaná zo sitemap. Admin, portál a ďakovná stránka majú noindex; robots im umožňuje načítanie tejto značky.

Profil Google Máp bol 29. 11. 2026 nájdený ako **Strengthoflife**, Fullova 1, 015 01 Rajec, 0910 109 147. Webový odkaz v profile stále smeroval na starý `strengthoflife.net`; treba ho zmeniť z účtu správcu firmy. Search Console pre `https://strengthoflife.sk/` je už dostupná: 29. 11. bola sitemap úspešne prijatá s 10 objavenými stránkami a vyžiadalo sa indexovanie úvodu aj stránky O mne. Živý test úvodu potvrdil úspešné načítanie, povolenie indexovania a správnu canonical adresu. Dňa 30. 11. už Google pri vyhľadaní mena so značkou zobrazoval úvod, profil trénera aj športovú prípravu detí. Pri samotnom mene výsledky zahŕňajú ďalšie osoby s rovnakým menom; pozícia sa nedá zmeniť príkazom ani zaručiť.

Pre favicon má každá stránka výslovne uvedenú rastrovú `favicon.png` (192 × 192), ICO s veľkosťami 16/32/48/64 a SVG pre prehliadače. PNG sa vytvára z pôvodného vektora: `magick -background none -density 288 favicon.svg -resize 192x192 -strip favicon.png`; ICO následne `magick favicon.png -define icon:auto-resize=64,48,32,16 favicon.ico`. Adresu PNG ponechať stabilnú a prístupnú Googlebot-Image. Ikonku aj názov webu vo výsledkoch vyberá Google po opätovnom spracovaní; ich nasadenie na web nezaručuje okamžitú zmenu výsledku. Stránka O mne obsahuje ProfilePage s konkrétnou osobou; WebSite uvádza aj alternatívny názov Strength of Life a prepojenie na Miroslava Hájeka.

Kontrola 30. 11. 2026 po nasadení: Search Console potvrdila úvod aj `about.html` ako indexované adresy s HTTPS. Pre obe prijala novú žiadosť o indexovanie po aktualizácii ikonky a údajov trénera. Reporty Ručné akcie a Problémy so zabezpečením nehlásili problémy. Verejná PNG ikona vracia HTTP 200, správny typ image/png a rozmer 192 × 192 aj pri požiadavke s identifikáciou Googlebot-Image; nejde o dôkaz, že Google už novú ikonu spracoval do výsledkov.

Starý Wix web a jeho verejné sitemap boli dostupné. Návrh mapovania starých adries je v `docs/old-domain-redirects.csv`; presmerovania na starej doméne **nie sú nasadené**. Ciele nejednoznačných portfolio stránok treba potvrdiť vo Wixe. Po získaní správy starej domény nastaviť trvalé presmerovania jednotlivých adries, overiť obe domény v Search Console, odoslať sitemap novej domény a podľa podmienok Googlu oznámiť zmenu adresy. Starú doménu ponechať zaregistrovanú a presmerovania udržiavať aspoň rok podľa [návodu na presun webu](https://developers.google.com/search/docs/crawling-indexing/site-move-with-url-changes).

Pozíciu vo vyhľadávaní nemožno zaručiť. Ďalšie kroky pre miestne výsledky sú aktuálny a overený firemný profil, pravé recenzie od klientov a vlastné fotografie, podľa [odporúčaní Google pre miestne vyhľadávanie](https://support.google.com/business/answer/7091?hl=sk).

Aktualizácia 13. 12. 2026: úvod má titulok „Tréner Rajec – Miroslav Hájek | StrengthofLife“, prirodzené zmienky trénera v Rajci v úvodnom texte a samostatné titulky kontaktu a individuálneho tréningu. Profil Google už odkazuje na novú `.sk` doménu. Na výslovný pokyn vlastníka bol starý Wix web odpublikovaný; Wix potvrdil „Site is unpublished“ a `https://strengthoflife.net` vracia HTTP 404. Doména ani účet neboli zmazané, predplatné sa neobnovovalo. Toto vypnutie **nevytvorilo presmerovania 301**; mapovanie v `docs/old-domain-redirects.csv` zostáva návrhom. Staré výsledky Google nezmiznú okamžite a prípadný prenos signálov zo starej domény ešte vyžaduje presmerovanie.

## Recenzie a QR na recepciu

Od 14. 12. 2026 je na úvode výber skutočných recenzií spravovaný ručne bez plateného API. Počiatočné tri krátke úryvky sú overené na profile firmy; celkové hodnotenie pri kontrole bolo 5,0 zo 6 hodnotení. Pridávanie, úprava, poradie a skrývanie sú v administrácii v záložke **Recenzie**. Celkové hodnotenie a dátum sa aktualizujú osobitne podľa Googlu. Nové recenzie sa z Google neprenášajú automaticky. QR na homepage nie je; tlačové podklady pre recepciu zostávajú samostatné. Bezplatná automatika cez Business Profile API vyžaduje schválenie Googlom a prístup správcu firmy. Podrobnosti sú v [návode na recenzie](docs/google-reviews.md).

Podstránky piatich služieb boli rozšírené o vysvetlenie prínosu, priebeh spolupráce a praktické otázky. Laktátové testovanie má podrobný postup, vysvetlenie zón, senzorov a rozdielu oproti priamemu meraniu VO₂max. Nové texty a otázky možno upravovať cez existujúcu správu obsahu; ceny a termíny sa nemenili. Fyziologické vysvetlenie vychádza z [UC Davis Sports Medicine](https://health.ucdavis.edu/sports-medicine/resources/lactate) a [odborného prehľadu metabolizmu laktátu](https://pubmed.ncbi.nlm.nih.gov/32113910/); parametre Moxy, CORE a hDrop z dokumentácie výrobcov.

## Klientsky portál

Samostatný návod je v `klientsky-portal/README.md`. Supabase Auth Site URL je `https://strengthoflife.sk/klientsky-portal/`; povolené návratové URL zahŕňajú túto adresu aj varianty `?signup=1`, `?recovery=1` a `?invite=1`. Po zmene domény sa existujúci používatelia prihlásia znovu. Registrácia je aktuálne povolená bez potvrdzovania e-mailu (`mailer_autoconfirm: true`). Vlastný SMTP odosielateľ zatiaľ nie je zapnutý; pre obnovu hesla a prípadné zapnutie potvrdzovania registrácií ho treba nakonfigurovať a overiť doručenie. Kontaktné formuláre používajú samostatnú službu Formspree.
