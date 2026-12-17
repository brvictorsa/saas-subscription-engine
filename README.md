# SaaS Subscription Engine (Gestão de Assinaturas)

Motor de gestão de assinaturas SaaS construído em **TypeScript** e **Node.js**, aplicando **Arquitetura Hexagonal (Ports & Adapters)**, **Domain-Driven Design (DDD)** orientado a eventos de domínio, **Express** na borda HTTP, **Prisma 8** com **PostgreSQL** na persistência e **RabbitMQ** como broker assíncrono em *virtual host* isolado.



## Visão Geral e Escopo Funcional

O sistema gerencia o ciclo de vida de assinaturas de clientes com foco em desacoplamento entre regras de negócio e detalhes de entrega e infraestrutura:

* **Criação de Assinatura (`CreateSubscriptionUseCase`):** Valida e instancia a entidade de domínio, persiste o estado via repositório e emite o evento `SubscriptionCreatedEvent`.
* **Cancelamento de Assinatura (`CancelSubscriptionUseCase`):** Recupera a assinatura existente, aplica a regra de cancelamento no domínio, atualiza a persistência e emite o evento `SubscriptionCanceledEvent`.
* **Publicação Assíncrona de Eventos (`EventDispatcherPort`):** Despacha eventos de domínio sem acoplar os casos de uso a bibliotecas de mensageria ou topologias específicas de broker.



## Arquitetura Hexagonal e Baixo Acoplamento

A direção de dependências aponta sempre **para dentro** (`Frameworks & Drivers` / `Infrastructure` → `Adapters` → `Core`): o núcleo (`src/core`) se mantém isolado, sem qualquer acoplamento com frameworks HTTP, banco de dados, filas de mensageria ou API's externas.

### Principais Padrões Aplicados

| Camada / Componente | Padrão / Responsabilidade | Benefício de Baixo Acoplamento |
| :--- | :--- | :--- |
| **`src/core/domain`** | Entidades, regras de negócio e **Domain Events** (`SubscriptionCreatedEvent`, `SubscriptionCanceledEvent`) | Regras testáveis sem I/O, banco de dados ou HTTP |
| **`src/core/use-cases`** | Orquestração de casos de uso (`CreateSubscriptionUseCase`, `CancelSubscriptionUseCase`) | Depende apenas de interfaces/portas abstratas |
| **`src/core/ports`** | **Ports** genéricas (`EventDispatcherPort`, repositórios/gateways) e fakes para testes | Permite trocar RabbitMQ por Kafka ou fakes em memória sem alterar o core |
| **`src/infrastructure/database/prisma`** | **Prisma 8** + **Singleton** de client + **Data Mapper** + **Repository Adapter** | Isola queries e modelos do ORM da entidade de domínio |
| **`src/infrastructure/messaging/rabbitmq`** | **Driven Adapter** (`RabbitMqEventDispatcherAdapter`) + topologia (`assertSubscriptionQueues`) + consumidor | Encapsula conexão AMQP, listeners (`error`/`close`), `topic` exchange e `vhost` |
| **`src/infrastructure/database/http`** | **Composition Root** (`startServer()`), rotas Express e controllers | Centraliza o *wiring* das dependências na borda da aplicação |



### Estrutura de Diretórios 

```text
src/
├── index.ts                                        # Entry point (carrega .env e inicia o servidor)
├── core/
│   ├── domain/
│   │   └── events/                                  # Eventos de domínio 
│   ├── ports/
│   │   ├── event-dispatcher.port.ts                 # Porta genérica de despacho de eventos
│   │   └── fakes/                                   # Implementações fake em memória para testes
│   └── use-cases/                                   # Casos de uso de criação e cancelamento
└── infrastructure/
    ├── database/
    │   ├── http/
    │   │   ├── server.ts                            # Composition Root e startServer()
    │   │   ├── controllers/                         # Controllers HTTP
    │   │   └── routes/                              # Definição de rotas Express
    │   └── prisma/
    │       ├── prisma-client.ts                     # Singleton do PrismaClient (Prisma 8)
    │       ├── mappers/                             # Conversão Domain <-> Persistence model
    │       └── repositories/                        # Implementação do repositório com Prisma
    └── messaging/
        └── rabbitmq/
            ├── rabbitmq-event-dispatcher.adapter.ts # Publicação na exchange (topic) + listeners
            └── rabbitmq-queues.config.ts            # Declaração e bind das filas de eventos

```

*Nota: a estrutura acima apresentada serve como base do projeto e pode sofer modificações conforme as decisões estratégicas e evolução do projeto*



## Mensageria com RabbitMQ e Isolamento por Vhost

