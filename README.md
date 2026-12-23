# Povyčítálek

Povyčítálek je aplikace pro Android, která při hraní D&D počítá úspěšné hody pro sílu, obratnost, odolnost, inteligenci, charisma, zručnost, vůli a postřeh. Sleduje také manu, peníze a cestovní jídlo.

## Instalace

Stáhni si [Povyčítálek.apk](https://github.com/BossaNoha/Povycitalek/releases/latest/download/Povycitalek.apk) do telefonu s Androidem a otevři ho. Pokud Android požádá o povolení instalace z tohoto zdroje, potvrď ho v nastavení.

## Ovládání

- Každé počítadlo začíná na nule. Klepnutím na vlastnost přičteš jeden bod.
- Manu, mince a cestovní jídlo upravíš přímo na hlavní obrazovce tlačítky **−1** a **+1**. Změny se hned ukládají.
- Každá postava má vlastní mince. Původní zůstatek peněz se převede na stejný počet zlatých. Stříbrné a měděné začínají na nule.
- Mince a cestovní jídlo upravíš jen na hlavní obrazovce. Mince se směňují automaticky. **1 zlatý = 10 stříbrných = 100 měděných**. Když máš jen jeden zlatý a odečteš jeden měděný, zbude ti 9 stříbrných a 9 měděných.
- V **Ruční úpravě** nastavíš maximum many. Na hlavní obrazovce vidíš aktuální stav a maximum (např. **mana · 3 / 8**). Zvýšení maxima manu nedoplní. Pokud uložíš nižší maximum, než kolik many máš, aktuální stav se sníží na nové maximum. U starších postav se původní mana použije i jako maximum, nejméně však nula.
- V nabídce **Ruční úprava** můžeš body přičítat i odečítat. Tlačítkem **Uložit** změny potvrdíš, tlačítkem **Zrušit** je zahodíš.
- Hodnoty se ukládají přímo v telefonu a zůstanou uložené po zavření aplikace. Aplikace funguje offline.

## Postavy a volitelná počítadla

V **Nastavení** vyber postavu klepnutím na její jméno. Aplikace si poslední výběr pamatuje. Původní hodnoty najdeš u **Postavy 1**. Zadej jméno a zvol **Přejmenovat aktivní postavu** nebo **Přidat a přepnout**. Nová postava začíná s nulovými hodnotami.

Vybraná postava je modrá. Na jinou přepneš klepnutím na její šedé tlačítko. Volba **Odstranit vybranou postavu** vyžaduje dvě potvrzení. S postavou se smažou i její počítadla, nastavení a inventář. Po odstranění poslední postavy vznikne nová prázdná postava.

Každé postavě můžeš samostatně zapnout **ingredience** a **součástky**. Ve výchozím stavu jsou obě počítadla vypnutá. Vypnutím se počítadlo skryje i v ruční úpravě a jeho hodnota zůstane uložená.

Zapnutím počítadla se v inventáři zobrazí chráněná kategorie i při vypnuté kategorizaci. Obsahuje **Basic ingredience** nebo **Basic součástky** a můžeš do ní přidávat vlastní položky. Kategorii ani základní položku nelze odstranit. Vypnutím počítadla se kategorie skryje a její obsah zůstane uložený.

Hlavní obrazovka ukazuje součet všech kusů v kategorii. Tlačítka **+1** a **−1** i ruční úprava mění jen základní položku. Pokud máš například 3 kusy máty a žádné Basic ingredience, počítadlo ukáže 3 a **−1** bude neaktivní. Mátu odečteš přímo v inventáři.

## Inventář

V **Nastavení** má každá postava vlastní přepínač **Kategorizovat inventář**. Ve výchozím stavu je zapnutý. Přímo v inventáři můžeš použít **Přidat bez kategorie**. Po vypnutí kategorií uvidíš všechny předměty v jednom seznamu. Nové předměty zůstanou bez kategorie a po opětovném zapnutí se obnoví původní členění.

Každá postava má vlastní **Inventář**. Na hlavní obrazovce ho otevři, zadej název kategorie a klepni na **Vytvořit kategorii**. V otevřené kategorii můžeš přidávat předměty nebo kategorii přejmenovat. Číslo v závorce u kategorie udává počet různých položek.

Nový předmět začíná na jednom kusu. Počet upravíš tlačítky **−1** a **+1**. Při nule předmět zůstane v seznamu. Odstranění předmětu i celé kategorie vyžaduje potvrzení. S kategorií se smažou všechny předměty uvnitř.

K předmětu můžeš připsat víceřádkový popis při vytvoření nebo později tlačítkem **Přidat popis**. Pro změnu zvol **Upravit popis**. Popis odstraníš vymazáním textu a klepnutím na **Uložit popis**.

## Kniha receptů na lektvary

V **Nastavení** zapni knihu pro vybranou postavu. Na hlavní obrazovce otevři **Knihu receptů na lektvary** a zvol **Nový recept**. Zadej název lektvaru a ke každé ingredienci potřebný počet kusů. Recepty můžeš upravovat i mazat. Vypnutím knihy se recepty nesmažou.

Při zapnutých ingrediencích vidíš **Mám / potřebuji**. Pokud máš v kategorii Ingredience 2 kusy máty a recept vyžaduje 3, uvidíš **2 / 3**. Názvy se porovnávají bez ohledu na velikost písmen. Chybějící ingredience má stav nula. Bez zapnutých ingrediencí vidíš jen potřebné množství. Kniha zásoby nemění.
