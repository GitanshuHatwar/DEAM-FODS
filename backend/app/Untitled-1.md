| Role | Email | Password |
| --- | --- | --- |
| Admin | `admin@deam.local` | `TestPass-2026!` |
| Technician | `tech@deam.local` | `TestPass-2026!` |
| Customer | `customer@deam.local` | `TestPass-2026!` |



ESP-32 Code 
#include <WiFi.h>
#include <HTTPClient.h>
#include <SPI.h>
#include <MFRC522.h>
#include <Wire.h>
#include <hd44780.h>
#include <hd44780ioClass/hd44780_I2Cexp.h>

// ==========================================
// 1. WIFI CONFIGURATION
// ==========================================

const char* WIFI_SSID = "Ghe bhikari";
const char* WIFI_PASSWORD = "23092026";

// ==========================================
// 2. FASTAPI BACKEND CONFIGURATION
// ==========================================

// Change prefix if your router uses another prefix
const char* SERVER_URL = "http://192.168.0.127:8000/rfid/tap";
const char* SCANNER_ID = "SCN-001";
const char* DEVICE_KEY = "deam-test-key-do-not-use-in-production";

// ==========================================
// 3. ESP32 PIN CONFIGURATION
// ==========================================

// RC522 RFID
#define RFID_SS_PIN   5
#define RFID_RST_PIN  4

// SPI
#define RFID_SCK_PIN  18
#define RFID_MISO_PIN 19
#define RFID_MOSI_PIN 23

// I2C LCD
#define LCD_SDA_PIN 21
#define LCD_SCL_PIN 22

// LED and Button
#define LED_PIN 26
#define BUTTON_PIN 27

// ==========================================
// 4. OBJECT INITIALIZATION
// ==========================================

MFRC522 rfid(RFID_SS_PIN, RFID_RST_PIN);

hd44780_I2Cexp lcd;

// ==========================================
// 5. GLOBAL VARIABLES
// ==========================================

String lastUID = "";

unsigned long lastScanTime = 0;
unsigned long lastButtonTime = 0;
unsigned long lastReconnectTime = 0;

const unsigned long SCAN_DELAY = 3000;
const unsigned long BUTTON_DELAY = 250;
const unsigned long WIFI_RECONNECT_DELAY = 10000;

bool lastButtonState = HIGH;

// ==========================================
// 6. LCD DISPLAY FUNCTION
// ==========================================

void showLCD(String line1, String line2) {

  lcd.clear();

  lcd.setCursor(0, 0);
  lcd.print(line1.substring(0, 16));

  lcd.setCursor(0, 1);
  lcd.print(line2.substring(0, 16));
}

// ==========================================
// 7. WIFI CONNECTION FUNCTION
// ==========================================

void connectWiFi() {

  WiFi.mode(WIFI_STA);
  WiFi.begin(WIFI_SSID, WIFI_PASSWORD);

  showLCD("Connecting WiFi", "Please wait...");

  Serial.println();
  Serial.print("Connecting to WiFi");

  int attempts = 0;

  while (WiFi.status() != WL_CONNECTED &&
         attempts < 30) {

    delay(500);
    Serial.print(".");
    attempts++;
  }

  if (WiFi.status() == WL_CONNECTED) {

    Serial.println();
    Serial.println("WiFi Connected!");

    Serial.print("ESP32 IP: ");
    Serial.println(WiFi.localIP());

    showLCD("WiFi Connected",
            WiFi.localIP().toString());

    delay(1500);

  } else {

    Serial.println();
    Serial.println("WiFi Connection Failed");

    showLCD("WiFi Failed",
            "Check Network");
  }
}

// ==========================================
// 8. SEND RFID DATA TO FASTAPI
// ==========================================

