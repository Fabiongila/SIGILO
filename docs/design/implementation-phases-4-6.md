# Implementação das fases 4–6

## Fase 4 — Estados do cidadão

O fluxo do cidadão inclui estados de identificação não reconhecida, inelegibilidade,
participação existente, eleição indisponível, sensor desligado, perda de ligação,
sessão expirada, recuperação, erro e cancelamento. As mensagens dizem ao cidadão
qual é o próximo passo sem expor escolhas de voto.

Quando existe uma sessão biométrica iniciada, a interface consulta o estado no
backend e apresenta a conclusão ou falha comunicada pelo servidor.

## Fase 5 — Área administrativa

A rota `/admin` contém login e navegação para:

- visão geral com contagens de cidadãos, eleições, sessões e postos;
- registo e pesquisa de cidadãos, além de importação CSV;
- criação de eleições e gestão de transições de estado;
- criação de candidatos/opções em eleições em rascunho;
- consulta e repetição de sessões biométricas;
- registo de postos e rotação de credenciais;
- consulta do perfil e apresentação das configurações disponíveis.

Auditoria, resultados e gestão de utilizadores mostram o motivo de estarem
indisponíveis: a API actual não oferece endpoints para essas operações.
Fotografias de candidatos também não podem ser guardadas pela API actual.

## Fase 6 — Integração e limites actuais

O cliente usa `VITE_API_BASE_URL` e, por omissão, aponta para
`http://localhost:8000/api/v1`. As chamadas administrativas usam o token DRF
guardado em `sessionStorage`. Credenciais de dispositivo aparecem num modal
apenas no momento em que a API as cria ou roda.

O portal do cidadão não cria registos locais fictícios. O fluxo de registo
exige uma sessão autorizada, envia os dados a `POST /api/v1/voters/`, carrega
os dispositivos activos online da API e acompanha a sessão biométrica real.
Sem autenticação de operador, encaminha para `/admin`.

O backend restringe CORS às origens configuradas em `CORS_ALLOWED_ORIGINS`.
Quando o frontend for publicado, acrescente a origem HTTPS dele a essa variável
no Render. A configuração incluída cobre desenvolvimento local e o domínio
actual da API.

O backend ainda não fornece endpoints para identificação do eleitor, consulta
de elegibilidade, submissão de voto ou comprovativo. O frontend removeu os
candidatos e resultados fictícios e bloqueia a votação com uma explicação
explícita. O registo administrativo e a gestão biométrica usam os endpoints
protegidos existentes.
