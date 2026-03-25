/**
 * 🎮 Lego Robot Remote Control!
 *
 * Button A = Go Forward
 * Button B = Go Backward
 * Both buttons = Stop
 * Tilt left/right = Steer!
 *
 * The micro:bit LED shows which direction you're going.
 */

// Show a heart on startup so we know it's working
basic.showIcon(IconNames.Heart)
basic.pause(1000)

// Main loop — runs forever
basic.forever(function () {
    let speed = 0
    let steer = 0

    // ── Buttons control speed ──
    if (input.buttonIsPressed(Button.A) && input.buttonIsPressed(Button.B)) {
        // Both buttons = emergency stop!
        speed = 0
    } else if (input.buttonIsPressed(Button.A)) {
        // Button A = forward
        speed = 60
    } else if (input.buttonIsPressed(Button.B)) {
        // Button B = backward
        speed = -60
    } else {
        // No button = coast to stop
        speed = 0
    }

    // ── Tilt controls steering ──
    // Tilting the micro:bit left/right steers the robot
    // acceleration(X) ranges from -1023 (hard left) to +1023 (hard right)
    // We map it to -100..+100 for the robot
    steer = Math.map(input.acceleration(Dimension.X), -1023, 1023, -100, 100)

    // Dead zone: ignore tiny tilts (reduces jitter when holding still)
    if (Math.abs(steer) < 15) {
        steer = 0
    }

    // ── Send to the robot! ──
    pybricksble.broadcastSpeedSteer(1, speed, steer)

    // ── Show direction on the LED display ──
    if (speed > 0 && steer > 20) {
        basic.showArrow(ArrowNames.NorthEast)
    } else if (speed > 0 && steer < -20) {
        basic.showArrow(ArrowNames.NorthWest)
    } else if (speed > 0) {
        basic.showArrow(ArrowNames.North)
    } else if (speed < 0 && steer > 20) {
        basic.showArrow(ArrowNames.SouthEast)
    } else if (speed < 0 && steer < -20) {
        basic.showArrow(ArrowNames.SouthWest)
    } else if (speed < 0) {
        basic.showArrow(ArrowNames.South)
    } else if (steer > 20) {
        basic.showArrow(ArrowNames.East)
    } else if (steer < -20) {
        basic.showArrow(ArrowNames.West)
    } else {
        // Stopped — show a square
        basic.showLeds(`
            . . . . .
            . # # # .
            . # . # .
            . # # # .
            . . . . .
            `)
    }

    // Update 10 times per second
    basic.pause(100)
})
