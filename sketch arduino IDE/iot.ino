#include <WiFi.h>
#include <WebServer.h>
#include <WebSocketsServer.h>
#include <Wire.h>
#include <Adafruit_AHTX0.h>

Adafruit_AHTX0 aht;

// Pines
#define FAN_PIN 14

// WiFi
const char* ssid = "A56 Nicolás";
const char* password = "gokussjdios";

// Servidores
WebServer server(80);
WebSocketsServer webSocket = WebSocketsServer(81);

// Control
float targetTemp = 21.0;
int fanSpeed = 0;
bool modoAutomatico = true;

unsigned long lastSend = 0;

// ---------------------------------------
// FAN CONTROL AUTOMÁTICO
// ---------------------------------------
void updateFan(float temp) {
  if (!modoAutomatico) return; // modo manual activo

  float error = temp - targetTemp;

  if (error <= 0) {
    fanSpeed = 0;
  } else {
    fanSpeed = map(error * 10, 0, 100, 80, 255);
    if (fanSpeed < 80) fanSpeed = 80;
    if (fanSpeed > 255) fanSpeed = 255;
  }

  analogWrite(FAN_PIN, fanSpeed);
}

// ---------------------------------------
// ENVIAR DATOS POR WEBSOCKET
// ---------------------------------------
void sendWSData(float t, float h) {
  String json = "{";
  json += "\"temp\":" + String(t) + ",";
  json += "\"hum\":" + String(h) + ",";
  json += "\"fan\":" + String(fanSpeed) + ",";
  json += "\"target\":" + String(targetTemp) + ",";
  json += "\"auto\":" + String(modoAutomatico ? 1 : 0);
  json += "}";

  webSocket.broadcastTXT(json);
}

// ---------------------------------------
// EVENTOS WEBSOCKET
// ---------------------------------------
void webSocketEvent(uint8_t num, WStype_t type, uint8_t * payload, size_t len) {
  if (type == WStype_TEXT) {
    String msg = (char*)payload;

    // setTarget
    if (msg.startsWith("{\"setTarget\":")) {
      float v = msg.substring(13).toFloat();
      targetTemp = v;
      modoAutomatico = true;
    }

    // setManualFan
    if (msg.startsWith("{\"setManualFan\":")) {
      int pwm = msg.substring(16).toInt();
      fanSpeed = pwm;
      modoAutomatico = false;
      analogWrite(FAN_PIN, pwm);
    }

    // setAuto
    if (msg == "{\"setAuto\":1}") {
      modoAutomatico = true;
    }
  }
}

// ---------------------------------------
// HTTP API
// ---------------------------------------
void setupHTTP() {
  server.on("/config", HTTP_GET, []() {
    String json = "{\"target\":" + String(targetTemp) + "}";
    server.send(200, "application/json", json);
  });

  server.on("/config", HTTP_POST, []() {
    if (server.hasArg("target")) {
      targetTemp = server.arg("target").toFloat();
      modoAutomatico = true;
    }
    server.send(200, "text/plain", "OK");
  });

  server.begin();
}

// ---------------------------------------
// SETUP
// ---------------------------------------

void setup() {
  Serial.begin(115200);

  pinMode(FAN_PIN, OUTPUT);
  analogWrite(FAN_PIN, 0);

  Wire.begin(21, 22);
  aht.begin();

  WiFi.begin(ssid, password);
  Serial.print("Conectando WiFi...");
  while (WiFi.status() != WL_CONNECTED) {
    delay(200);
    Serial.print(".");
  }
  Serial.println("\nWiFi listo: " + WiFi.localIP().toString());

  webSocket.begin();
  webSocket.onEvent(webSocketEvent);

  setupHTTP();
}

// ---------------------------------------
// LOOP
// ---------------------------------------
void loop() {
  webSocket.loop();
  server.handleClient();

  if (millis() - lastSend > 2000) {
    lastSend = millis();

    sensors_event_t hum, tempv;
    aht.getEvent(&hum, &tempv);

    float t = tempv.temperature;
    float h = hum.relative_humidity;

    updateFan(t);
    sendWSData(t, h);

    Serial.print("Temperatura: "); 
    Serial.print(t); 
    Serial.println(" °C"); 
    Serial.print("Humedad: "); 
    Serial.print(h); 
    Serial.println(" %");
  }
}
