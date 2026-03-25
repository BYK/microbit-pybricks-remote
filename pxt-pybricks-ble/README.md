# pxt-pybricks-ble

A MakeCode extension that lets a BBC micro:bit v2 broadcast data to
[Pybricks](https://pybricks.com/)-powered LEGO hubs using BLE advertising.

## What this does

This extension sends BLE advertising packets in the exact format that
Pybricks hubs expect. The hub receives the data using `hub.ble.observe()` —
no pairing, no connection, no bridge device required.

## Quick start

### micro:bit side (MakeCode)

```blocks
basic.forever(function () {
    let speed = 0
    let steer = 0
    if (input.buttonIsPressed(Button.A)) {
        speed = 60
    } else if (input.buttonIsPressed(Button.B)) {
        speed = -60
    }
    steer = Math.map(input.acceleration(Dimension.X), -1023, 1023, -100, 100)
    pybricksble.broadcastSpeedSteer(1, speed, steer)
    basic.pause(100)
})
```

### LEGO hub side (Pybricks Python)

```python
from pybricks.hubs import MoveHub  # or CityHub, TechnicHub, etc.
from pybricks.pupdevices import Motor
from pybricks.parameters import Port, Color
from pybricks.tools import wait

hub = MoveHub(observe_channels=[1])
left = Motor(Port.A)
right = Motor(Port.B)

while True:
    data = hub.ble.observe(1)
    if data is None:
        left.stop()
        right.stop()
        hub.light.on(Color.RED)
    else:
        speed, steer = data
        hub.light.on(Color.GREEN)
        left.dc(max(-100, min(100, speed + steer)))
        right.dc(max(-100, min(100, speed - steer)))
    wait(100)
```

## Blocks

### Broadcast speed and steer

![broadcast block](icon.png)

`pybricksble.broadcastSpeedSteer(channel, speed, steer)`

Sends two values (speed and steering) that the hub receives as a tuple.

### Broadcast a single number

`pybricksble.broadcastNumber(channel, value)`

Sends a single integer value.

### Broadcast an array

`pybricksble.broadcastArray(channel, [v1, v2, v3])`

Sends multiple integer values as a tuple.

### Stop broadcasting

`pybricksble.stop()`

Stops BLE advertising. The hub's `observe()` will return `None` after ~1 second.

## How it works

The extension crafts BLE advertising packets with:
- **AD Type**: `0xFF` (Manufacturer Specific Data)
- **Company ID**: `0x0397` (LEGO Systems A/S)
- **Channel**: 1 byte (must match `observe_channels` on the hub)
- **Values**: Pybricks encoding — each value has a 1-byte header `(type << 5 | length)` followed by little-endian data

This is the exact same protocol Pybricks hubs use for hub-to-hub communication
via `hub.ble.broadcast()` and `hub.ble.observe()`.

## Requirements

- **BBC micro:bit v2** (v1 is NOT supported — it uses a different BLE stack)
- **LEGO hub with Pybricks firmware** (Move Hub, City Hub, Technic Hub, Prime Hub, or Essential Hub)
- Pybricks firmware v3.3 or later (for broadcast/observe support)

## Supported targets

- `microbit` (v2 only)

## License

MIT

## Metadata

- for PXT/microbit
```package
pxt-pybricks-ble=github:YOUR_USERNAME/pxt-pybricks-ble
```
