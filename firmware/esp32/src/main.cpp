
#include <Arduino.h>
#include <Adafruit_Fingerprint.h>

#define RX_SENSOR 16
#define TX_SENSOR 17

HardwareSerial SensorSerial(2);
Adafruit_Fingerprint finger(&SensorSerial);

uint16_t encontrarProximoID() {
  uint8_t capacidade = finger.capacity;

  for (uint16_t id = 1; id <= capacidade; id++) {
    uint8_t resultado = finger.loadModel(id);

    if (resultado == FINGERPRINT_BADLOCATION) {
      return id;
    }
  }

  return 0; // Memória sem espaço livre
}

bool aguardarDedo() {
  uint8_t resultado;

  while (true) {
    resultado = finger.getImage();

    if (resultado == FINGERPRINT_OK) {
      return true;
    }

    if (resultado != FINGERPRINT_NOFINGER) {
      Serial.print("Erro na captura: ");
      Serial.println(resultado);
    }

    delay(100);
  }
}

void aguardarRetirada() {
  Serial.println("Retire o dedo...");

  while (finger.getImage() != FINGERPRINT_NOFINGER) {
    delay(100);
  }

  delay(1000);
}

void cadastrarDigital() {
  uint16_t id = encontrarProximoID();

  if (id == 0) {
    Serial.println("ERRO: Memoria do sensor cheia!");
    return;
  }

  Serial.print("ID atribuido: ");
  Serial.println(id);

  Serial.println("Coloque o dedo no sensor...");
  if (!aguardarDedo()) return;

  if (finger.image2Tz(1) != FINGERPRINT_OK) {
    Serial.println("Erro ao processar primeira captura.");
    return;
  }

  aguardarRetirada();

  Serial.println("Coloque novamente o mesmo dedo...");
  if (!aguardarDedo()) return;

  if (finger.image2Tz(2) != FINGERPRINT_OK) {
    Serial.println("Erro ao processar segunda captura.");
    return;
  }

  uint8_t resultado = finger.createModel();

  if (resultado != FINGERPRINT_OK) {
    Serial.println("As duas capturas nao correspondem.");
    return;
  }

  resultado = finger.storeModel(id);

  if (resultado == FINGERPRINT_OK) {
    Serial.println("========================");
    Serial.println("CADASTRO CONCLUIDO!");
    Serial.print("ID guardado: ");
    Serial.println(id);
    Serial.println("========================");
  } else {
    Serial.print("Erro ao guardar: ");
    Serial.println(resultado);
  }
}

void setup() {
  Serial.begin(115200);
  SensorSerial.begin(57600, SERIAL_8N1, RX_SENSOR, TX_SENSOR);

  finger.begin(57600);

  Serial.println("A iniciar sensor biometrico...");

  if (!finger.verifyPassword()) {
    Serial.println("ERRO: Sensor nao encontrado!");
    while (true) delay(1000);
  }

  finger.getParameters();

  Serial.println("Sensor conectado!");

  Serial.print("Capacidade: ");
  Serial.println(finger.capacity);

  finger.getTemplateCount();

  Serial.print("Digitais registadas: ");
  Serial.println(finger.templateCount);

  Serial.println("Envie C no Monitor Serial para cadastrar.");
}

void loop() {
  if (Serial.available()) {
    char comando = Serial.read();

    if (comando == 'C' || comando == 'c') {
      cadastrarDigital();

      finger.getTemplateCount();
      Serial.print("Total registado: ");
      Serial.println(finger.templateCount);

      Serial.println("Envie C para novo cadastro.");
    }
  }
}
