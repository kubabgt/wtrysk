# 🛢️ Wtrysk

Symulator robienia map do słynnych diesli. Wygląda jak dwa programy z warsztatu: edytor wsadów i hamownia. Zmieniasz wsad, wgrywasz, mierzysz na hamowni i czytasz log, żeby dojść do tego, która mapa trzyma dawkę. Wszystko bez ryzyka, że coś wybuchnie na parkingu.

### 👉 [Otwórz Wtrysk](https://kubabgt.github.io/wtrysk/)

![Edytor: hexdump, tabela mapy, widok 3D i 2D](img/zrzut.jpg)

![Hamownia: wyświetlacze, wykres ze stratami i tabela testów](img/hamownia.jpg)

## ✨ Co tu jest

**Samouczek**: 12 krótkich kroków od pomiaru serii do zaliczonego etapu 1. Podświetla, co kliknąć, i w razie czego zrobi krok za Ciebie.

**Edytor map**

- hexdump całego wsadu z zaznaczonymi mapami i lista map z adresami
- okna do przesuwania i układania, każde z widokiem Tekst, 2D i 3D
- zmiana o procent albo na wartość, interpolacja, przedłużanie trendu, cofanie i porównanie z oryginałem
- eksport i import pliku .bin z sumą kontrolną
- zapis do sterownika: hamownia mierzy to, co naprawdę wgrałeś

**Hamownia**

- auto 3D na rolkach: koła kręcą się z prędkością pomiaru, a przy zbyt bogatej dawce leci dym
- pomiar na żywo: prędkość, obroty, moc na kołach, spaliny, doładowanie i lambda
- wybieg, z którego wychodzi krzywa strat i moc silnika
- cztery testy na jednym wykresie, tabela wyników i wydruk
- log, który mówi, która mapa ogranicza dawkę
- większa turbina, dysze, chłodnica powietrza i mocniejsze sprzęgło

Ekrany są wzorowane na programach z warsztatów, ale projekt nie jest z nimi powiązany.

## 🚗 Silniki

| Silnik | Moc |
| --- | --- |
| VW 1.9 TDI | 110, 130 i 150 KM |
| BMW M47 | 136 i 150 KM |
| BMW M57 | 184, 218 i 272 KM |
| 1.9 JTD | 115 KM |
| 2.4 JTDm | 200 KM |

## 🤓 Jak to działa (w skrócie)

Dawka to najmniejsza z trzech wartości: tego, co chce kierowca, limitera momentu i limitera dymu. Turbina daje tyle powietrza, na ile pozwalają spaliny i jej wydajność, a cykl pracy liczy się co stopień obrotu wału.

Mapy seryjne są wyliczone tak, żeby silnik dał fabryczną moc i moment. Testy pilnują, żeby każdy z dziesięciu silników mieścił się w 4%.

⚠️ To **nie są** pliki z prawdziwych sterowników, a granice wytrzymałości części są przybliżone. Poza mapami plik .bin to przypadkowy wypełniacz. Nie wgrywaj tych liczb do auta.

## 📁 Co jest w folderach

| Gdzie | Co tam jest |
| --- | --- |
| `js/model.js` | fizyka silnika i turbiny |
| `js/silniki.js` | dane fabryczne silników |
| `js/edytor.js`, `js/okna.js`, `js/rysuj.js` | edytor map, okna i wykresy |
| `js/hamownia.js`, `js/pomiar.js` | hamownia, log i liczenie strat |
| `js/mapy.js` | opis map i zapis do pliku .bin |
| `js/stan.js`, `js/app.js` | wspólny stan i start programu |
| `js/auto3d.js`, `js/karoseria.js` | auto 3D w czystym WebGL i kształty nadwozi |
| `js/samouczek.js` | samouczek |
| `test/` | testy silników, zadań, pliku .bin i hamowni |
| `css/` | wygląd strony |
| `img/` | zrzuty do tego README |
| `index.html` | strona, od niej wszystko startuje |

## 🚀 Jak odpalić u siebie

Nic nie trzeba instalować ani budować, wystarczy zwykły serwer plików:

```
python -m http.server
```

i wchodzisz na http://localhost:8000. Testy (potrzebny Node): `npm test`.
