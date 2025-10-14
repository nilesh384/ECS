#include <Wire.h>
#include <Adafruit_Sensor.h>
#include <Adafruit_BNO055.h>
#include <VL53L0X.h>
#include <utility/imumaths.h>
#include <BluetoothSerial.h>

#if !defined(CONFIG_BT_ENABLED) || !defined(CONFIG_BLUEDROID_ENABLED)
#error "Bluetooth is not enabled! Please run `make menuconfig` to enable it"
#endif

// Sensor objects
Adafruit_BNO055 bno = Adafruit_BNO055(55, 0x28);
VL53L0X tof;
BluetoothSerial SerialBT;

// Pen state
struct PenState {
  float accelX, accelY, accelZ;
  float gyroX, gyroY, gyroZ;
  float quatW, quatX, quatY, quatZ;
  uint16_t distance;
  bool isWriting;
  unsigned long timestamp;
};

// Calibration
bool isCalibrated = false;
unsigned long lastSendTime = 0;
const unsigned long SEND_INTERVAL = 10; // 100Hz

void setup() {
  Serial.begin(115200);
  
  // Initialize I2C
  Wire.begin();
  
  // Initialize BNO055
  if (!bno.begin()) {
    Serial.println("Could not find BNO055 sensor. Check wiring!");
    while (1);
  }
  
  delay(1000);
  bno.setExtCrystalUse(true);
  
  // Initialize ToF sensor
  if (!tof.init()) {
    Serial.println("Failed to detect and initialize ToF sensor!");
    while (1);
  }
  
  tof.setTimeout(500);
  tof.startContinuous();
  
  // Start Bluetooth
  SerialBT.begin("ESP32_SmartPen");
  Serial.println("ESP32 SmartPen started. Pair with Bluetooth.");
  
  // Calibration sequence
  performCalibration();
}

void loop() {
  if (millis() - lastSendTime >= SEND_INTERVAL) {
    PenState state = readSensors();
    
    if (isCalibrated) {
      sendData(state);
    }
    
    lastSendTime = millis();
  }
  
  // Check for calibration commands
  if (SerialBT.available()) {
    String command = SerialBT.readString();
    command.trim();
    
    if (command == "CALIBRATE") {
      performCalibration();
    } else if (command == "STATUS") {
      sendSensorStatus();
    }
  }
}

PenState readSensors() {
  PenState state;
  state.timestamp = millis();
  
  // Read IMU data
  imu::Vector<3> accel = bno.getVector(Adafruit_BNO055::VECTOR_ACCELEROMETER);
  imu::Vector<3> gyro = bno.getVector(Adafruit_BNO055::VECTOR_GYROSCOPE);
  imu::Quaternion quat = bno.getQuat();
  
  state.accelX = accel.x();
  state.accelY = accel.y();
  state.accelZ = accel.z();
  
  state.gyroX = gyro.x();
  state.gyroY = gyro.y();
  state.gyroZ = gyro.z();
  
  state.quatW = quat.w();
  state.quatX = quat.x();
  state.quatY = quat.y();
  state.quatZ = quat.z();
  
  // Read distance
  state.distance = tof.readRangeContinuousMillimeters();
  
  // Determine writing state (adjust threshold as needed)
  state.isWriting = state.distance < 50 && state.distance > 10;
  
  return state;
}

void sendData(PenState state) {
  String jsonData = "{";
  jsonData += "\"timestamp\":" + String(state.timestamp) + ",";
  jsonData += "\"accelX\":" + String(state.accelX, 4) + ",";
  jsonData += "\"accelY\":" + String(state.accelY, 4) + ",";
  jsonData += "\"accelZ\":" + String(state.accelZ, 4) + ",";
  jsonData += "\"gyroX\":" + String(state.gyroX, 4) + ",";
  jsonData += "\"gyroY\":" + String(state.gyroY, 4) + ",";
  jsonData += "\"gyroZ\":" + String(state.gyroZ, 4) + ",";
  jsonData += "\"quatW\":" + String(state.quatW, 4) + ",";
  jsonData += "\"quatX\":" + String(state.quatX, 4) + ",";
  jsonData += "\"quatY\":" + String(state.quatY, 4) + ",";
  jsonData += "\"quatZ\":" + String(state.quatZ, 4) + ",";
  jsonData += "\"distance\":" + String(state.distance) + ",";
  jsonData += "\"isWriting\":" + String(state.isWriting ? "true" : "false");
  jsonData += "}";
  
  SerialBT.println(jsonData);
  Serial.println(jsonData); // Debug output
}

void performCalibration() {
  SerialBT.println("CALIBRATING: Keep sensor stable...");
  Serial.println("Calibrating sensors...");
  
  delay(2000);
  
  // Check BNO055 calibration
  uint8_t system, gyro, accel, mag;
  bno.getCalibration(&system, &gyro, &accel, &mag);
  
  String calStatus = "CALIBRATION_STATUS:";
  calStatus += " System=" + String(system);
  calStatus += " Gyro=" + String(gyro);
  calStatus += " Accel=" + String(accel);
  calStatus += " Mag=" + String(mag);
  
  SerialBT.println(calStatus);
  Serial.println(calStatus);
  
  if (system > 0 && gyro > 0 && accel > 0) {
    isCalibrated = true;
    SerialBT.println("CALIBRATION:SUCCESS");
    Serial.println("Calibration successful!");
  } else {
    SerialBT.println("CALIBRATION:FAILED");
    Serial.println("Calibration failed. Please try again.");
  }
}

void sendSensorStatus() {
  uint8_t system, gyro, accel, mag;
  bno.getCalibration(&system, &gyro, &accel, &mag);
  
  String status = "SENSOR_STATUS:";
  status += " Calibrated=" + String(isCalibrated ? "true" : "false");
  status += " SystemCal=" + String(system);
  status += " GyroCal=" + String(gyro);
  status += " AccelCal=" + String(accel);
  status += " MagCal=" + String(mag);
  status += " ToF=" + String(tof.timeoutOccurred() ? "error" : "ok");
  
  SerialBT.println(status);
}