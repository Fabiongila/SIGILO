# Registo biométrico por posto

O frontend regista o cidadão e recebe `biometric_session_id`. O dispositivo
recebe apenas o UUID opaco da sessão; nome, BI e outros dados pessoais nunca
fazem parte das respostas destinadas ao ESP32.

## 1. Registar cidadão

`POST /api/v1/voters/` com autenticação de operador (`Authorization: Token …`):

```json
{
  "registration_number": "000123456LA",
  "full_name": "Nome de Teste",
  "date_of_birth": "1990-04-12",
  "sex": "M",
  "province": "Luanda",
  "municipality": "Talatona"
}
```

A resposta inclui `id` e `biometric_session_id`. A sessão é criada como
`pending` e expira após `BIOMETRIC_SESSION_TTL_SECONDS` (30 minutos por
omissão). O URL legado `POST /api/v1/voters/enroll/` continua disponível para
operadores, mas agora recebe somente `{ "person": { ... } }`; dados de sensor
nesse endpoint são rejeitados.

## 2. Criar e gerir credencial do posto

Um administrador cria um dispositivo em `POST /api/v1/devices/`. A resposta
mostra o token aleatório uma única vez. Guardar no posto como segredo e enviar
sempre por HTTPS no cabeçalho `X-Device-Token`. O ID do posto é o ID do recurso
Device usado no URL.

- `DELETE /api/v1/devices/{device_id}/` desactiva e revoga o token;
- `POST /api/v1/devices/{device_id}/rotate-token/` emite outro token e revoga
  o anterior, mostrando o novo uma única vez;
- `status` é `online`, `offline` ou `revoked`; `last_seen_at` é actualizado em
  polling e sincronização autenticados.

## 3. Enfileirar captura

Operador autenticado:

`POST /api/v1/biometric-sessions/{session_id}/start/`

```json
{"device_id": "ESP32-POSTO-001"}
```

O endpoint valida a sessão e enfileira-a para aquele dispositivo. O ESP32
consulta `POST /api/v1/devices/{device_id}/sessions/next/` com a credencial do
posto. Recebe apenas:

```json
{"session": "UUID-opaco", "operation_id": "UUID-opaco", "status": "in_progress"}
```

Sem trabalho, a resposta é `{ "session": null }`. Repetir o polling enquanto a
captura decorre renova a concessão. Se o posto desaparecer, após
`DEVICE_CLAIM_LEASE_SECONDS` (120 segundos por omissão) a mesma operação volta
à fila, desde que a sessão ainda não tenha expirado.

## 4. Sincronizar resultado

`POST /api/v1/devices/{device_id}/sessions/{session_id}/complete/`

Cabeçalho `X-Device-Token` e corpo:

```json
{
  "fingerprint_id": 17,
  "captured_at": "2026-12-28T12:00:00Z"
}
```

O backend deriva o device ID do URL autenticado, valida que a sessão pertence
ao posto e grava a associação usando a chave única
`(device_id, fingerprint_id)`. Não enviar `voter_id`, nome, BI ou template.
Reenviar exactamente o mesmo resultado é idempotente. Se a resposta se perder,
o ESP32 deve guardar localmente a referência da sessão e o resultado até obter
confirmação.

Falhas técnicas são comunicadas em
`POST /api/v1/devices/{device_id}/sessions/{session_id}/fail/` com um
`failure_code` permitido: `capture_timeout`, `capture_failed`,
`finger_mismatch`, `sensor_error` ou `storage_error`. O operador pode então
repetir a sessão com `POST /api/v1/biometric-sessions/{session_id}/retry/`.

## Segurança e operação

Em produção, usar HTTPS no proxy e na origem, guardar tokens fora do firmware
versionado, restringir os endpoints de gestão a operadores e manter relógio
sincronizado nos postos. O backend não guarda templates biométricos. A
recuperação automática cobre a sessão no servidor; o firmware deve persistir
em armazenamento local o resultado capturado durante uma falha de rede para
sincronizá-lo depois.
