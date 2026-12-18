# ESP8266 Wiring Guide (Button Only)

| Component | NodeMCU / D1 Mini Pin | GPIO | Notes |
| --- | --- | --- | --- |
| Push button leg 1 | `D5` | `GPIO 14` | Uses internal `INPUT_PULLUP` |
| Push button leg 2 | `GND` | `GND` | Pulling `D5` to `GND` triggers the alert |

No buzzer, LED, or external pull-up resistor is required—the ESP8266's internal pull-up resistor keeps `D5` `HIGH` until the button is pressed.
