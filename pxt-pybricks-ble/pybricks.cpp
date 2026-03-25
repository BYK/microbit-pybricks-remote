/**
 * C++ shim for Pybricks BLE broadcasting on BBC micro:bit v2.
 *
 * This uses the CODAL/nRF5 SDK advertising infrastructure to emit
 * non-connectable BLE advertisements containing Manufacturer Specific Data
 * with the LEGO Company ID (0x0397). Pybricks hubs can receive this data
 * via their hub.ble.observe() API.
 *
 * The approach mirrors how CODAL's own Eddystone support works:
 * stop advertising → reconfigure with new payload → restart advertising.
 * We reuse the same global advertising handle (m_adv_handle) that CODAL owns.
 */

#include "pxt.h"
#include "MicroBit.h"
#include "ble.h"
#include "ble_advdata.h"

// These are defined in CODAL's MicroBitBLEManager.cpp as static globals.
// We need access to them to reconfigure the shared advertising set.
// They're declared as static in the CODAL .cpp file, so we can't extern them.
// Instead we manage our own advertising handle.

namespace pybricksble {

    // Our own advertising state, separate from CODAL's default advertising.
    // The SoftDevice supports a limited number of advertising sets.
    // On nRF52833 with S113/S140, we get at least 1 set.
    // CODAL uses the first handle; we'll try to reconfigure it.
    static uint8_t adv_handle = BLE_GAP_ADV_SET_HANDLE_NOT_SET;
    static uint8_t enc_advdata[BLE_GAP_ADV_SET_DATA_SIZE_MAX];
    static bool is_broadcasting = false;
    static bool initialized = false;

    /**
     * Internal: stop CODAL's default advertising and reconfigure
     * the advertising set for Pybricks broadcasting.
     */
    static void ensureInitialized() {
        if (initialized) return;

        // Stop CODAL's default advertising so we can take over
        // the advertising handle for our custom payload.
        auto bleManager = codal::MicroBitBLEManager::getInstance();
        if (bleManager) {
            bleManager->stopAdvertising();
            bleManager->setAdvertiseOnDisconnect(false);
        }

        initialized = true;
    }

    /**
     * Set raw BLE advertising data and start non-connectable broadcasting.
     *
     * The buffer must contain a complete, pre-encoded BLE advertising data
     * structure (AD length + AD type + AD data). The TypeScript layer is
     * responsible for encoding the Pybricks broadcast format.
     *
     * @param data Buffer containing the raw advertising data bytes.
     */
    //% blockId=pybricksble_set_advertising_data
    void setAdvertisingData(Buffer data) {
        ensureInitialized();

        // Validate input
        if (!data || data->length == 0 || data->length > BLE_GAP_ADV_SET_DATA_SIZE_MAX) {
            return;
        }

        // Copy the pre-encoded advertising data into our static buffer
        uint16_t len = data->length;
        memcpy(enc_advdata, data->data, len);

        // Prepare the advertising data structure
        ble_gap_adv_data_t gap_adv_data;
        memset(&gap_adv_data, 0, sizeof(gap_adv_data));
        gap_adv_data.adv_data.p_data = enc_advdata;
        gap_adv_data.adv_data.len = len;

        if (!is_broadcasting) {
            // First time: configure a new advertising set
            ble_gap_adv_params_t adv_params;
            memset(&adv_params, 0, sizeof(adv_params));

            // Non-connectable, non-scannable — pure broadcast beacon.
            // This matches what Pybricks hubs emit and expect.
            adv_params.properties.type = BLE_GAP_ADV_TYPE_NONCONNECTABLE_NONSCANNABLE_UNDIRECTED;

            // 100ms interval matches Pybricks' observe() polling rate
            adv_params.interval = MSEC_TO_UNITS(100, UNIT_0_625_MS);
            adv_params.duration = 0;  // advertise indefinitely
            adv_params.primary_phy = BLE_GAP_PHY_1MBPS;
            adv_params.filter_policy = BLE_GAP_ADV_FP_ANY;

            uint32_t err = sd_ble_gap_adv_set_configure(&adv_handle, &gap_adv_data, &adv_params);
            if (err != NRF_SUCCESS) return;

            err = sd_ble_gap_adv_start(adv_handle, BLE_CONN_CFG_TAG_DEFAULT);
            if (err != NRF_SUCCESS) return;

            is_broadcasting = true;
        } else {
            // Already broadcasting: just update the advertising data.
            // Passing NULL for params keeps the current advertising parameters.
            sd_ble_gap_adv_set_configure(&adv_handle, &gap_adv_data, NULL);
        }
    }

    /**
     * Stop Pybricks BLE broadcasting.
     */
    //% blockId=pybricksble_stop_advertising
    void stopBroadcasting() {
        if (is_broadcasting && adv_handle != BLE_GAP_ADV_SET_HANDLE_NOT_SET) {
            sd_ble_gap_adv_stop(adv_handle);
            is_broadcasting = false;
        }
    }
}
