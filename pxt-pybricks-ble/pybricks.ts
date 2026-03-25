/**
 * Broadcast data to Pybricks-powered LEGO hubs using BLE advertising.
 *
 * This extension lets a BBC micro:bit v2 send data that a Pybricks hub
 * can receive via hub.ble.observe(channel). It uses the exact same BLE
 * advertising format that Pybricks hubs use for hub-to-hub communication.
 *
 * Protocol: BLE Manufacturer Specific Data (AD type 0xFF)
 *   - LEGO Company ID: 0x0397 (little-endian: 0x97, 0x03)
 *   - Channel: 1 byte (0-255, must match observe_channels on the hub)
 *   - Values: each encoded as [header][data...]
 *     - header = (type << 5) | data_length
 *     - type 3 = int (1, 2, or 4 bytes, little-endian, signed)
 *     - type 4 = float (4 bytes, little-endian)
 *     - type 1 = True (0 data bytes)
 *     - type 2 = False (0 data bytes)
 *     - type 5 = str (N bytes)
 *     - type 6 = bytes (N bytes)
 *
 * Max payload: 26 bytes (BLE advertising limit of 31 minus 5 bytes overhead).
 */

// Pybricks broadcast data type codes (must match pb_type_ble.c)
const enum PybricksDataType {
    //% block="True"
    True = 1,
    //% block="False"
    False = 2,
    //% block="Int"
    Int = 3,
    //% block="Float"
    Float = 4,
}

//% color="#F68B1F" icon="\uf1eb" weight=90
//% groups="['Broadcast', 'Advanced']"
namespace pybricksble {

    // C++ shim declarations (defined in pybricks.cpp)
    //% shim=pybricksble::setAdvertisingData
    function setAdvertisingData(data: Buffer): void {
        // Simulator stub — does nothing in the browser
        return;
    }

    //% shim=pybricksble::stopBroadcasting
    function _stopBroadcasting(): void {
        return;
    }

    /**
     * Encode an integer value in Pybricks broadcast format.
     * Uses the smallest representation that fits (1, 2, or 4 bytes).
     */
    function encodeInt(buf: Buffer, offset: number, value: number): number {
        // Clamp to 32-bit signed integer range
        value = Math.clamp(-2147483648, 2147483647, Math.trunc(value));

        if (value >= -128 && value <= 127) {
            // 1-byte int: header = (3 << 5) | 1 = 0x61
            buf.setNumber(NumberFormat.UInt8LE, offset, 0x61);
            buf.setNumber(NumberFormat.Int8LE, offset + 1, value);
            return offset + 2;
        } else if (value >= -32768 && value <= 32767) {
            // 2-byte int: header = (3 << 5) | 2 = 0x62
            buf.setNumber(NumberFormat.UInt8LE, offset, 0x62);
            buf.setNumber(NumberFormat.Int16LE, offset + 1, value);
            return offset + 3;
        } else {
            // 4-byte int: header = (3 << 5) | 4 = 0x64
            buf.setNumber(NumberFormat.UInt8LE, offset, 0x64);
            buf.setNumber(NumberFormat.Int32LE, offset + 1, value);
            return offset + 5;
        }
    }

    /**
     * Build the BLE advertising data buffer for a Pybricks broadcast.
     * This creates the complete AD structure including length, type, and
     * manufacturer-specific data.
     */
    function buildAdvData(channel: number, values: number[]): Buffer {
        // Pre-calculate total payload size
        // Each int value needs at most 5 bytes (1 header + 4 data)
        // Overhead: 2 (AD length + AD type) + 2 (Company ID) + 1 (channel) = 5
        // Max total: 31 bytes (BLE limit)
        const maxPayload = 26; // 31 - 5

        // First pass: calculate size needed for all values
        // (we'll use a generous buffer and trim)
        const tempBuf = pins.createBuffer(5 + maxPayload);
        let offset = 5; // Start writing values after the fixed header

        for (let i = 0; i < values.length; i++) {
            offset = encodeInt(tempBuf, offset, values[i]);
            if (offset > 5 + maxPayload) {
                // Payload too large — truncate
                break;
            }
        }

        const totalLen = offset; // Total bytes written

        // Now write the fixed header
        // AD Length: total bytes after this field
        tempBuf.setNumber(NumberFormat.UInt8LE, 0, totalLen - 1);
        // AD Type: Manufacturer Specific Data
        tempBuf.setNumber(NumberFormat.UInt8LE, 1, 0xFF);
        // LEGO Company ID (0x0397, little-endian)
        tempBuf.setNumber(NumberFormat.UInt8LE, 2, 0x97);
        tempBuf.setNumber(NumberFormat.UInt8LE, 3, 0x03);
        // Channel
        tempBuf.setNumber(NumberFormat.UInt8LE, 4, channel & 0xFF);

        // Return a trimmed buffer of exactly the right size
        return tempBuf.slice(0, totalLen);
    }

    /**
     * Broadcast speed and steering values to a Pybricks hub.
     * The hub must be initialized with observe_channels=[channel].
     *
     * On the hub, data = hub.ble.observe(channel) will return (speed, steer).
     *
     * @param channel the broadcast channel (0-255), must match the hub's observe_channels
     * @param speed motor speed (-100 to 100)
     * @param steer steering value (-100 to 100)
     */
    //% block="broadcast channel $channel speed $speed steer $steer"
    //% channel.defl=1 channel.min=0 channel.max=255
    //% speed.min=-100 speed.max=100 speed.defl=0
    //% steer.min=-100 steer.max=100 steer.defl=0
    //% weight=100
    //% group="Broadcast"
    export function broadcastSpeedSteer(channel: number, speed: number, steer: number): void {
        speed = Math.clamp(-100, 100, Math.round(speed));
        steer = Math.clamp(-100, 100, Math.round(steer));
        const buf = buildAdvData(channel, [speed, steer]);
        setAdvertisingData(buf);
    }

    /**
     * Broadcast a single number to a Pybricks hub.
     * The hub receives it as: data = hub.ble.observe(channel) → a single int.
     *
     * @param channel the broadcast channel (0-255)
     * @param value the number to broadcast (-2147483648 to 2147483647)
     */
    //% block="broadcast channel $channel value $value"
    //% channel.defl=1 channel.min=0 channel.max=255
    //% value.defl=0
    //% weight=90
    //% group="Broadcast"
    export function broadcastNumber(channel: number, value: number): void {
        const buf = buildAdvData(channel, [value]);
        setAdvertisingData(buf);
    }

    /**
     * Broadcast up to 4 numbers to a Pybricks hub.
     * The hub receives them as a tuple: data = hub.ble.observe(channel) → (a, b, c, d).
     *
     * @param channel the broadcast channel (0-255)
     * @param values array of numbers to broadcast (max ~6 int8 values or 4 int16 values)
     */
    //% block="broadcast channel $channel values $values"
    //% channel.defl=1 channel.min=0 channel.max=255
    //% weight=80
    //% group="Advanced"
    //% advanced=true
    export function broadcastArray(channel: number, values: number[]): void {
        const buf = buildAdvData(channel, values);
        setAdvertisingData(buf);
    }

    /**
     * Stop broadcasting to Pybricks hubs.
     * The hub's observe() will return None after ~1 second.
     */
    //% block="stop broadcasting"
    //% weight=70
    //% group="Broadcast"
    export function stop(): void {
        _stopBroadcasting();
    }
}
