# Recenzie Google a QR na recepciu

Overené 13. 12. 2026: profil **Strengthoflife**, Fullova 1, Rajec, otvára formulár na pridanie recenzie cez adresu v `data/google-reviews.json`. V čase kontroly profil zobrazoval „Žiadne recenzie“. Webový odkaz v profile už smeruje na `strengthoflife.sk`.

Sekcia `/index.html#recenzie` používa existujúcu čierno-červenú identitu. Tlačidlo a QR fungujú okamžite. Hodnotenie, počet a citácie sa zobrazia iba po úspešnom načítaní skutočných údajov pre overený Place ID. Recenzie sa nefiltrujú podľa počtu hviezdičiek a nevkladajú sa do vlastného LocalBusiness aggregateRating. Texty úvodnej výzvy sa dajú meniť aj cez existujúcu administráciu.

## Stav automatického načítania

**Zatiaľ nie je zapnuté.** Konfigurácia má prázdny `endpoint`. Frontend a serverová funkcia sú pripravené, ale chýba Google Places API prístup a jeho serverové nastavenie. Samotné pribudnutie recenzie na Google preto ešte nezobrazí kartu na webe.

Pred aktiváciou:

1. V oprávnenom Google Cloud projekte zapnúť Places API (New), nastaviť fakturáciu, obmedzenie kľúča na dané API a nízku kvótu podľa očakávanej návštevnosti. Každé načítanie sekcie môže vyvolať platenú požiadavku; obsah recenzií neukladáme ani necachujeme. Kľúč nevkladať do GitHubu, konfigurácie webu ani HTML.
2. Doplniť verejné podmienky a informácie o ochrane údajov požadované Google Maps Platform; skontrolovať aktuálne pravidlá vrátane EEA podmienok pre daný účet. Aktuálne zdroje: [Place Details](https://developers.google.com/maps/documentation/places/web-service/place-details), [pravidlá a atribúcia](https://developers.google.com/maps/documentation/places/web-service/policies).
3. V Supabase uložiť serverový secret `GOOGLE_PLACES_API_KEY` a nasadiť `klientsky-portal/supabase/functions/google-reviews/index.ts` ako `google-reviews` s `--no-verify-jwt`. Funkcia poskytuje iba verejné údaje jednej pevne určenej firmy; nečíta klientsku databázu. CORS nie je ochranou pred zneužitím kvóty, preto sú obmedzenia v Google Cloud nevyhnutné pred aktiváciou.
4. Overiť úspešnú odpoveď pre Place ID `ChIJ4d1agon1FEcRcc3Hy6Y5djE`, správnu atribúciu a odkazy, potom nastaviť `endpoint` na `https://czcopmchkcakkhbhmtrb.supabase.co/functions/v1/google-reviews` a nasadiť web.

Places vracia najviac päť recenzií vybraných podľa relevantnosti Google, nie celý archív ani zaručene najnovšie. Sekcia obsahuje odkaz na celý profil, mená autorov, ich profilové odkazy/fotografie, ak sú dostupné, a odkazy na pôvodné recenzie. Pri chybe zdroja zostane výzva s QR použiteľná. Žiadne osobné údaje recenzentov sa neukladajú do našej databázy.

## Tlač

Hotové podklady sú `output/pdf/strengthoflife-google-recenzia-A4.pdf`, variant A5 a samostatný vysokokvalitný PNG v `output/images/strengthoflife-google-recenzia-qr.png`. QR v PDF je vektorový, má štyri voľné moduly na každej strane a opravný stupeň H. PDF obsahuje aj klikateľný odkaz. Tlačiť v skutočnej veľkosti (100 %), biele okolie QR zachovať.

Generovanie na macOS vyžaduje Python s ReportLab a Pillow, ImageMagick (`magick`) a systémové písma Arial/Arial Black:

```sh
python3 scripts/build_review_print.py
```

Generátor používa jediný overený cieľ z JSON konfigurácie pre SVG na webe, PNG aj oba plagáty. Pri zmene cieľa treba všetky výstupy znova vytvoriť a overiť skenovaním. Vydané A4/A5 PDF boli vyrenderované, vizuálne skontrolované a dekódované pomocou Apple Vision; všetky tri QR výstupy otvorili rovnaký overený cieľ.
