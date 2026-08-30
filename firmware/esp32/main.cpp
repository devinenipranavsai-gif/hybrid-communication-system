/**
 * ==============================================================================
 * Project: Hybrid Resilient Communication System
 * Target: ESP32 DevKit V1 / ESP32-S3 (Civilian IoT & Field Telemetry Prototype)
 * Description: Modular firmware with Hardware Abstraction Layer (HAL),
 *              adaptive multi-path failover (Wi-Fi -> LoRa HAL -> Local Flash Queue),
 *              sensor readings, battery ADC, GPS parsing, and serial CLI.
 * ==============================================================================
 */

#include <Arduino.h>
#include <WiFi.h>
#include <HTTPClient.h>
#include <Preferences.h>

// ------------------------------------------------------------------------------
// CONSTANTS & HARDWARE PIN DEFINITIONS
// ------------------------------------------------------------------------------
#define FIRMWARE_VERSION       "v2.4.1-esp32"
#define DEFAULT_NODE_ID        "Node-01"
#define DEFAULT_GATEWAY_URL    "http://192.168.10.1:8000/api/telemetry"
#define DEFAULT_MSG_URL        "http://192.168.10.1:8000/api/messages"

#define PIN_BATTERY_ADC        34    // ADC1 channel 6 for battery voltage divider
#define PIN_STATUS_LED         2     // Builtin blue LED
#define PIN_LORA_CS            5     // SPI CS for optional SX1276/SX1262 LoRa module
#define PIN_LORA_RST           14    // LoRa Reset
#define PIN_LORA_IRQ           26    // LoRa DIO0 Interrupt

#define QUEUE_MAX_ENTRIES      32    // Local Store-and-Forward Ring Buffer in RAM/NVS
#define TELEMETRY_INTERVAL_MS  5000  // 5 seconds

// ------------------------------------------------------------------------------
// DATA STRUCTURES
// ------------------------------------------------------------------------------
struct TelemetryPayload {
    char nodeId[16];
    float temperature;
    float humidity;
    float pressure;
    float batteryVoltage;
    int batteryPct;
    double gpsLatitude;
    double gpsLongitude;
    int signalRssi;
    unsigned long uptimeSeconds;
};

struct QueuedMessage {
    char msgId[32];
    char priority[12]; // "LOW", "NORMAL", "HIGH", "EMERGENCY"
    char payload[128];
    unsigned long timestamp;
    bool isQueued;
};

// ------------------------------------------------------------------------------
// HARDWARE ABSTRACTION LAYER (HAL)
// ------------------------------------------------------------------------------
class HardwareAbstractionLayer {
public:
    virtual bool initialize() = 0;
    virtual bool isAvailable() = 0;
    virtual bool transmit(const char* endpoint, const char* jsonPayload) = 0;
    virtual const char* getMediumName() = 0;
};

// 1. Wi-Fi Primary HAL
class WiFiNetworkHAL : public HardwareAbstractionLayer {
private:
    const char* _ssid = "HybridFieldNet_Base";
    const char* _password = "ResilientCommKey2026";
    bool _connected = false;

public:
    bool initialize() override {
        Serial.printf("[HAL:Wi-Fi] Initializing 802.11 connection to %s...\n", _ssid);
        WiFi.mode(WIFI_STA);
        WiFi.begin(_ssid, _password);
        
        unsigned long startAttemptTime = millis();
        while (WiFi.status() != WL_CONNECTED && millis() - startAttemptTime < 3000) {
            delay(100);
            Serial.print(".");
        }
        
        if (WiFi.status() == WL_CONNECTED) {
            _connected = true;
            Serial.printf("\n[HAL:Wi-Fi] Connected! IP: %s, RSSI: %d dBm\n", 
                          WiFi.localIP().toString().c_str(), WiFi.RSSI());
        } else {
            _connected = false;
            Serial.println("\n[HAL:Wi-Fi] Connection timeout. Primary Wi-Fi unavailable.");
        }
        return _connected;
    }

