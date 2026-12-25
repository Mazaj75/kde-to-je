# Kde to je

Webová aplikace na hledání věcí doma. Nakreslíš si plánek místnosti se skříněmi, zapíšeš, co je v kterém šuplíku, a při hledání uvidíš skříň na plánku i šuplík s výškou nad zemí.

Čisté HTML, CSS a JavaScript, bez sestavování a bez serveru.

## Zapnutí na GitHub Pages

1. **Settings → General → Danger Zone → Change visibility** a zvol **Public**. (Pages ze soukromého repozitáře vyžadují placený plán.)
2. **Settings → Pages → Build and deployment**: zdroj **Deploy from a branch**, větev **main**, složka **/ (root)**, **Save**.
3. Za chvíli poběží na `https://mazaj75.github.io/kde-to-je/`.

Každý další push do `main` se nasadí sám.

## Kde jsou data

Místnosti, skříně a věci se ukládají jen v prohlížeči daného zařízení, do repozitáře se nedostanou. Mezi telefonem a počítačem se samy nesynchronizují, přeneseš je přes **Nastavení → Uložit zálohu / Nahrát zálohu**. Zálohuj pravidelně: vymazání dat prohlížeče smaže i aplikaci.

## AI

Čtení fotek a tipy, kde věc může být, volají AI přímo z prohlížeče tvým vlastním klíčem. V aplikaci otevři **Nastavení**, vyber Google Gemini nebo Claude a vlož klíč API. Bez klíče funguje všechno ostatní.

- Klíč se ukládá jen do prohlížeče. **Nikdy ho nedávej do repozitáře.**
- Všechny tvoje projekty na `mazaj75.github.io` sdílejí jedno úložiště prohlížeče, takže kód z kteréhokoli z nich může klíč přečíst. Používej zvláštní klíč s nízkým limitem útraty.

## Na telefonu

Otevři stránku a přidej ji na plochu (iPhone: Safari → Sdílet → Přidat na plochu, Android: Chrome → ⋮ → Přidat na plochu). Pak se spouští jako aplikace a funguje i bez internetu, kromě AI. Na iPhonu to udělej dřív, než začneš zapisovat, protože aplikace na ploše má data oddělená od Safari.

## Vývoj

```
npm start   # http://localhost:8000
npm test
```
