# Repository Guidelines

## Propósito e Escopo

Kiritsu é uma plataforma corporativa de colaboração que conecta pessoas, informações e trabalho. O backend evolui como monólito modular em NestJS, TypeScript e PostgreSQL, priorizando aprendizado, consistência e manutenção.

Usuários podem participar de múltiplas organizações. Usuários, organizações, membros e grupos compõem a implementação atual. Projetos, tarefas, comentários e notificações são funcionalidades planejadas. Os papéis `SystemRole` e `OrganizationRole` são provisórios; confirme regras de autorização antes de ampliá-las. Evolua incrementalmente.

## Estrutura e Arquitetura

- `src/users/` e `src/organizations/`: módulos de negócio; `domain/` contém entidades, invariantes, exceções e contratos de repositório; `infrastructure/` contém serviços, controllers, DTOs e persistência.
- `src/shared/`: contratos compartilhados e tratamento centralizado de exceções.
- `src/prisma/`: contrato de dados e cliente PostgreSQL; `migrations/`: histórico de migrações.
- Testes ficam próximos ao código, em `__tests__/`; testes HTTP completos ficam em `test/`.

Mantenha regras de negócio nas entidades e agregados. Injete repositórios pelos contratos e tokens existentes. Propague `DomainException` ao filtro global; registre novos códigos no mapeamento HTTP compartilhado, sem conversões repetidas nos serviços.

## Comandos de Desenvolvimento

- `npm ci`: instala dependências do lockfile.
- `npm run start:dev`: inicia com recarga automática.
- `npm run build`: compila a aplicação.
- `npm run lint` e `npm run format`: verificam com Oxlint e formatam com Prettier.
- `npm test`, `npm run test:e2e` e `npm run test:cov`: executam testes unitários, HTTP e cobertura.
- `npm run contract:emit`: regenera os contratos Prisma após mudanças; inclua os artefatos e migrações pertinentes na revisão.

## Estilo e Testes

Use TypeScript estrito, dois espaços, aspas simples e vírgulas finais. O projeto usa ESM: imports relativos terminam em `.js`; use `import.meta.dirname`. Preserve nomes como `users.service.ts`, `create-user.dto.ts` e classes em PascalCase.

Use Vitest, mocks `vi.fn()` e arquivos `*.spec.ts` ou `*.e2e-spec.ts`. Teste invariantes, isolamento organizacional, conflitos de concorrência e respostas de erro. Não há percentual mínimo de cobertura configurado. Execute testes relevantes, lint e build; relate bloqueios existentes.

## Segurança e Operação

Configure `DATABASE_URL` e credenciais Observe pelo ambiente; não versione segredos. Preserve hashes de senha fora das respostas, integridade entre organizações e controle de concorrência. Para incidentes de produção, consulte traces e logs do NestJS Observe ou solicite o contexto exportado do dashboard. Consulte a documentação da versão instalada: https://docs.nestjs.com/llms.txt.

## Commits e Pull Requests

Crie uma branch nova antes de iniciar qualquer alteração, inclusive mudanças de documentação. Toda alteração na `main` deve entrar por meio de um pull request. Commits e pushes diretos na `main` são proibidos.

Antes de abrir qualquer pull request, execute os testes unitários (`npm test`) e os testes de ponta a ponta (`npm run test:e2e`). Abra o pull request somente após a aprovação de ambos.

Após confirmar o merge, exclua a branch de origem localmente e no repositório remoto.

Siga o histórico: `feat:`, `fix:`, `refactor:`, sem escopo, como `fix: ...`. Crie commits focados. Descreva problema, resultado, validação e impactos em API ou banco; vincule issues existentes.
