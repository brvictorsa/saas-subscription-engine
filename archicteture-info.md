#### Estrutura de pastas

src/
├── core/
│   ├── domain/        # Entidades e validações de negócio
│   ├── ports/         # Interfaces TypeScript (Portas)
│   └── use-cases/     # Casos de uso da aplicação
└── infrastructure/
    ├── adapters/      # Implementações dos repositórios e serviços
    └── http/          # Controllers e Frameworks (Express/Fastify)