void sendToServer(String uid) {

  if (WiFi.status() != WL_CONNECTED) {

    Serial.println("WiFi Disconnected");

    digitalWrite(LED_PIN, LOW);

    showLCD("WiFi Disconnected",
            "Scan later");

    return;
  }

  HTTPClient http;
  WiFiClient client;

  http.begin(client, SERVER_URL);

  http.setTimeout(10000);

  // Backend authentication headers
  http.addHeader("Content-Type", "application/json");
  http.addHeader("X-Device-Key", DEVICE_KEY);

  // FastAPI TapRequest fields
  String jsonPayload = "{";

  jsonPayload += "\"rfid_uid\":\"" + uid + "\",";
  jsonPayload += "\"scanner_id\":\"" +
                 String(SCANNER_ID) + "\"";

  jsonPayload += "}";

  Serial.println();
  Serial.println("Sending RFID to Backend");
  Serial.println(jsonPayload);

  showLCD("Sending RFID...", "Please wait");

  int httpCode = http.POST(jsonPayload);

  if (httpCode > 0) {

    String response = http.getString();

    Serial.print("HTTP Status: ");
    Serial.println(httpCode);

    Serial.print("Backend Response: ");
    Serial.println(response);

    if (httpCode >= 200 && httpCode < 300) {

      digitalWrite(LED_PIN, HIGH);

      showLCD("TAP SUCCESSFUL",
              "UID: " + uid);

      Serial.println("RFID TAP SUCCESS");

      delay(2000);

      digitalWrite(LED_PIN, LOW);

    } else {

      digitalWrite(LED_PIN, LOW);

      showLCD("TAP FAILED",
              "HTTP " + String(httpCode));

      Serial.println("BACKEND ERROR");

      delay(2000);
    }

  } else {

    digitalWrite(LED_PIN, LOW);

    Serial.print("HTTP Request Error: ");
    Serial.println(http.errorToString(httpCode));

    showLCD("SERVER ERROR",
            "Check Backend");

    delay(2000);
  }

  http.end();

  showLCD("SMART QUEUE",
          "Scan Your Card");
}

// ==========================================
// 9. RFID CARD READING FUNCTION
// ==========================================

void readRFID() {

  if (!rfid.PICC_IsNewCardPresent()) {
    return;
  }

  if (!rfid.PICC_ReadCardSerial()) {
    return;
  }

  String uid = "";

  // Convert RFID UID into HEX format
  for (byte i = 0; i < rfid.uid.size; i++) {

    if (rfid.uid.uidByte[i] < 0x10) {
      uid += "0";
    }

    uid += String(rfid.uid.uidByte[i], HEX);
  }

  uid.toUpperCase();

  Serial.println();
  Serial.println("RFID CARD DETECTED");

  Serial.print("RFID UID: ");
  Serial.println(uid);

  unsigned long currentTime = millis();

  // Duplicate scan protection
  if (uid == lastUID &&
      currentTime - lastScanTime < SCAN_DELAY) {

    Serial.println("Duplicate scan ignored");

  } else {

    lastUID = uid;
    lastScanTime = currentTime;

    sendToServer(uid);
  }

  rfid.PICC_HaltA();
  rfid.PCD_StopCrypto1();
}

// ==========================================
// 10. TACTILE BUTTON FUNCTION
// ==========================================

void checkButton() {

  bool buttonState = digitalRead(BUTTON_PIN);

  if (lastButtonState == HIGH &&
      buttonState == LOW &&
      millis() - lastButtonTime > BUTTON_DELAY) {

    lastButtonTime = millis();

    Serial.println("BUTTON PRESSED");

    digitalWrite(LED_PIN, LOW);

    showLCD("SMART QUEUE",
            "Scan Your Card");
  }

  lastButtonState = buttonState;
}

// ==========================================
// 11. SETUP FUNCTION
// ==========================================

void setup() {

  Serial.begin(115200);

  // GPIO initialization
  pinMode(LED_PIN, OUTPUT);
  pinMode(BUTTON_PIN, INPUT_PULLUP);

  digitalWrite(LED_PIN, LOW);

  // LCD initialization
  Wire.begin(LCD_SDA_PIN, LCD_SCL_PIN);

  int lcdStatus = lcd.begin(16, 2);

  if (lcdStatus != 0) {

    Serial.print("LCD Initialization Error: ");
    Serial.println(lcdStatus);

    while (true) {
      delay(1000);
    }
  }

  lcd.backlight();

  showLCD("SMART QUEUE",
          "Initializing...");

  // RFID initialization
  SPI.begin(
    RFID_SCK_PIN,
    RFID_MISO_PIN,
    RFID_MOSI_PIN,
    RFID_SS_PIN
  );

  rfid.PCD_Init();

  Serial.println("RFID Initialized");

  // WiFi initialization
  connectWiFi();

  showLCD("SMART QUEUE",
          "Scan Your Card");

  Serial.println();
  Serial.println("======================");
  Serial.println("SMART QUEUE SYSTEM");
  Serial.println("ESP32 SYSTEM READY");
  Serial.println("======================");
}

// ==========================================
// 12. MAIN LOOP
// ==========================================

void loop() {

  // Check tactile button
  checkButton();

  // Automatic WiFi reconnection
  if (WiFi.status() != WL_CONNECTED) {

    if (millis() - lastReconnectTime >
        WIFI_RECONNECT_DELAY) {

      lastReconnectTime = millis();

      Serial.println("Reconnecting WiFi...");

      WiFi.disconnect();
      WiFi.begin(WIFI_SSID, WIFI_PASSWORD);
    }
  }

  // Read RFID card
  readRFID();
}