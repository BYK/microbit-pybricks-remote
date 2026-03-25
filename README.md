# micro:bit → Pybricks Lego Boost Remote Control

Use a BBC micro:bit v2 as a wireless remote control for a LEGO Boost (Vernie)
robot running [Pybricks](https://pybricks.com/) firmware.

- **Tilt** the micro:bit to steer
- **Button A** = forward, **Button B** = backward
- **LED display** shows direction arrows
- **No signal** = robot stops automatically (safety!)

```
┌─────────────┐    BLE advertising    ┌──────────────────┐
│  micro:bit  │ ───────────────────▶  │  LEGO Boost Hub  │
│  (remote)   │  Pybricks broadcast   │  (Pybricks fw)   │
│             │   protocol on ch 1    │                  │
│ Buttons +   │                       │  Motor A (left)  │
│ Tilt sensor │                       │  Motor B (right) │
└─────────────┘                       └──────────────────┘
```

## How it works

The micro:bit sends BLE advertising packets containing speed and steering
data, encoded in the exact format that Pybricks hubs expect. The hub
passively scans for these packets using `hub.ble.observe()`. No pairing,
no Bluetooth connection, no bridge device — just one-way radio broadcast.

This uses the same protocol Pybricks uses for hub-to-hub communication.

## What you need

| Item | Notes |
|------|-------|
| BBC micro:bit **v2** | v1 won't work (different BLE stack) |
| LEGO Boost Move Hub (set 17101) | The Vernie robot or any Boost creation |
| Computer with Chrome browser | For Pybricks Code (code.pybricks.com) |
| Computer with MakeCode | For micro:bit programming (makecode.microbit.org) |
| Phone with [nRF Connect](https://www.nordicsemi.com/Products/Development-tools/nRF-Connect-for-mobile) app | For testing BLE advertisements (optional but recommended) |

## Setup guide

### Step 1: Flash Pybricks firmware on the LEGO hub (5 min)

1. Open **https://code.pybricks.com/** in Chrome
2. Click the ⚙️ gear icon → **"Install Pybricks Firmware"**
3. Select **"LEGO BOOST Move Hub"**
4. Put the hub in DFU mode:
   - Turn the hub **off**
   - **Hold** the green button
   - While holding, press the green button briefly to turn **on**
   - The LED flashes **pink/violet** → it's in DFU mode
5. Follow the on-screen prompts, wait ~2 minutes
6. ✅ **Verify**: Hub boots with a blue LED heartbeat pulse

### Step 2: Upload the hub program (2 min)

1. In **https://code.pybricks.com/**, click the Bluetooth icon to connect to the hub
2. Copy the contents of [`pybricks-hub/main.py`](pybricks-hub/main.py) into the editor
3. Click ▶️ to run — the hub light turns blue and prints "Waiting for micro:bit signal..."
4. ✅ **Verify**: Hub LED is blue, serial output shows "ready"

### Step 3: Set up the MakeCode extension (one-time, parent does this)

The `pxt-pybricks-ble` extension needs to be published as a GitHub repository
so MakeCode can import it:

1. Create a new GitHub repo (e.g., `your-username/pxt-pybricks-ble`)
2. Upload the contents of the [`pxt-pybricks-ble/`](pxt-pybricks-ble/) folder:
   - `pxt.json` — extension manifest
   - `pybricks.ts` — TypeScript API with block definitions
   - `pybricks.cpp` — C++ shim for raw BLE advertising
   - `README.md` — extension documentation
   - `test.ts` — test file

### Step 4: Create the micro:bit remote control program (5 min)

1. Open **https://makecode.microbit.org/**
2. Create a new project
3. Click ⚙️ → **Extensions** → paste your GitHub repo URL
4. The "Pybricks BLE" blocks appear in the toolbox (orange, WiFi icon)
5. Copy the code from [`example-remote/main.ts`](example-remote/main.ts) or build it with blocks:

**Using blocks:**

| Block | Value |
|-------|-------|
| `on start` | `show icon ❤️` |
| `forever` | (see below) |

Inside `forever`:
1. Set `speed` to `0`, `steer` to `0`
2. `if button A pressed` → `speed = 60`
3. `else if button B pressed` → `speed = -60`
4. `set steer to map(acceleration X, -1023, 1023, -100, 100)`
5. **`broadcast channel 1 speed [speed] steer [steer]`** ← the Pybricks BLE block!
6. Show arrow based on direction
7. `pause 100 ms`

5. Download to the micro:bit

### Step 5: Test! 🎮

1. Power on the LEGO hub (run the Pybricks program)
2. Power on the micro:bit (it shows a heart, then direction arrows)
3. Press **Button A** → robot goes forward, hub LED turns green
4. Press **Button B** → robot goes backward, hub LED turns orange
5. **Tilt** left/right → robot steers!
6. Release everything → robot stops, hub LED turns cyan
7. Turn off micro:bit → hub LED turns red (safety stop after ~1 second)

## Troubleshooting

| Problem | Cause | Fix |
|---------|-------|-----|
| Hub stays red, `observe()` returns `None` | micro:bit not broadcasting, or channel mismatch | Make sure both use channel `1`. Check that the extension compiled (MakeCode shows no errors). |
| MakeCode won't compile the extension | C++ shim issue | Try removing and re-adding the extension. Make sure you're targeting micro:bit v2. |
| Hub sees data but motors don't move | Speed values are 0 | Add `print(data)` to the hub code to debug. Check if buttons work. |
| Steering is inverted | Accelerometer axis orientation | Swap the sign: change `steer` to `-steer` in the micro:bit code. |
| Latency feels high | Update rate | Reduce `pause(100)` to `pause(50)` on the micro:bit. The hub polls every 50ms. |
| Short range | BLE TX power | Default range is ~5-10m indoors. This is a BLE advertising limitation. |

## Critical test: verify the BLE advertisement format

Before debugging the full system, verify the micro:bit is actually emitting
the correct BLE packets:

1. Install the **nRF Connect** app on your phone
2. Open the scanner — look for a device advertising with no name
3. Tap on it → check the **Raw Advertising Data**
4. You should see bytes matching: `XX FF 97 03 01 61 xx 61 xx`
   - `XX` = length byte
   - `FF` = Manufacturer Specific Data type
   - `97 03` = LEGO Company ID (little-endian)
   - `01` = channel 1
   - `61 xx` = int8 header (0x61) + speed value
   - `61 xx` = int8 header (0x61) + steer value

If you see Eddystone or standard micro:bit advertising instead, the C++ shim
isn't being called — the extension may not have compiled correctly.

## Project structure

```
microbit-pybricks-remote/
├── README.md                    ← You are here
├── pxt-pybricks-ble/           ← MakeCode extension (publish to GitHub)
│   ├── pxt.json                  Extension manifest
│   ├── pybricks.ts               TypeScript API + block definitions
│   ├── pybricks.cpp              C++ shim for raw BLE advertising
│   ├── test.ts                   Test program
│   └── README.md                 Extension docs
├── pybricks-hub/               ← Pybricks program for the LEGO hub
│   └── main.py                   Remote control receiver
└── example-remote/             ← Example MakeCode program for the child
    └── main.ts                   Tilt + buttons remote control
```

## Protocol details

The Pybricks broadcast protocol uses BLE Manufacturer Specific Data:

```
BLE Advertising Data:
┌────────┬──────┬───────────┬─────────┬──────────────────────────┐
│ Length  │ 0xFF │ 0x97 0x03 │ Channel │ [header1][data1][h2][d2] │
│ (1 B)  │      │ LEGO CID  │ (1 B)   │ ... encoded values ...   │
└────────┴──────┴───────────┴─────────┴──────────────────────────┘
```

Value encoding (each value):
- **Header byte**: `(type << 5) | data_length`
- **Type 3** (Int): 1, 2, or 4 bytes, little-endian, signed
- **Type 4** (Float): 4 bytes, IEEE 754 single precision
- **Type 1** (True): 0 data bytes
- **Type 2** (False): 0 data bytes

For speed=60, steer=30 on channel 1:
```
[08] [FF] [97 03] [01] [61 3C] [61 1E]
 len  mfg  LEGO    ch1  int=60  int=30
```

Max payload: 26 bytes (31 byte BLE ad limit − 5 bytes overhead).

## Fallback options

If the MakeCode C++ extension doesn't work (SoftDevice conflicts):

1. **Custom MicroPython firmware**: Build upstream MicroPython for nRF52833
   with the `bluetooth` module. Same protocol, Python instead of blocks.
   Child uses [Thonny](https://thonny.org/) instead of MakeCode.

2. **LEGO Powered Up Remote** (set 88010, ~$25): Works with Pybricks
   natively via `from pybricks.pupdevices import Remote`. Zero custom code
   on the remote side. Not a micro:bit project, but gets you driving today.

## License

MIT