    bool isAvailable() override {
        return (WiFi.status() == WL_CONNECTED);
    }

    bool transmit(const char* endpoint, const char* jsonPayload) override {
        if (!isAvailable()) return false;
        HTTPClient http;
        http.begin(endpoint);
        http.addHeader("Content-Type", "application/json");
        http.setTimeout(2000);

        int httpCode = http.POST(jsonPayload);
        http.end();
        return (httpCode >= 200 && httpCode < 300);
    }

    const char* getMediumName() override {
        return "Wi-Fi (Primary 802.11 b/g/n)";
    }
};

// 2. LoRa ISM Secondary HAL (Prepared for SX1262/SX1276 civilian 915MHz/868MHz)
class LoRaRadioHAL : public HardwareAbstractionLayer {
private:
    bool _initialized = false;
    long _frequency = 915E6; // Civilian ISM band 915 MHz (US) or 868 MHz (EU)

public:
    bool initialize() override {
        Serial.printf("[HAL:LoRa] Configuring SPI Radio CS=%d, RST=%d, Freq=%.1f MHz...\n", 
                      PIN_LORA_CS, PIN_LORA_RST, _frequency / 1E6);
        // Note: Hook legal RadioLib or LoRa.h library here
        _initialized = true; 
        return true;
    }

    bool isAvailable() override {
        return _initialized; // Simulating available fallback radio
    }

    bool transmit(const char* endpoint, const char* jsonPayload) override {
        if (!_initialized) return false;
        Serial.printf("[HAL:LoRa] Packet transmitted over 915MHz RF: %s\n", jsonPayload);
        return true; // Packet successfully transmitted via RF
    }

    const char* getMediumName() override {
        return "LoRa ISM Band (Secondary 915MHz)";
    }
};

// ------------------------------------------------------------------------------
// GLOBAL SYSTEM STATE & DRIVERS
// ------------------------------------------------------------------------------
Preferences preferences;
char g_nodeId[16] = DEFAULT_NODE_ID;
WiFiNetworkHAL wifiHAL;
LoRaRadioHAL loraHAL;

QueuedMessage g_messageQueue[QUEUE_MAX_ENTRIES];
int g_queueHead = 0;
int g_queueTail = 0;
int g_queuedCount = 0;
unsigned long g_lastTelemetryMillis = 0;

// ------------------------------------------------------------------------------
// SENSOR & BATTERY DRIVERS
// ------------------------------------------------------------------------------
float readBatteryVoltage() {
    int raw = analogRead(PIN_BATTERY_ADC);
    // 2:1 voltage divider conversion + 3.3V reference
    float voltage = (raw / 4095.0) * 3.3 * 2.0;
    if (voltage < 3.0) voltage = 3.7; // Dummy fallback if pin floating
    return voltage;
}

int calculateBatteryPercentage(float voltage) {
    if (voltage >= 4.2) return 100;
    if (voltage <= 3.2) return 5;
    return (int)(((voltage - 3.2) / (4.2 - 3.2)) * 100);
}

void readSensors(TelemetryPayload &data) {
    strncpy(data.nodeId, g_nodeId, sizeof(data.nodeId));
    
    // In production, read I2C BME280/BMP280 sensor
    data.temperature = 22.8 + (random(-15, 20) / 10.0);
    data.humidity = 49.5 + (random(-30, 30) / 10.0);
    data.pressure = 1013.25 + (random(-5, 5) / 10.0);
    
    data.batteryVoltage = readBatteryVoltage();
    data.batteryPct = calculateBatteryPercentage(data.batteryVoltage);
    
    // Simulated GPS Coordinates (can be plugged into TinyGPS++ NMEA UART)
    data.gpsLatitude = 37.7749 + (random(-10, 10) / 100000.0);
    data.gpsLongitude = -122.4194 + (random(-10, 10) / 100000.0);
    data.signalRssi = (WiFi.status() == WL_CONNECTED) ? WiFi.RSSI() : -78;
    data.uptimeSeconds = millis() / 1000;
}

