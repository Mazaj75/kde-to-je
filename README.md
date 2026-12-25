# Kde to je

Webová aplikace na hledání věcí doma. Nakreslíš si plánek místnosti se skříněmi, zapíšeš, co je v kterém šuplíku, a při hledání uvidíš skříň na plánku i šuplík s výškou nad zemí.

Čisté HTML, CSS a JavaScript, bez sestavování a bez serveru.

Skříň může mít víc sloupců a každá řada se dá rozdělit na přihrádky vedle sebe.

## Zapnutí na GitHub Pages

1. **Settings → General → Danger Zone → Change visibility** a zvol **Public**. (Pages ze soukromého repozitáře vyžadují placený plán.)
2. **Settings → Pages → Build and deployment**: zdroj **Deploy from a branch**, větev **main**, složka **/ (root)**, **Save**.
3. Za chvíli poběží na `https://mazaj75.github.io/kde-to-je/`.

Každý další push do `main` se nasadí sám.

## Kde jsou data

Místnosti, skříně a věci se ukládají v prohlížeči zařízení. Do repozitáře s kódem se nedostanou. Zálohu do souboru uděláš v **Nastavení**.

## Synchronizace

Data se slaďují přes soubor `data.json` v samostatném **soukromém** repozitáři `kde-to-je-data`.

1. V aplikaci otevři **Nastavení → Synchronizace zařízení** a odkazem vytvoř token (fine-grained). Povol mu jen repozitář `kde-to-je-data` a oprávnění **Contents: Read and write**.
2. Token vlož do aplikace. Totéž zopakuj na každém zařízení, nejlépe s vlastním tokenem.

Aplikace synchronizuje při otevření, dvě sekundy po změně a jinak každou minutu. Bez internetu funguje dál a změny doplní později. Když stejný záznam změní dvě zařízení, platí novější změna. Každá synchronizace je commit, takže se dá vrátit ke starší verzi, ale v historii zůstávají i smazané věci. Repozitář `kde-to-je-data` proto nikdy nepřepínej na veřejný.

## Fotky a tipy bez cizích služeb

Nic z toho nepotřebuje klíč, účet ani placenou službu a fotky neopustí zařízení.

- **Věci z fotky:** v šuplíku dej **Přidat věci z fotky**, na věc na fotce klepni a vyber název. Rozpoznává model TinyCLIP přímo v prohlížeči. Zná přes 230 běžných věcí a plete se, proto jen nabízí. Napoprvé se stáhne asi 45 MB, pak funguje i bez internetu.
- **Místnost z fotek:** vyfotíš stěnu, srovnáš její čtyři rohy a zadáš rozměry. Skříně najde model D-FINE v zařízení (napoprvé asi 27 MB) a z geometrie fotky se spočítá jejich poloha a velikost. Každá stěna se fotí zvlášť.
- **Skříň z fotky:** z čelní fotky se odhadnou hrany mezi šuplíky, čáry doladíš a podle změřené výšky se spočítají přihrádky.
- **Tipy:** když věc není zapsaná, aplikace podle slovníku nabídne místa, kde máš podobné věci.

Licence modelu a knihovny jsou v `model/LICENCE.md`.

## Instalace a aktualizace

Aplikaci jde nainstalovat z prohlížeče: nabídne to sama, nebo **Nastavení → Aplikace → Nainstalovat**. Na iPhonu Safari → Sdílet → Přidat na plochu, a to dřív, než začneš zapisovat, protože aplikace na ploše má data oddělená od Safari.

Novou verzi hledá při spuštění, po návratu do aplikace a každou půlhodinu. Hned po spuštění ji zapne sama, jinak nabídne **Aktualizovat**. Data při tom zůstanou.

## Vývoj

```
npm start   # http://localhost:8000
npm test
npm run verze   # před commitem, jinak se změna do telefonů nedostane
```
