<div id="haut"></div>

# Running the web app

<a href="../../README.en.md"><picture><source media="(prefers-color-scheme: dark)" srcset="img/boutons/projet-dark.svg"><img src="img/boutons/projet.svg" alt="Project page" height="40"></picture></a>&nbsp; <a href="../application.md"><picture><source media="(prefers-color-scheme: dark)" srcset="img/boutons/francais-dark.svg"><img src="img/boutons/francais.svg" alt="Français" height="40"></picture></a>&nbsp; <a href="application.md"><picture><source media="(prefers-color-scheme: dark)" srcset="img/boutons/english-actif-dark.svg"><img src="img/boutons/english-actif.svg" alt="English" height="40"></picture></a>

Starting the server, connecting a module, testing the pages. The pages themselves are in French.

## Who talks to whom

| Who | Talks to | For | Port |
|---|---|---|---|
| **The browser** | the server, both ways | the pages, the commands and the state of the modules | 8080 |
| **Each module** | the server, both ways | the MQTT messages: commands, answers, state | 1883 |
| **Each module** | the server | downloading an update | 8081 |

The modules do not talk to each other. The browser only talks directly to a module for its first setup, over Bluetooth or on the module's own settings page.

## Starting it

Node.js 22.19 or later is needed (`nodejs.org`).

```sh
cd tools/banc
npm ci --ignore-scripts      # once only
npm start
```

Without hardware, a simulated module starts in a second terminal. Its number is `MC-ST-FA0001` and its code `12345678`:

```sh
cd tools/banc
npm run faux-module
```

Then open this address in a browser:

```text
http://localhost:8080/poste/boitiers.html
```

With `?demo=1` added at the end, the page shows ten made-up modules, with nothing plugged in.

## Adding a module

First setup goes over Bluetooth, in Chrome or Edge, with **Ajouter un module** (add a module) at the top right. The page finds the module, then asks for three things: its eight-digit code, the Wi-Fi to join and a name.

**The code** is drawn at random the first time the module starts, then never changes. The module shows it at every start on its serial port (`python -m platformio device monitor`), and nowhere else. Write it on a label stuck to the module: this is the "code de l'étiquette" (code on the label) the page asks for.

<p align="center">
  <a href="../img/interface/ajouter-code.png?raw=true"><img src="../img/web/interface/ajouter-code.webp" alt="Window for adding a module: entering the eight-digit code" width="32%"></a>
  <a href="../img/interface/ajouter-wifi.png?raw=true"><img src="../img/web/interface/ajouter-wifi.webp" alt="Window for adding a module: list of Wi-Fi networks" width="32%"></a>
  <a href="../img/interface/ajouter-pret.png?raw=true"><img src="../img/web/interface/ajouter-pret.webp" alt="Window for adding a module: the module is ready, field for its name" width="32%"></a>
</p>
<p align="center"><em>Figure 1. Adding a module: its eight-digit code, the Wi-Fi network picked among those it can hear, then its name once it is connected to the server.</em></p>

Without Bluetooth, on an iPhone for instance, a module that knows no Wi-Fi creates its own network, with a settings page.

## Other screens

<p align="center"><a href="../img/interface/boitier-hors-ligne.png?raw=true"><img src="../img/web/interface/boitier-hors-ligne.webp" alt="The box of an offline module, grey picture and lights out" width="100%"></a></p>
<p align="center"><em>Figure 2. Module offline: the picture turns grey and the lights go out.</em></p>

<p align="center"><a href="../img/interface/boitier-mise-a-jour.png?raw=true"><img src="../img/web/interface/boitier-mise-a-jour.webp" alt="The second panel open during an update, progress shown on the display" width="100%"></a></p>
<p align="center"><em>Figure 3. An update in progress, in demo mode: the display shows how far it has got.</em></p>

<p align="center"><a href="../img/interface/pupitre.png?raw=true"><img src="../img/web/interface/pupitre.webp" alt="The first console, with the 3D model of the switch and its buttons" width="100%"></a></p>
<p align="center"><em>Figure 4. The first console, with the live 3D model.</em></p>

<p align="center"><a href="../img/interface/banc.png?raw=true"><img src="../img/web/interface/banc.webp" alt="The test bench page, with the list of messages exchanged" width="100%"></a></p>
<p align="center"><em>Figure 5. The test bench page: commands sent to a simulated module and its replies.</em></p>

## The tests

Those of the pages and of the server run from the root of the repository:

```sh
node tools/poste/regles.test.js     # 29 tests: what the page shows
node tools/poste/gestes.test.js     # 12 tests: holding, stopping
node tools/banc/securite.js         # 311 checks of the server
```

## The detailed guides

The server, its settings and its test bench; the driving pages; the first console, in 3D. These guides are in French.

<a href="../../tools/banc/README.md"><picture><source media="(prefers-color-scheme: dark)" srcset="img/boutons/banc-dark.svg"><img src="img/boutons/banc.svg" alt="Server and test bench" height="40"></picture></a>&nbsp; <a href="../../tools/poste/README.md"><picture><source media="(prefers-color-scheme: dark)" srcset="img/boutons/poste-dark.svg"><img src="img/boutons/poste.svg" alt="Driving console" height="40"></picture></a>&nbsp; <a href="../../tools/pupitre/README.md"><picture><source media="(prefers-color-scheme: dark)" srcset="img/boutons/pupitre-dark.svg"><img src="img/boutons/pupitre.svg" alt="First console" height="40"></picture></a>

<a href="../../README.en.md"><picture><source media="(prefers-color-scheme: dark)" srcset="img/boutons/projet-dark.svg"><img src="img/boutons/projet.svg" alt="Project page" height="40"></picture></a>&nbsp; <a href="#haut"><picture><source media="(prefers-color-scheme: dark)" srcset="img/boutons/haut-dark.svg"><img src="img/boutons/haut.svg" alt="Back to top" height="40"></picture></a>