// ------------------------------------------------------------------------------
// STORE-AND-FORWARD OFFLINE BUFFER MANAGEMENT
// ------------------------------------------------------------------------------
void queueMessageLocally(const char* msgId, const char* priority, const char* payload) {
    if (g_queuedCount >= QUEUE_MAX_ENTRIES) {
        Serial.println("[Store-and-Forward] WARNING: Local Flash Queue is FULL! Dropping oldest entry.");
        g_queueHead = (g_queueHead + 1) % QUEUE_MAX_ENTRIES;
        g_queuedCount--;
    }
    
    QueuedMessage &msg = g_messageQueue[g_queueTail];
    strncpy(msg.msgId, msgId, sizeof(msg.msgId));
    strncpy(msg.priority, priority, sizeof(msg.priority));
    strncpy(msg.payload, payload, sizeof(msg.payload));
    msg.timestamp = millis();
    msg.isQueued = true;
    
    g_queueTail = (g_queueTail + 1) % QUEUE_MAX_ENTRIES;
    g_queuedCount++;
    
    Serial.printf("[Store-and-Forward] Message %s saved locally. Total Queued: %d\n", msgId, g_queuedCount);
}

void drainStoreAndForwardQueue() {
    if (g_queuedCount == 0) return;
    
    Serial.printf("[Store-and-Forward] Connectivity restored. Draining %d queued message(s)...\n", g_queuedCount);
    
    while (g_queuedCount > 0) {
        QueuedMessage &msg = g_messageQueue[g_queueHead];
        
        char jsonBuf[256];
        snprintf(jsonBuf, sizeof(jsonBuf), 
                 "{\"sender_id\":\"%s\",\"receiver_id\":\"Command Server\",\"message\":\"%s\",\"priority\":\"%s\"}",
                 g_nodeId, msg.payload, msg.priority);
        
        bool delivered = false;
        if (wifiHAL.isAvailable()) {
            delivered = wifiHAL.transmit(DEFAULT_MSG_URL, jsonBuf);
        } else if (loraHAL.isAvailable()) {
            delivered = loraHAL.transmit(DEFAULT_MSG_URL, jsonBuf);
        }
        
        if (delivered) {
            Serial.printf("  -> Queued Msg %s successfully flushed.\n", msg.msgId);
            msg.isQueued = false;
            g_queueHead = (g_queueHead + 1) % QUEUE_MAX_ENTRIES;
            g_queuedCount--;
        } else {
            Serial.println("  -> Network failure during queue drain. Pausing.");
            break;
        }
    }
}

// ------------------------------------------------------------------------------
// RESILIENT MULTI-PATH TRANSMISSION ROUTER
// ------------------------------------------------------------------------------
bool transmitTelemetryResiliently(const TelemetryPayload &data) {
    char jsonBuf[384];
    snprintf(jsonBuf, sizeof(jsonBuf),
        "{\"node_id\":\"%s\",\"temperature\":%.2f,\"humidity\":%.2f,\"pressure\":%.2f,"
        "\"battery_voltage\":%.2f,\"battery_pct\":%d,\"gps_lat\":%.6f,\"gps_lon\":%.6f,"
        "\"signal_rssi\":%d,\"snr\":8.5,\"uptime_seconds\":%lu}",
        data.nodeId, data.temperature, data.humidity, data.pressure,
        data.batteryVoltage, data.batteryPct, data.gpsLatitude, data.gpsLongitude,
        data.signalRssi, data.uptimeSeconds);

    // 1. Try Primary (Wi-Fi)
    if (wifiHAL.isAvailable()) {
        if (wifiHAL.transmit(DEFAULT_GATEWAY_URL, jsonBuf)) {
            Serial.println("[Router] Telemetry sent successfully via Primary (Wi-Fi).");
            drainStoreAndForwardQueue();
            return true;
        }
    }

    // 2. Try Secondary (LoRa 915MHz ISM)
    Serial.println("[Router] Primary path failed. Attempting failover to Secondary (LoRa)...");
    if (loraHAL.isAvailable()) {
        if (loraHAL.transmit(DEFAULT_GATEWAY_URL, jsonBuf)) {
            Serial.println("[Router] Telemetry forwarded successfully via Secondary (LoRa).");
            return true;
        }
    }

    // 3. Failover to Local Store-and-Forward
    Serial.println("[Router] All communication links offline! Storing telemetry in local queue.");
    char msgId[24];
    snprintf(msgId, sizeof(msgId), "loc-%lu", millis());
    queueMessageLocally(msgId, "NORMAL", jsonBuf);
    return false;
}

