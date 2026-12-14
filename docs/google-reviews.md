# Recenzie Google a QR na recepciu

## Aktuálny režim: ručná správa bez ďalších poplatkov

Používateľ 14. 12. 2026 stanovil nulové dodatočné náklady. Web preto používa `mode: manual` v `data/google-reviews.json`. Nespúšťa Places API, platený widget ani novú fakturáciu. Existujúca databáza a oprávnenia administrácie zostávajú rovnaké.

V profile **Strengthoflife**, Fullova 1, Rajec, bolo 14. 12. 2026 priamo overených 6 hodnotení s priemerom 5,0. Počiatočný výber obsahuje tri krátke, presné úryvky skutočných recenzií od Vladimíra Buchu, Patrika Klimeka a autora dani aug. Sú označené ako úryvky a odkazujú na profil Google, kde je dostupný celý originál. Podklady sú v `data/reviews-manual.json`. Nejde o ukážkové ani vymyslené recenzie. Celkový priemer sa nepočíta z vybraných kariet; zobrazuje stav skutočného profilu s dátumom overenia.

Homepage zobrazuje iba platné zverejnené záznamy. Pri prázdnom výbere sa skryje celá sekcia. QR ani výzva na napísanie recenzie sa na web nevracajú. Žiadne `aggregateRating` sa nepridáva do SEO údajov vlastnej firmy.

## Postup pre Mira

1. Prihlásiť sa na `/admin/` trénerovým účtom a vybrať **Recenzie**.
2. Pri novej recenzii na Google použiť **Zdieľať → Kopírovať odkaz**.
3. V admine kliknúť **Pridať recenziu**, vyplniť meno, skutočný počet hviezdičiek, text alebo verný úryvok a zdrojový odkaz. Úryvok označiť príslušnou voľbou. Dátum možno ponechať prázdny, ak ho nepoznáme presne.
4. Zvoliť poradie a **Zverejniť na stránke**, potom uložiť. Skryté záznamy možno neskôr zverejniť jedným kliknutím. Upravovať možno aj počiatočné tri recenzie.
5. Podľa celého profilu Google aktualizovať aj celkový priemer, počet a dátum overenia. Nová recenzia sa sama z Googlu neprenesie.

Zápis využíva existujúci `save_site_content` RPC s kontrolou súbežných zmien a RLS pre rolu `trainer`. Záznamy sa ukladajú ako JSON do kľúčov `reviews.item.*`; súhrn do `reviews.summary`. Neprihlásený návštevník ani klient bez roly trénera nemôže zapisovať. Ukladať iba obsah verejných recenzií: tabuľka `site_content` je verejne čitateľná aj pre skryté záznamy. Skrývanie upravuje výber na homepage.

Verejný web spája základný výber s databázovými úpravami. Pri nedostupnej databáze použije overený počiatočný výber; nie je to synchronizácia s Googlom. Zmenu alebo odstránenie recenzie na Google treba premietnuť aj v admine.

## Bezplatné možnosti automatiky

**Google Business Profile API je bez poplatku za používanie**, ale nejde o verejne dostupný zdroj ľubovoľnej firmy. Vyžaduje Google Cloud projekt, schválenie prístupu Googlom a autorizáciu vlastníka/správcu príslušného firemného profilu. Žiadateľ musí spĺňať podmienky Googlu vrátane overeného a aktívneho profilu najmenej 60 dní. Schválenie ani prístup Mirovho účtu v tomto projekte zatiaľ nemáme. Pozri [cenu](https://developers.google.com/my-business/content/pricing), [podmienky prístupu](https://developers.google.com/my-business/content/prereqs?hl=en) a [prehľad práce s recenziami](https://developers.google.com/my-business/content/review-data).

**Places API nie je zvoleným riešením:** má síce bezplatnú mesačnú kvótu, ale vyžaduje fakturáciu a nad kvótu je platené. Používateľ nepovolil dodatočné náklady. Pripravená funkcia `klientsky-portal/supabase/functions/google-reviews/index.ts` nie je nasadená ani volaná; `endpoint` zostáva prázdny. Google demo kľúč je určený na prototypovanie, nie ako náhrada produkčného účtu. Nové externé widgety ani predplatné nepridávať.

## Tlačový QR

Samostatné A4/A5 PDF pre recepciu zostávajú v `output/pdf/`, PNG v `output/images/`. QR otvára overený formulár firmy s Place ID `ChIJ4d1agon1FEcRcc3Hy6Y5djE`. Na homepage sa nezobrazuje.

Generovanie na macOS vyžaduje Python s ReportLab a Pillow, ImageMagick a systémové písma Arial/Arial Black: `python3 scripts/build_review_print.py`. Vydané tlačové podklady boli vyrenderované, vizuálne skontrolované a ich QR dekódované pomocou Apple Vision.
