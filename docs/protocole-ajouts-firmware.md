# Ajouts au protocole, pour la carte v1.0

Complète [`protocole.md`](protocole.md), qui n'est pas encore mis à jour. Rien ne change pour un kit de développement. Un serveur qui ignore ces champs continue de marcher avec une carte v1.0.

> [!IMPORTANT]
> Rien de ceci n'a tourné sur une carte v1.0, qui n'existe pas encore. C'est essayé sur PC, carte et vérin simulés, et compilé.

## `status`

`hw` vaut `devkit` (ESP32 nu, vérin simulé) ou `v1.0`.

## `state`

`fault` : dernier défaut du vérin, absent s'il n'y en a pas. Puis, sur la carte v1.0 seulement :

**`power`**

| Champ | Valeurs |
|---|---|
| `source` | `usb`, `battery` |
| `battery` | `ok`, `low`, `too_low` (plus de mouvement sur accus), `critical` (veille imminente), `unknown`, `absent`, `bad` |
| `level` | 0 à 100, estimation |
| `cells` | `[bas, haut]`, tension de chaque accu en volts |
| `unbalanced` | `true` : les deux accus sont trop différents |
| `calibrated` | `false` tant que la mesure n'est pas étalonnée ; la charge reste alors interdite |
| `charge` | `off`, `checking`, `testing`, `charging`, `paused`, `full`, `blocked`, `waiting`, `fault`, `waking` |
| `chargeReason` | `stopped`, `updating`, `not_calibrated`, `no_battery`, `cell_low`, `cell_bad`, `efuse`, `interlock`, `timeout`, `suspended`, `not_charging` |

**`actuator`** : les seuils du vérin et d'où ils viennent.

| Champ | Valeurs |
|---|---|
| `tune` | `none` (jamais réglé, valeurs sûres), `running`, `done`, `refused` (mesures incohérentes, valeurs sûres), `manual` (réglés par `set_actuator`) |
| `tuneReason` | Pourquoi le dernier auto-réglage n'a pas abouti ; oublié au redémarrage |
| `runMs`, `startMa`, `peakMa`, `meanMa`, `source` | Avec `done` seulement : ce qui a été mesuré. `meanMa` à 0 : trop faible pour être mesuré |
| `riseMa`, `endMa`, `stallPct`, `minTravelMs`, `maxRunMs` | Les seuils en service |

## `ack`

Un mouvement raté répond `failed`, `reason` : `actuator`, et `detail` :

| `detail` | Sens |
|---|---|
| `no_current` | Aucun courant, dans aucun sens : vérin débranché |
| `wire_lost` | Le même constat en pleine course : un fil vient de lâcher |
| `stalled` | Bloqué : courant trop fort, trop longtemps |
| `timeout` | Trop long |
| `too_fast` | En butée bien trop tôt pour une course entière |
| `driver` | La puce du pont signale un défaut |
| `efuse` | Le fusible électronique a coupé |
| `low_supply` | Accus trop faibles pendant l'effort |
| `current_sense` | La mesure du courant ne marche pas |
| `watchdog` | Le programme s'est figé, la garde a coupé le vérin |

La position devient alors `unknown`.

Raisons `rejected` nouvelles : `battery_low`, `battery_fault`, `busy` (première seconde sur accus), `tuning` (auto-réglage en cours : tout est refusé sauf `stop` et `get_state`).

## `event`

| Événement | Champs |
|---|---|
| `move_report` | `ok`, `fault`, `runMs`, `startMa` (moteur encore arrêté), `peakMa`, `meanMa`, `checks` (vérifications en route, 1 en temps normal), `source` |
| `actuator_fault` | `fault` |
| `actuator_tuned` | |
| `actuator_tune_failed` | `reason` |
| `battery_low`, `battery_critical`, `charge_done`, `efuse_fault` | |
| `charge_fault` | `reason` |

## `cmd`

Carte v1.0 seulement, avec le `code` d'appairage. Un kit répond `unknown_command`.

| Ordre | Champs | Effet |
|---|---|---|
| `tune_actuator` | | Lance l'auto-réglage. Répond `accepted`, puis `done` ou `failed` (`reason`) une demi-minute plus tard |
| `set_actuator` | `riseMa`, `endMa`, `stallPct`, `stallMs`, `minTravelMs`, `maxRunMs`, `invert` | Réglages à la main. Changer `invert` rend la position `unknown` |
| `calibrate` | `vbat`, `mid` en volts | Étalonne la mesure des accus avec deux valeurs lues au multimètre |
| `wake_battery` | | Réveille la protection des accus, une seule fois par branchement de l'USB. Refus : `not_needed`, `already_tried`, `moving`, `stopped` |

### L'auto-réglage

Il bouge la table : une demi-minute, cinq ou six mouvements. **La voie doit être libre.**

- **Il part tout seul une fois**, 15 secondes après l'allumage, tant qu'aucun réglage n'est enregistré, et en mode manuel seulement : en automatique, un train pourrait arriver sans prévenir. S'il n'a pas abouti pour une raison extérieure au vérin (vérin débranché, train, arrêt d'urgence, accus faibles), il est retenté au prochain allumage.
- **Refusé** (`rejected`) si un train est détecté (`train`), pendant l'arrêt d'urgence (`stopped`), une séquence (`sequence`) ou un mouvement (`moving`), ou si l'alimentation ne le permet pas.
- **Abandonné** (`failed`, mêmes raisons) si l'une de ces conditions apparaît en route. L'arrêt d'urgence coupe le vérin aussitôt. Un train laisse finir le mouvement déjà commencé, puis plus rien ne bouge : une table laissée à mi-course serait pire. Les réglages d'avant sont gardés.
- **Mesures incohérentes** : `current_range`, `overload`, `duration_range`, `unsteady`, `source_changed`, ou un défaut du vérin. Retour aux valeurs sûres ; il ne recommence pas de lui-même.

Le détail des calculs est dans [`verin-simulation.md`](verin-simulation.md).

## Mises à jour : un programme par carte

L'ordre `update` ne change pas. Une raison `failed` nouvelle : `board`, le programme est celui d'une autre carte.

- **Banc** : `/firmware.bin` reste celui du kit, `/firmware-v1.0.bin` est celui de la carte v1.0. `/maj` choisit selon le `hw` du module. Carte inconnue : `404`, `programme`.
- **Module** : chaque programme contient une étiquette (`MC-BOARD=v1.0;`). La carte v1.0 refuse un programme sans cette étiquette, donc celui du kit, même proposé par un banc plus ancien. Le kit accepte les programmes d'avant, qui n'en ont pas, et refuse celui de la carte v1.0.

Ce n'est pas une protection contre quelqu'un de malveillant, seulement contre une erreur.

## Ce que l'interface (`tools/poste`) pourrait ajouter

Rien n'est cassé sans cela : afficher `state.power` et `state.actuator`, traduire les `detail` et les raisons nouvelles, proposer un bouton « Régler le vérin » (avec le code, et « la voie est libre »).
