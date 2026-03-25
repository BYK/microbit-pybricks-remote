// Test file for pxt-pybricks-ble extension
// This runs in the MakeCode simulator (C++ shims are no-ops there)

basic.showIcon(IconNames.Heart)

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