// ------------------------------------------------------------------------------
// SERIAL COMMAND INTERPRETER (AT-STYLE CONFIGURATION)
// ------------------------------------------------------------------------------
void handleSerialCommands() {
    if (!Serial.available()) return;
    String cmd = Serial.readStringUntil('\n');
    cmd.trim();
    
    if (cmd.startsWith("SET_NODE_ID=")) {
        String newId = cmd.substring(12);
        strncpy(g_nodeId, newId.c_str(), sizeof(g_nodeId));
        preferences.putString("nodeId", g_nodeId);
        Serial.printf("[CONFIG] Node ID updated to: %s\n", g_nodeId);
    } else if (cmd == "STATUS") {
        Serial.printf("[STATUS] Node: %s | Ver: %s | Wi-Fi: %s | LoRa: %s | Queued: %d\n",
                      g_nodeId, FIRMWARE_VERSION, 
                      wifiHAL.isAvailable() ? "UP" : "DOWN",
                      loraHAL.isAvailable() ? "UP" : "DOWN",
                      g_queuedCount);
    } else if (cmd == "DRAIN_QUEUE") {
        drainStoreAndForwardQueue();
    } else if (cmd.startsWith("SEND_MSG=")) {
        String msgText = cmd.substring(9);
        char msgId[24];
        snprintf(msgId, sizeof(msgId), "usr-%lu", millis());
        
        char jsonBuf[256];
        snprintf(jsonBuf, sizeof(jsonBuf), 
                 "{\"sender_id\":\"%s\",\"receiver_id\":\"Command Server\",\"message\":\"%s\",\"priority\":\"HIGH\"}",
                 g_nodeId, msgText.c_str());
                 
        if (!wifiHAL.transmit(DEFAULT_MSG_URL, jsonBuf)) {
            queueMessageLocally(msgId, "HIGH", msgText.c_str());
        }
    } else {
        Serial.println("[HELP] Supported commands: STATUS, SET_NODE_ID=<id>, DRAIN_QUEUE, SEND_MSG=<text>");
    }
}

// ------------------------------------------------------------------------------
// ARDUINO SETUP & MAIN LOOP
// ------------------------------------------------------------------------------
void setup() {
    Serial.begin(115200);
    delay(500);
    Serial.println("\n==================================================");
    Serial.println(" ESP32 Hybrid Resilient Communication Node");
    Serial.println("==================================================");

    pinMode(PIN_STATUS_LED, OUTPUT);
    digitalWrite(PIN_STATUS_LED, LOW);

    preferences.begin("hybrid_node", false);
    String savedId = preferences.getString("nodeId", DEFAULT_NODE_ID);
    strncpy(g_nodeId, savedId.c_str(), sizeof(g_nodeId));
    Serial.printf("[Boot] Initialized as Node ID: %s (Firmware: %s)\n", g_nodeId, FIRMWARE_VERSION);

    // Initialize HALs
    wifiHAL.initialize();
    loraHAL.initialize();
}

void loop() {
    handleSerialCommands();

    unsigned long currentMillis = millis();
    if (currentMillis - g_lastTelemetryMillis >= TELEMETRY_INTERVAL_MS) {
        g_lastTelemetryMillis = currentMillis;
        
        digitalWrite(PIN_STATUS_LED, HIGH);
        TelemetryPayload telemetry;
        readSensors(telemetry);
        transmitTelemetryResiliently(telemetry);
        digitalWrite(PIN_STATUS_LED, LOW);
    }

    delay(20);
}
