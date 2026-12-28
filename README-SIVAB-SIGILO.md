# SIVAB-SIGILO

**Sistema Inteligente de Votação Automática Biométrica com Sigilo e Integridade Garantidos**

> Projecto académico de desenvolvimento de um protótipo de votação electrónica, com identificação biométrica, gestão configurável de eleições e mecanismos destinados a proteger a integridade e o sigilo do voto.

---

## Índice

1. [Visão geral](#1-visão-geral)
2. [Problema que o projecto procura abordar](#2-problema-que-o-projecto-procura-abordar)
3. [Objectivos](#3-objectivos)
4. [Âmbito e limitações](#4-âmbito-e-limitações)
5. [Utilizadores e perfis](#5-utilizadores-e-perfis)
6. [Funcionalidades](#6-funcionalidades)
7. [Fluxo de votação](#7-fluxo-de-votação)
8. [Configuração administrativa](#8-configuração-administrativa)
9. [Arquitectura do sistema](#9-arquitectura-do-sistema)
10. [Tecnologias propostas](#10-tecnologias-propostas)
11. [Estrutura prevista do repositório](#11-estrutura-prevista-do-repositório)
12. [Módulos do backend](#12-módulos-do-backend)
13. [Estrutura do frontend](#13-estrutura-do-frontend)
14. [Hardware e materiais](#14-hardware-e-materiais)
15. [Comunicação entre os componentes](#15-comunicação-entre-os-componentes)
16. [Modelo de dados conceptual](#16-modelo-de-dados-conceptual)
17. [Segurança, privacidade e auditoria](#17-segurança-privacidade-e-auditoria)
18. [Design e experiência do utilizador](#18-design-e-experiência-do-utilizador)
19. [Plano de desenvolvimento](#19-plano-de-desenvolvimento)
20. [Testes e critérios de aceitação](#20-testes-e-critérios-de-aceitação)
21. [Execução e instalação — planeamento](#21-execução-e-instalação--planeamento)
22. [Estado do projecto](#22-estado-do-projecto)
23. [Glossário](#23-glossário)

---

## 1. Visão geral

O **SIVAB-SIGILO** é uma proposta de plataforma de votação electrónica que combina uma aplicação web, uma unidade de identificação biométrica e um sistema de gestão eleitoral.

A plataforma pretende apoiar a organização de processos de votação através de:

- Registo e gestão de eleitores;
- Identificação biométrica por impressão digital;
- Verificação de elegibilidade segundo regras definidas pelo administrador;
- Apresentação das eleições e opções de voto disponíveis;
- Registo da participação eleitoral;
- Processamento e apuramento dos resultados;
- Monitorização dos dispositivos;
- Registo de operações administrativas para auditoria.

A utilização principal será feita através de um **tablet ou computador**, no qual será apresentado o interface web. O sensor biométrico será ligado a um microcontrolador ESP32-S3, responsável pela comunicação com o sensor e pelos indicadores físicos do equipamento.

O sistema está a ser concebido como **protótipo académico**. Não deve ser considerado, sem avaliação independente, certificação e testes adicionais, uma solução pronta para eleições oficiais.

## 2. Problema que o projecto procura abordar

Em processos de votação realizados manualmente ou com ferramentas pouco integradas podem surgir dificuldades relacionadas com a identificação dos participantes, controlo da elegibilidade, prevenção de participações duplicadas, organização do processo e apuramento dos resultados.

No contexto angolano, o projecto procura explorar como tecnologias electrónicas e biométricas podem apoiar a modernização de determinados procedimentos eleitorais, mantendo a necessidade de transparência, controlo institucional, protecção de dados pessoais e confiança no processo.

O SIVAB-SIGILO propõe uma solução tecnológica integrada para automatizar etapas operacionais, sem assumir que a tecnologia, por si só, elimina fraude, erro ou contestação eleitoral.

## 3. Objectivos

### 3.1. Objectivo geral

Desenvolver um protótipo de sistema de votação electrónica com identificação biométrica e gestão configurável de processos eleitorais, procurando melhorar a organização, o controlo de elegibilidade, a integridade operacional e a protecção do sigilo do voto.

### 3.2. Objectivos específicos

- Desenvolver uma plataforma web para gestão de eleições;
- Permitir o registo e a gestão de eleitores;
- Integrar o sensor biométrico AS608 com o ESP32-S3;
- Implementar a verificação de identidade e elegibilidade;
- Permitir que administradores configurem regras eleitorais através da interface;
- Disponibilizar uma interface simples para o eleitor;
- Registar a participação sem expor a escolha do eleitor;
- Disponibilizar mecanismos de auditoria;
- Apresentar resultados de forma controlada;
- Testar a comunicação entre o frontend, backend, base de dados e hardware.

## 4. Âmbito e limitações

### Incluído no protótipo

- Gestão administrativa de utilizadores e permissões;
- Criação e configuração de eleições;
- Gestão de eleitores e opções eleitorais;
- Registo e verificação biométrica;
- Verificação de elegibilidade;
- Interface de votação;
- Registo de participação;
- Apuramento demonstrativo;
- Monitorização básica do dispositivo;
- Registos de auditoria;
- Interface adaptada a tablet e computador.

### Fora do âmbito inicial

- Certificação para eleições nacionais ou oficiais;
- Substituição das instituições eleitorais competentes;
- Garantia de anonimato apenas por separação visual de ecrãs ou tabelas;
- Operação em larga escala sem testes de carga e segurança;
- Reconhecimento facial;
- Decisão de elegibilidade feita exclusivamente pelo ESP32-S3;
- Publicação de resultados oficiais sem validação institucional.

O protótipo deverá usar dados fictícios ou dados de teste devidamente autorizados. Não utilizar dados pessoais reais sem base legal, autorização e medidas de protecção adequadas.

## 5. Utilizadores e perfis

### 5.1. Administrador

Responsável pela configuração e gestão do sistema, de acordo com as permissões atribuídas.

Pode, conforme o seu perfil:

- Criar e configurar eleições;
- Definir regras de elegibilidade;
- Gerir eleitores;
- Gerir candidatos ou opções;
- Associar dispositivos a postos;
- Consultar o estado operacional;
- Consultar registos de auditoria;
- Acompanhar e consultar resultados.

### 5.2. Operador autorizado

Perfil opcional para tarefas operacionais limitadas, por exemplo:

- Acompanhar o estado do posto;
- Consultar falhas técnicas;
- Prestar assistência ao utilizador;
- Encaminhar situações excepcionais.

O operador não deve ter acesso automático a funções de configuração, gestão de permissões ou conteúdo dos votos.

### 5.3. Eleitor

Utilizador que participa no processo de votação.

Pode:

- Iniciar o processo;
- Realizar a identificação biométrica;
- Consultar o resultado da verificação de elegibilidade;
- Seleccionar uma eleição disponível;
- Escolher uma opção;
- Rever e confirmar a escolha;
- Receber confirmação de participação.

---

## 6. Funcionalidades

### 6.1. Autenticação e controlo de acesso

- Login administrativo;
- Recuperação de acesso;
- Gestão de sessões;
- Perfis e permissões;
- Encerramento de sessão;
- Registo de operações administrativas relevantes.

### 6.2. Dashboard administrativo

O painel principal deve apresentar:

- Total de eleições;
- Eleições activas, agendadas e encerradas;
- Total de eleitores registados;
- Número de eleitores elegíveis;
- Participações registadas;
- Percentagem de participação;
- Estado dos dispositivos;
- Alertas operacionais;
- Actividade administrativa recente.

Os indicadores e gráficos devem ser informativos e não devem expor dados individuais desnecessários.

### 6.3. Gestão de eleições

- Criar, editar e consultar eleições;
- Definir título, descrição e tipo;
- Definir datas e horários;
- Configurar estado;
- Associar candidatos ou opções;
- Definir regras de participação;
- Publicar, suspender ou encerrar, conforme as permissões;
- Consultar histórico de alterações.

Estados previstos:

- Rascunho;
- Agendada;
- Activa;
- Suspensa;
- Encerrada;
- Cancelada.

### 6.4. Gestão de eleitores

- Registar eleitores;
- Consultar e actualizar dados cadastrais;
- Associar registo biométrico;
- Consultar estado do cadastro;
- Verificar elegibilidade por eleição;
- Importar dados de teste através de CSV;
- Detectar possíveis registos duplicados.

### 6.5. Gestão de candidatos ou opções

- Registar candidatos ou opções;
- Associar opções a uma eleição;
- Adicionar nome, descrição, fotografia ou símbolo;
- Editar informações antes do período permitido;
- Activar ou desactivar opções segundo as regras aplicáveis.

A apresentação das opções deve ser imparcial, com tratamento visual equivalente.

### 6.6. Regras eleitorais configuráveis

O administrador poderá configurar, de acordo com o tipo de eleição:

- Requisitos de elegibilidade;
- Período de votação;
- Eleitores abrangidos;
- Número de participações permitidas;
- Opções disponíveis;
- Regras de validação;
- Condições de suspensão e encerramento;
- Regras de divulgação dos resultados.

As regras devem ser validadas antes da publicação. Cada versão publicada deve ficar registada. Alterações durante uma eleição activa devem ser limitadas, justificadas e auditadas.

### 6.7. Gestão de dispositivos

- Registar dispositivos ESP32-S3;
- Associar dispositivo a um posto;
- Consultar conectividade;
- Consultar estado do sensor;
- Consultar última comunicação;
- Registar falhas;
- Consultar histórico de eventos;
- Identificar dispositivos autorizados.

### 6.8. Auditoria

Registar eventos importantes, como:

- Login e logout administrativos;
- Criação e alteração de eleições;
- Publicação ou suspensão de regras;
- Alterações de permissões;
- Registo ou alteração de eleitores;
- Operações de manutenção;
- Falhas de comunicação;
- Eventos de votação relevantes, sem revelar o conteúdo do voto.

Os registos devem ser protegidos contra alteração indevida e ter acesso limitado.

### 6.9. Resultados

- Apuramento dos votos;
- Total de votos válidos;
- Votos inválidos, quando aplicável;
- Distribuição por opção;
- Percentagens;
- Indicadores de participação;
- Estado de validação;
- Exportação de relatórios, quando autorizada.

Os resultados apresentados no protótipo são demonstrativos e não equivalem a resultados eleitorais oficiais.

---

## 7. Fluxo de votação

O fluxo normal previsto é:

1. O eleitor aproxima-se do tablet ou computador associado ao posto;
2. O sistema apresenta o ecrã inicial;
3. O eleitor inicia o processo;
4. O sistema solicita a impressão digital;
5. O sensor realiza a leitura;
6. O sistema verifica a identidade;
7. O backend verifica a elegibilidade para a eleição;
8. Se estiver elegível, o eleitor prossegue;
9. O sistema apresenta a eleição disponível;
10. O eleitor selecciona a opção pretendida;
11. O sistema apresenta uma etapa de revisão;
12. O eleitor confirma a escolha;
13. O sistema regista o voto de acordo com o protocolo implementado;
14. O sistema regista a participação separadamente do conteúdo do voto;
15. O eleitor recebe uma confirmação de participação;
16. A sessão é terminada e os dados temporários são limpos.

### Estados excepcionais

O sistema deve tratar:

- Impressão digital não reconhecida;
- Sensor indisponível;
- Eleitor não elegível;
- Participação já registada;
- Eleição ainda não iniciada;
- Eleição encerrada;
- Sessão expirada;
- Falha de comunicação;
- Interrupção de energia;
- Resultado de submissão desconhecido;
- Erro no processamento.

Se a comunicação falhar durante o registo, a interface não deve assumir que o voto falhou nem permitir uma nova submissão sem primeiro verificar o estado da operação. O backend deve usar mecanismos de idempotência e reconciliação.

## 8. Configuração administrativa

O administrador deve conseguir configurar os processos eleitorais sem alterar o código-fonte.

O processo de configuração deve incluir:

1. Criar uma eleição;
2. Definir os dados gerais;
3. Definir o período;
4. Seleccionar os eleitores abrangidos;
5. Definir critérios de elegibilidade;
6. Registar candidatos ou opções;
7. Rever as configurações;
8. Validar as regras;
9. Publicar a eleição;
10. Acompanhar a execução;
11. Encerrar o processo;
12. Consultar os resultados e a auditoria.

A interface deve apresentar alertas quando existirem configurações incompletas, contraditórias ou potencialmente perigosas.

---

## 9. Arquitectura do sistema

O sistema é composto por quatro elementos principais:

1. **Frontend web:** interface utilizada pelos administradores e eleitores;
2. **Backend:** aplicação responsável pelas regras, validações e operações;
3. **Base de dados:** armazenamento dos dados necessários;
4. **Unidade biométrica:** ESP32-S3 ligado ao sensor AS608 e aos indicadores físicos.

### Diagrama geral

```mermaid
flowchart TD
    A[Administrador / Eleitor] --> B[Tablet ou computador]
    B --> C[Frontend React + TypeScript]
    C -->|HTTPS / API REST| D[Backend Django REST Framework]
    D --> E[Autenticação e permissões]
    D --> F[Motor de regras eleitorais]
    D --> G[Gestão biométrica]
    D --> H[Módulo de votação]
    D --> I[Auditoria e resultados]
    D <--> J[(PostgreSQL)]
    G <--> K[ESP32-S3]
    K <--> L[Sensor AS608]
    K --> M[LEDs e buzzer]
```

### Princípio de responsabilidade

O ESP32-S3 é responsável pela comunicação com o sensor e pelos indicadores locais. A validação final de elegibilidade e as regras eleitorais são da responsabilidade do backend.

O frontend não deve decidir se um eleitor pode votar. Deve apresentar o resultado devolvido pelo backend, depois de as validações necessárias terem sido realizadas.

---

## 10. Tecnologias propostas

| Camada | Tecnologia | Responsabilidade |
|---|---|---|
| Backend | Python | Linguagem da lógica de servidor |
| Framework backend | Django | Estrutura, ORM, autenticação e gestão |
| API | Django REST Framework | Comunicação com o frontend e serviços |
| Frontend | TypeScript | Linguagem da interface |
| Biblioteca frontend | React | Componentes e páginas |
| Ferramenta frontend | Vite | Desenvolvimento e compilação |
| Estilos | Tailwind CSS | Sistema de estilos |
| Base de dados | PostgreSQL | Persistência de dados |
| Firmware | C/C++ | Programação do ESP32-S3 |
| Integração hardware | UART | Comunicação ESP32-S3/AS608 |
| Comunicação web | HTTPS e REST | Comunicação entre frontend e backend |

### Justificação da escolha

O Django REST Framework é recomendado por disponibilizar uma estrutura sólida para modelos, validação, autenticação, permissões, APIs e testes. React com TypeScript permite construir interfaces reutilizáveis e com tipagem. PostgreSQL oferece transacções e integridade relacional, importantes para operações eleitorais.

---

## 11. Estrutura prevista do repositório

```text
SIVAB-SIGILO/
│
├── backend/
│   ├── config/
│   │   ├── settings/
│   │   │   ├── base.py
│   │   │   ├── development.py
│   │   │   └── production.py
│   │   ├── urls.py
│   │   ├── asgi.py
│   │   └── wsgi.py
│   │
│   ├── apps/
│   │   ├── accounts/
│   │   ├── administrators/
│   │   ├── voters/
│   │   ├── biometrics/
│   │   ├── elections/
│   │   ├── eligibility/
│   │   ├── candidates/
│   │   ├── voting/
│   │   ├── results/
│   │   ├── audit/
│   │   └── devices/
│   │
│   ├── common/
│   ├── tests/
│   ├── requirements/
│   ├── manage.py
│   └── .env.example
│
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── assets/
│   │   ├── components/
│   │   ├── layouts/
│   │   ├── pages/
│   │   ├── features/
│   │   ├── services/
│   │   ├── hooks/
│   │   ├── types/
│   │   ├── routes/
│   │   └── utils/
│   ├── package.json
│   └── .env.example
│
├── firmware/
│   └── esp32/
│       ├── src/
│       ├── include/
│       └── platformio.ini
│
├── docs/
│   ├── architecture/
│   ├── api/
│   └── diagrams/
│
├── README.md
└── .gitignore
```

Esta é uma estrutura proposta. As pastas e módulos podem ser criados progressivamente, à medida que as funcionalidades forem implementadas.

## 12. Módulos do backend

| Módulo | Responsabilidade |
|---|---|
| `accounts` | Autenticação e sessões |
| `administrators` | Perfis e permissões administrativas |
| `voters` | Cadastro e gestão dos eleitores |
| `biometrics` | Integração e operações biométricas |
| `elections` | Criação e gestão de eleições |
| `eligibility` | Verificação das regras de elegibilidade |
| `candidates` | Candidatos e opções eleitorais |
| `voting` | Operações de votação e registo dos votos |
| `results` | Apuramento e divulgação controlada |
| `audit` | Registo de eventos e alterações |
| `devices` | Registo e estado dos dispositivos |

Cada módulo deverá ter responsabilidades bem delimitadas, validações próprias e testes automatizados.

## 13. Estrutura do frontend

### Área administrativa

- Autenticação;
- Dashboard;
- Eleições;
- Configuração de eleições;
- Eleitores;
- Candidatos e opções;
- Regras eleitorais;
- Dispositivos;
- Auditoria;
- Resultados;
- Perfil e permissões;
- Configurações gerais.

### Área do eleitor

- Ecrã inicial;
- Identificação biométrica;
- Verificação de elegibilidade;
- Selecção da eleição;
- Selecção da opção;
- Revisão;
- Confirmação;
- Processamento;
- Comprovativo de participação;
- Conclusão.

### Estados visuais

Todas as páginas relevantes devem contemplar:

- Carregamento;
- Sucesso;
- Erro;
- Sem dados;
- Acesso recusado;
- Serviço indisponível;
- Sessão expirada;
- Confirmação de operação.

---

## 14. Hardware e materiais

A unidade física integra um microcontrolador, um sensor biométrico, indicadores luminosos e sonoros, botões e componentes de alimentação e protecção.

### 14.1. Componentes principais

| Componente | Quantidade | Preço indicado |
|---|---:|---:|
| ESP32-S3 DevKit | 1 | 19.000 Kz |
| Sensor biométrico AS608 | 1 | 24.900 Kz |
| Protoboard | 1 | 2.500 Kz |
| Cabo USB de dados | 1 | 1.900 Kz |
| Jumpers macho-macho | 1 conjunto | 2.200 Kz |
| Jumpers macho-fêmea | 1 conjunto | 800 Kz |
| Jumpers fêmea-fêmea | 1 conjunto | 550 Kz |
| Buzzer activo | 1 | 1.500 Kz |
| LEDs verdes | 2 | 400 Kz |
| LEDs vermelhos | 2 | 400 Kz |
| LEDs amarelos | 2 | 400 Kz |
| Botões tácteis | 6 | 1.500 Kz |
| Caixa para montagem | 1 | 4.000 Kz |

O LCD 16x2 com I2C foi retirado da configuração actual, porque a apresentação das informações será feita no tablet através do interface web.

### 14.2. Componentes de protecção e estabilidade eléctrica

| Componente | Quantidade | Preço indicado |
|---|---:|---:|
| Fonte regulada 5V / 2A | 1 | 5.000 Kz |
| Conversor DC-DC buck ajustável | 1 | 2.500 Kz |
| Capacitor electrolítico 470 µF / 10V | 2 | 800 Kz |
| Capacitor electrolítico 100 µF / 10V | 2 | 500 Kz |

**Nota:** os preços são os valores indicados na lista inicial e devem ser confirmados junto dos fornecedores. Antes da montagem, é necessário verificar a tensão e corrente exigidas por cada módulo, os níveis lógicos do sensor e do ESP32-S3, a polaridade dos componentes e a necessidade de regulação. Não ligar directamente uma tensão de 5 V a um pino que aceite apenas 3,3 V.

### 14.3. Função dos componentes

- **ESP32-S3:** controla o módulo biométrico e os indicadores físicos;
- **AS608:** realiza operações de leitura, armazenamento e comparação de impressões digitais, conforme as capacidades do módulo;
- **LED verde:** indica estado positivo ou operação concluída;
- **LED vermelho:** indica falha ou operação recusada;
- **LED amarelo:** indica processamento ou espera;
- **Buzzer:** emite sinais sonoros;
- **Botões:** permitem operações locais de controlo ou manutenção;
- **Fonte e conversor:** fornecem alimentação adequada;
- **Capacitores:** ajudam na estabilidade da alimentação, quando correctamente dimensionados;
- **Protoboard e jumpers:** facilitam a montagem e os testes;
- **Caixa:** protege e organiza a montagem final;
- **Tablet:** apresenta a interface web e recebe as interacções do eleitor.

---

## 15. Comunicação entre os componentes

### 15.1. Fluxo de identificação

1. O tablet apresenta a interface de identificação;
2. O frontend solicita ao backend uma operação biométrica;
3. O backend comunica com o serviço ou dispositivo autorizado;
4. O ESP32-S3 solicita a leitura ao AS608;
5. O sensor realiza a operação biométrica;
6. O ESP32-S3 devolve o resultado técnico;
7. O backend executa a validação de identidade e elegibilidade;
8. O frontend apresenta o resultado.

A implementação concreta da comunicação entre backend e ESP32-S3 deve ser definida e testada. Poderá envolver uma ligação local segura, um serviço intermediário ou outro mecanismo adequado à rede do posto. Não se deve expor directamente o dispositivo à Internet sem autenticação, controlo de acesso e protecção das comunicações.

### 15.2. Fluxo de votação

O backend deve coordenar as operações e assegurar que:

- A elegibilidade é validada;
- A eleição está activa;
- A opção pertence à eleição;
- A operação não é duplicada;
- O voto é registado de forma consistente;
- A participação é registada sem revelar a escolha;
- A confirmação apresentada ao eleitor corresponde ao resultado persistido.

---

## 16. Modelo de dados conceptual

As entidades principais previstas são:

| Entidade | Descrição |
|---|---|
| `users` | Contas de acesso administrativo |
| `voters` | Dados cadastrais dos eleitores |
| `biometric_templates` | Referências biométricas protegidas |
| `elections` | Processos eleitorais |
| `election_rules` | Regras e versões de configuração |
| `candidates` | Candidatos ou opções |
| `eligibility_records` | Estado de elegibilidade por eleição |
| `participations` | Registo de participação |
| `ballots` | Registos de voto, segundo o protocolo definido |
| `audit_logs` | Eventos administrativos e técnicos |
| `devices` | Dispositivos físicos registados |

### Separação entre identidade e voto

A separação entre dados do eleitor, participação e voto é um requisito central. Não basta criar tabelas diferentes: é necessário impedir que chaves, horários, logs, identificadores de sessão ou metadados permitam reconstruir a relação entre um eleitor e a opção escolhida.

O protocolo de votação, o desenho da base de dados, os mecanismos de auditoria e o processo de apuramento devem ser revistos em conjunto antes de se afirmar que o sistema preserva o anonimato.

---

## 17. Segurança, privacidade e auditoria

O sistema deverá adoptar, pelo menos, os seguintes princípios:

### 17.1. Autenticação e permissões

- Autenticação segura;
- Controlo de acesso por função;
- Princípio do menor privilégio;
- Protecção das sessões;
- Protecção contra tentativas abusivas de autenticação;
- Registo de operações administrativas relevantes.

### 17.2. Protecção biométrica

- Recolher apenas os dados necessários;
- Restringir o acesso aos dados biométricos;
- Proteger os modelos biométricos em armazenamento e trânsito;
- Evitar guardar imagens de impressões digitais sem necessidade justificada;
- Definir procedimentos de eliminação e retenção;
- Não incluir dados biométricos em logs comuns.

A biometria é informação pessoal particularmente sensível. A implementação deve ser avaliada à luz da legislação aplicável em Angola e de boas práticas de protecção de dados.

### 17.3. Sigilo do voto

- Separar identificação e conteúdo do voto;
- Não apresentar a escolha nos comprovativos;
- Não expor escolhas em painéis administrativos;
- Evitar identificadores correlacionáveis;
- Limitar o acesso aos dados;
- Definir um protocolo verificável de emissão e apuramento.

### 17.4. Integridade

- Utilizar transacções na base de dados;
- Impedir submissões duplicadas;
- Validar todas as operações no backend;
- Registar alterações administrativas;
- Proteger os registos de auditoria;
- Implementar mecanismos de recuperação e reconciliação.

### 17.5. Continuidade operacional

- Tratar falhas de energia e rede;
- Identificar o estado de cada operação;
- Evitar repetição de votos após falhas;
- Ter procedimentos de recuperação;
- Testar o comportamento do sistema quando o dispositivo fica indisponível.

---

## 18. Design e experiência do utilizador

### 18.1. Identidade visual

O design deve ser profissional, institucional e discreto.

Paleta proposta:

| Elemento | Cor |
|---|---|
| Azul institucional | `#123B65` |
| Azul principal | `#1769AA` |
| Azul claro | `#EAF2FA` |
| Fundo | `#F5F8FC` |
| Branco | `#FFFFFF` |
| Texto | `#172B42` |
| Sucesso | `#16845B` |
| Atenção | `#E5A52B` |
| Erro | `#C83D45` |

### 18.2. Regras de interface

**Painel administrativo:**

- Sidebar lateral;
- Cabeçalho superior;
- Breadcrumbs;
- Tabelas com filtros;
- Formulários divididos por secções;
- Gráficos simples;
- Alertas e confirmações;
- Indicadores de estado.

**Interface do eleitor:**

- Sem sidebar administrativa;
- Uma acção principal por etapa;
- Botões grandes;
- Instruções simples;
- Indicador de progresso;
- Texto legível;
- Contraste adequado;
- Layout optimizado para toque;
- Poucos elementos por ecrã.

### 18.3. Responsividade

- Computador: dashboard com sidebar e conteúdo amplo;
- Tablet horizontal: disposição em duas colunas quando apropriado;
- Tablet vertical: uma coluna e controlos maiores;
- Interface do eleitor: optimizada para ecrã táctil e utilização assistida.

---

## 19. Plano de desenvolvimento

O desenvolvimento deve ser dividido em fases para reduzir riscos e permitir testar cada componente.

| Fase | Actividades |
|---|---|
| 1. Planeamento | Requisitos, regras, fluxos e arquitectura |
| 2. Design | Design system, protótipos e navegação |
| 3. Base técnica | Django, React, PostgreSQL e API |
| 4. Administração | Login, permissões, dashboard e eleições |
| 5. Gestão eleitoral | Eleitores, opções e regras |
| 6. Hardware | Firmware, AS608 e ESP32-S3 |
| 7. Elegibilidade | Integração biométrica e validações |
| 8. Votação | Selecção, confirmação e registo |
| 9. Auditoria | Logs, resultados e relatórios |
| 10. Testes | Segurança, integração, usabilidade e falhas |

### Ordem de implementação recomendada

1. Definir o modelo de dados e as regras de negócio;
2. Construir autenticação e permissões;
3. Implementar gestão de eleições;
4. Implementar gestão de eleitores e elegibilidade;
5. Testar o sensor e o ESP32-S3 isoladamente;
6. Integrar o hardware com o backend;
7. Implementar o fluxo de votação;
8. Implementar auditoria e resultados;
9. Realizar testes de integração e segurança.

---

## 20. Testes e critérios de aceitação

O protótipo só deverá ser considerado funcional quando os principais cenários forem testados.

### Testes administrativos

- Um administrador autorizado consegue criar uma eleição;
- Uma eleição não pode ser publicada com campos obrigatórios inválidos;
- As permissões impedem operações não autorizadas;
- As alterações relevantes ficam registadas;
- As regras configuradas são aplicadas pelo backend.

### Testes biométricos

- O sensor é detectado;
- A leitura é realizada;
- Uma impressão registada pode ser reconhecida;
- Uma impressão não registada é recusada;
- Falhas de comunicação são apresentadas correctamente;
- Os dados biométricos não são expostos em logs ou interfaces indevidas.

### Testes de votação

- Um eleitor elegível consegue votar;
- Um eleitor não elegível não consegue avançar;
- Uma participação já registada não é repetida;
- Uma eleição encerrada não aceita novos votos;
- Uma falha de rede não provoca submissões duplicadas;
- O comprovativo não revela a escolha;
- O apuramento corresponde aos votos válidos registados.

### Testes de usabilidade

- O utilizador compreende as instruções;
- Os botões são adequados ao toque;
- Os estados de erro são claros;
- O fluxo pode ser concluído sem assistência técnica constante;
- A interface funciona em tablet e computador.

---

## 21. Execução e instalação — planeamento

Os comandos definitivos de instalação devem ser documentados depois de a estrutura real do repositório e as versões das dependências serem definidas.

### Requisitos previstos

- Python numa versão suportada pela versão escolhida do Django;
- Node.js numa versão LTS compatível com Vite;
- PostgreSQL;
- Git;
- Ambiente de desenvolvimento para ESP32-S3;
- Navegador moderno;
- Tablet ou computador para testes;
- ESP32-S3 e AS608 para testes biométricos.

### Variáveis de ambiente

Exemplo de variáveis a definir em ficheiros locais de ambiente:

```env
# Backend
DJANGO_SECRET_KEY=
DJANGO_DEBUG=True
DATABASE_URL=

# Frontend
VITE_API_BASE_URL=

# Dispositivo
DEVICE_ID=
DEVICE_AUTH_TOKEN=
```

Não colocar segredos, palavras-passe, tokens ou chaves reais no repositório. O ficheiro `.env` deve estar no `.gitignore`. O `.env.example` deve conter apenas nomes de variáveis e valores demonstrativos.

---

## 22. Estado do projecto

O SIVAB-SIGILO encontra-se em fase de concepção e planeamento do protótipo.

### Elementos definidos

- Objectivo geral;
- Problema e contexto de aplicação em Angola;
- Conceito da plataforma;
- Separação entre área administrativa e área do eleitor;
- Tecnologias propostas;
- Componentes principais de hardware;
- Fluxo geral de votação;
- Necessidade de regras eleitorais configuráveis;
- Direcção visual institucional azul;
- Estrutura inicial de módulos e páginas.

### Elementos ainda a especificar e implementar

- Protocolo biométrico completo;
- Modelo de dados definitivo;
- Protocolo de sigilo e apuramento;
- Comunicação segura entre backend e ESP32-S3;
- Regras concretas de cada tipo de eleição;
- Implementação da API;
- Implementação do frontend;
- Firmware;
- Testes de segurança e validação.

Este documento é a referência inicial do projecto e deverá ser actualizado quando as decisões técnicas forem confirmadas.

---

## 23. Glossário

| Termo | Significado |
|---|---|
| SIVAB-SIGILO | Nome do sistema |
| ESP32-S3 | Microcontrolador utilizado na unidade biométrica |
| AS608 | Módulo de leitura e comparação de impressões digitais |
| Biometria | Identificação ou verificação através de características físicas |
| Elegibilidade | Condições que determinam se alguém pode participar |
| Backend | Camada responsável pela lógica e dados |
| Frontend | Interface utilizada pelos utilizadores |
| API REST | Interface de comunicação entre aplicações |
| PostgreSQL | Sistema de gestão de base de dados relacional |
| Auditoria | Registo verificável de operações e eventos |
| Participação | Registo de que o eleitor concluiu o processo |
| Voto | Registo da escolha eleitoral segundo o protocolo implementado |

---

## Nota final

O SIVAB-SIGILO pretende demonstrar como a integração de uma plataforma web, um microcontrolador e um sensor biométrico pode apoiar a automatização de procedimentos de votação.

A qualidade do projecto não deverá ser avaliada apenas pela aparência da interface ou pelo funcionamento do sensor. A consistência das regras, a protecção dos dados, a integridade dos registos, a possibilidade de auditoria, a acessibilidade e a preservação efectiva do sigilo são igualmente fundamentais.

**SIVAB-SIGILO — Tecnologia, integridade e confiança no processo de votação.**
