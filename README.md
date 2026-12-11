<img src="icon.svg" width="64" alt="" />

# wiz-udp-controller

Find and control WiZ smart bulbs on your local network, straight over UDP. No cloud, no account, no app.

## Why it exists

I wrote the first version in 2023, when WiZ had no public local API. To control my bulbs from code I
watched the WiZ phone app talk to them in Wireshark. The traffic turned out to be small JSON messages over UDP:

- The app broadcasts a `registration` message to port **38899** with its own IP and MAC.
- From then on every bulb sends a `syncPilot` heartbeat to port **38900** with its full state.
- A `getPilot` message to port 38899 asks a bulb for its state, and a `setPilot` message changes it.

The fields in those messages are `state`, `dimming`, `temp`, `r`/`g`/`b`, `c`/`w`, `sceneId` and `speed`.
Each `sceneId` maps to one of the app's presets: 1 is Ocean, 32 is Steampunk. This package turns all of that
into a small library and a `wiz` command.

## Use it

Node 20 or newer, on the same network as the bulbs.

```sh
pnpm install
pnpm build
pnpm wiz discover
```

```
wiz discover             find the bulbs on this network
wiz watch                follow the bulbs' heartbeats live
wiz state <ip>           show what a bulb is doing
wiz on <ip>              turn a bulb on
wiz off <ip>             turn a bulb off
wiz dim <ip> <10-100>    set the brightness
wiz temp <ip> <kelvin>   set white temperature, 2200 to 6500
wiz color <ip> <#hex>    set a colour, like #ff8800
wiz scene <ip> <name>    play a scene, by name or number
wiz speed <ip> <10-200>  set the speed of a dynamic scene
wiz scenes               list the scenes
```

Add `--broadcast 192.168.0.255` when the machine has several networks and picks the wrong one.

## As a library

```ts
import { WizClient, color, dim } from 'wiz-udp-controller';

const client = new WizClient();
const [bulb] = await client.discover();
await client.set(bulb.address, { ...color('#ff8800'), ...dim(60) });
```

## Layout

| File              | What it does                                                                    |
| ----------------- | ------------------------------------------------------------------------------- |
| `src/protocol.ts` | The message shapes, the ports and safe encoding and decoding                    |
| `src/pilot.ts`    | Turns a command into `setPilot` fields and refuses values the bulb would reject |
| `src/scenes.ts`   | The scene names, by id                                                          |
| `src/network.ts`  | Finds the local IPv4 network and its broadcast address                          |
| `src/client.ts`   | `discover`, `state`, `set` and `watch` over UDP                                 |
| `src/cli.ts`      | The `wiz` command                                                               |

Tests run against a fake bulb on localhost: `pnpm test`.

Thanks to the Hubitat community thread on the WiZ driver, which helped decode the fields.
