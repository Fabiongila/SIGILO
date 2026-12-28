# SIVAB-SIGILO

Protótipo académico de votação electrónica com identificação biométrica, gestão de eleições e mecanismos de auditoria. Consulte [README-SIVAB-SIGILO.md](README-SIVAB-SIGILO.md) para os requisitos, arquitectura e limitações previstas.

## Estrutura

- `backend/`: API e configuração Django;
- `frontend/`: interface React com Vite e TypeScript;
- `firmware/esp32/`: firmware inicial para ESP32-S3;
- `docs/`: documentação de arquitectura, API e diagramas.

O backend inclui autenticação por token e funções, gestão de eleitores com importação CSV, gestão inicial de eleições e opções e o registo da referência do sensor. Consulte a [documentação da API de gestão](docs/api/management.md) e a [documentação da integração do sensor](docs/api/sensor-enrollment.md). Elegibilidade, votação, resultados, auditoria e gestão completa de dispositivos continuam por implementar. Use dados fictícios durante o desenvolvimento.

## Deploy do backend

O [render.yaml](render.yaml) configura a API como Web Service no Render e liga
um PostgreSQL. O endpoint público para verificar o estado é
`GET /api/health/`. Consulte [docs/deployment/render.md](docs/deployment/render.md)
para os passos de publicação e as limitações do plano gratuito.