* **Isolamento de ambiente**: A aplicação utiliza o virtual `host saas_subscription_dev` dedicado, evitando colisão de exchanges, filas e mensagens com outros serviços no mesmo broker.

* **Topologia e Filas**: Publicação em exchange durável do tipo `topic` com routingKey baseada no nome do evento (*SubscriptionCreatedEvent* e *SubscriptionCanceledEvent*), vinculada às respectivas filas duráveis via *assertSubscriptionQueues*.

* **Resiliência de Conexão**: Registro explícito de listeners de *error* e *close* em connection e channel para evitar falhas não tratadas e limpar referências em caso de queda do canal ou da conexão.

* **Portabilidade para Kafka**: Como os casos de uso dependem de *EventDispatcherPort*, uma eventual migração para Apache Kafka exige apenas um novo adapter na infraestrutura (e.g.: KafkaEventDispatcherAdapter) conectado no Composition Root.



## Variáveis de Ambiente

Crie uma cópia do arquivo `.env.example`, nomeie como `.env` na raiz do projeto e preencha as variáveis do arquivo nas partes parametrizadas <parametro_a_preencher> conforme o seu ambiente de execução.

```yaml

# Connection string for PostgreSQL (requires PostgreSQL >= 15).
DATABASE_URL = ""

# Message broker (RabbitMQ)
RABBITMQ_URL=""
RABBITMQ_EXCHANGE=""
RABBITMQ_TEST_URL = ""

```



## Pré-requisitos e Como Rodar

#### Pré-requisitos

* Node.js (LTS recomendado ou versão 24.17.0 em diante)

* PostgreSQL ativo (versão 15 ou posterior) e acessível via DATABASE_URL.

* RabbitMQ ativo (com painel em http://localhost:15672, AMQP em 5672 e o vhost `saas_subscription_dev` criado com permissões adequadas). Foram utilizados 3 usuários no projeto:
  * app_user (como usuário da aplicação para o PostgreSQL -> *DATABASE_URL*)
  * app_worker (como usuário da aplicação para o RabbitMQ -> *RABBITMQ_URL*)
  * app_tester (como usuário de teste da aplicação para o RabbitMQ -> *RABBITMQ_TEST_URL*)

#### Instalação e Prisma

```bash

npm install

npx prisma contract emit                 
npx prisma migration plan --name migration_description
npx prisma db migrate  

# Sempre que houver alterações no contrato (contract.prima), repita os 2 passos acima, emitindo o contrato e gerando a migration com as alterações.

```

#### Desenvolvimento e Build de Produção

O build utiliza tsc para compilar o TypeScript excluindo arquivos de teste (*.spec.ts, *.test.ts) e tsc-alias para reescrever path aliases (@core/*, @infrastructure/*) em dist/:

```bash

# Build para produção (tsc + tsc-alias)
npm run build

# Execução do artefato compilado (server local)
npm start

```

#### Testes
O projeto utiliza Vitest para validar regras, adaptadores e integração com infraestrutura:

```bash

# Executa a suíte de testes
npm test

# Executa em modo watch
npm run test:watch

# Executa testes unitários do dispatcher RabbitMQ isolados com mocks
npx vitest run src/infrastructure/messaging/rabbitmq/rabbitmq-event-dispatcher.adapter.spec.ts

# Executa o teste de integração isolado
RABBITMQ_TEST_URL="amqp://<user>:<password>@localhost:5672" npx vitest run src/infrastructure/messaging/rabbitmq/rabbitmq-event-dispatcher.adapter.integration.spec.ts

```


## Próximos Passos Planejados na Evolução do Projeto

* **Implementação do padrão `Transactional Outbox`** para evitar o problema de *dual write* nos casos de usos de 'Criação de Assinatura' e 'Cancelamento de Assinatura' usando uma transação e gravando os eventos em uma tabela `outbox` no banco de dados. ==(em andamento)==

* **Implementação do worker (relay/envio assíncrono)** para fazer a leitura dos eventos pendentes na tabela `outbox` e realizar a emissão (dispatch) para o broker de mensagens. Com a confirmação do recebimento pelo broker, o evento é marcado publicado. 

* **Implementação dos consumers** ouvintes (listeners) das filas e acionamento dos handlers conforme a mensagem.

* **Dead Letter Exchange (DLX)**: roteamento de mensagens rejeitadas (nack com requeue: false) para filas de dead-letter e reprocessamento seguro.

* **Graceful Shutdown**: encerramento coordenado do servidor HTTP, desconexão do Prisma e fechamento limpo de conexões e canais RabbitMQ (SIGTERM / SIGINT).

* **Testes em Banco de Dados Isolado**: Criação de um banco segregado para execução dos testes e adequação dos arquivos de teste.
