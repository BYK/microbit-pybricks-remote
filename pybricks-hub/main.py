"""
Lego Boost Vernie — Remote Control Receiver

This program runs on the LEGO Boost Move Hub with Pybricks firmware.
It receives speed and steering data from a BBC micro:bit v2 via
BLE advertising (Pybricks observe protocol).

Upload this via https://code.pybricks.com/

Controls:
  - micro:bit Button A = forward
  - micro:bit Button B = backward
  - micro:bit tilt left/right = steer
  - No signal for 1 second = safety stop (red light)
"""

from pybricks.hubs import MoveHub
from pybricks.pupdevices import Motor
from pybricks.parameters import Port, Color
from pybricks.tools import wait

# ── Configuration ──────────────────────────────────────────────
# Channel must match the micro:bit's broadcast channel
OBSERVE_CHANNEL = 1

# Motor ports on Vernie (default configuration)
LEFT_PORT = Port.A
RIGHT_PORT = Port.B

# ── Initialize ─────────────────────────────────────────────────
hub = MoveHub(observe_channels=[OBSERVE_CHANNEL])

left_motor = Motor(LEFT_PORT)
right_motor = Motor(RIGHT_PORT)

hub.light.on(Color.BLUE)
print("Vernie remote control ready!")
print("Waiting for micro:bit signal on channel", OBSERVE_CHANNEL, "...")

# ── Main loop ──────────────────────────────────────────────────
while True:
    # Receive broadcast data from the micro:bit
    # Returns None if no data received in the last ~1 second
    data = hub.ble.observe(OBSERVE_CHANNEL)

    if data is None:
        # ── No signal: safety stop ──
        left_motor.stop()
        right_motor.stop()
        hub.light.on(Color.RED)
    else:
        # ── Got data! ──
        speed, steer = data

        # Visual feedback based on driving state
        if abs(speed) > 50:
            hub.light.on(Color.YELLOW)  # Fast!
        elif speed > 0:
            hub.light.on(Color.GREEN)  # Forward
        elif speed < 0:
            hub.light.on(Color.ORANGE)  # Backward
        else:
            hub.light.on(Color.CYAN)  # Stopped but connected

        # Tank drive mixing:
        #   left_power  = speed + steer
        #   right_power = speed - steer
        # When steer > 0 (tilting right): left goes faster, right slower → turns right
        # When steer < 0 (tilting left):  right goes faster, left slower → turns left
        left_power = speed + steer
        right_power = speed - steer

        # Clamp to valid range (-100 to 100)
        left_power = max(-100, min(100, left_power))
        right_power = max(-100, min(100, right_power))

        # Drive!
        left_motor.dc(left_power)
        right_motor.dc(right_power)

    # Pybricks broadcasts update every ~100ms, no need to poll faster
    wait(50)
