# Pošta StrengthofLife

## Stav k 3. 12. 2026

- Verejný kontakt na webe: `hello@strengthoflife.sk`.
- Mirova osobná adresa: `miro@strengthoflife.sk`.
- Oba konkrétne aliasy v ImprovMX sú vytvorené a smerujú na `miroslavhajek5@gmail.com`, podľa potvrdenia vlastníka.
- Existujúce pravidlo `*` zostalo nezmenené. Ostatné, výslovne nevytvorené adresy preto stále smerujú na pôvodný cieľ vlastníka účtu. Konkrétne aliasy `hello` a `miro` majú vlastné pravidlá.
- Formuláre doručujú priamo do Mirovho Gmailu cez Formspree; ich príjemca sa nemenil.
- ImprovMX potvrdil správnosť oboch MX a SPF. DKIM CNAME boli overené priamo na autoritatívnom DNS Websupportu aj cez Cloudflare (1.1.1.1); MX tiež cez Google DNS (8.8.8.8). Oba ciele DKIM poskytujú verejné kľúče. Doručenie skutočnej správy ani odoslanie cez SMTP zatiaľ nebolo testované.

## Uložené DNS

DNS spravuje Websupport. Hodnota TTL upravených/pridaných záznamov je 600 sekúnd.

| Typ | Názov | Hodnota | Priorita |
| --- | --- | --- | --- |
| MX | `@` | `mx1.improvmx.com` | 10 |
| MX | `@` | `mx2.improvmx.com` | 20 |
| TXT | `@` | `v=spf1 a mx include:_spf.m1.websupport.sk include:spf.improvmx.com -all` | — |
| CNAME | `dkimprovmx1._domainkey` | `dkimprovmx1.improvmx.com` | — |
| CNAME | `dkimprovmx2._domainkey` | `dkimprovmx2.improvmx.com` | — |

Existujúci DMARC je `v=DMARC1; p=quarantine` na `_dmarc`; zostal zachovaný. Webové A/AAAA/CNAME záznamy sa pri tejto zmene neupravovali. V zóne musí byť iba jeden SPF záznam; nového poskytovateľa pridať do existujúceho.

Pred migráciou boli MX `mx10.websupport.sk` s prioritou 10 a `mx20.websupport.sk` s prioritou 100. Pôvodný SPF bol `v=spf1 a mx include:_spf.m1.websupport.sk -all`. Tento údaj slúži ako záznam pôvodného stavu, nie ako pokyn na návrat.

## Dokončenie odosielania

Samotné DNS nevytvorí SMTP prístup ani nenastaví odosielateľa v poštovej aplikácii. V ImprovMX je aktívny plán Premium. Vlastník má vytvoriť samostatné SMTP prístupy pre `hello` a `miro`, bezpečne uložiť ich heslá a nastaviť ich v Mirovej poštovej aplikácii. Heslá nepatria do GitHubu, dokumentácie ani chatu.

- Server: `smtp.improvmx.com`
- Port: `587`
- Zabezpečenie: `STARTTLS` / TLS
- Používateľ: celá adresa príslušného SMTP prístupu, napr. `hello@strengthoflife.sk`
- Heslo: SMTP heslo vytvorené v ImprovMX; nejde o Mirovo heslo do Gmailu.

Prijímanie zostáva v Gmaili cez preposielanie. Pri odosielaní z osobného Gmailu zohľadniť [ukončenie podpory externého „Send as“ od januára 2027](https://support.google.com/mail/answer/17101213?hl=en-GB). Pre trvalé používanie ImprovMX SMTP použiť podporovanú poštovú aplikáciu podľa [návodov ImprovMX](https://improvmx.com/guides/smtp-introduction/); nastavenie Mirovej aplikácie dokončiť s ním osobne.

Po dokončení overiť prijatie správy zvonka na obe adresy a odoslanie na inú schránku. Skontrolovať odosielateľa, odpoveď a výsledok SPF/DKIM/DMARC v hlavičkách. Zápis DNS alebo zelená kontrola služby samy nepotvrdzujú doručenie do doručenej pošty.
