
### organizations table

| Column    | Type      | Constraints   |
| --------- | --------- | ------------- |
| id        | UUID      | PRIMARY KEY   |
| name      | TEXT      | NOT NULL      |
| createdAt | TIMESTAMP | DEFAULT NOW() |
| updatedAt | TIMESTAMP | DEFAULT NOW() |

### organizations_members

| Column          | Type      | Constraints                |
| --------------- | --------- | -------------------------- |
| user_id         | UUID      | PK, FK → users(id)         |
| organization_id | UUID      | PK, FK → organizations(id) |
| createdAt       | TIMESTAMP | DEFAULT NOW()              |
| updatedAt       | TIMESTAMP | DEFAULT NOW()              |

### organizations_groups

| Column          | Type      | Constraints   |
| --------------- | --------- | ------------- |
| id              | UUID      | PRIMARY KEY   |
| organization_id | UUID      | NOT NULL, FK  |
| name            | TEXT      | NOT NULL      |
| description     | TEXT      | NULL          |
| createdAt       | TIMESTAMP | DEFAULT NOW() |
| updatedAt       | TIMESTAMP | DEFAULT NOW() |

### organization_groups_members

| Column          | Type      | Constraints                           |
| --------------- | --------- | ------------------------------------- |
| group_id        | UUID      | PRIMARY KEY                           |
| user_id         | UUID      | NOT NULL REFERENCES users(id)         |
| organization_id | UUID      | NOT NULL REFERENCES organizations(id) |
| createdAt       | TIMESTAMP | DEFAULT NOW()                         |

## Entidades

### Organization

Representa uma organização cadastrada no sistema com responsabilidade de armazenar as informações basicas de uma organização, gerenciar membros, gerenciar grupos e garantir integridade em operações relacionadas a operação.

#### Regras de Negócio

Uma organização deve possuir um nome.

Uma organização pode possuir múltiplos membros.

Uma organização pode possuir múltiplos grupos.

Uma organização não pode possuir dois grupos com o mesmo nome (regra de unicidade dentro da organização).

A exclusão de uma organização deve considerar seus relacionamentos e dados associados.

Responsabilidades:

    Representar a participação de um usuário em uma organização.

    Armazenar o papel do usuário dentro daquela organização.

    Controlar a entrada e saída de membros.

Regras de negócio:

    Um usuário pode participar de múltiplas organizações.

    Uma organização pode possuir múltiplos usuários.

    Um usuário não pode participar duas vezes da mesma organização.

    Um usuário deve existir no sistema para participar de uma organização.

    A associação deve possuir um papel organizacional.

    O papel organizacional é independente do papel de sistema do usuário.

    Um usuário somente pode participar de grupos pertencentes a organizações das quais ele seja membro.

## OrganizationGroup

Representa um grupo dentro de uma organização.

Responsabilidades:

    Armazenar as informações do grupo.

    Gerenciar os membros participantes.

    Garantir que seus membros pertençam à organização proprietária do grupo.

#### Regras de negócio

    Um grupo obrigatoriamente pertence a uma organização.

    Um grupo deve possuir um nome.

    Um grupo pode possuir uma descrição opcional.

    Uma organização pode possuir múltiplos grupos.

    Um grupo pode possuir múltiplos membros.

    Um usuário não pode participar duas vezes do mesmo grupo.

    Um grupo não pode possuir membros que não pertençam à sua organização.

    A exclusão de um grupo deve remover suas associações com os membros.

## OrganizationGroupMember

Representa a associação entre um usuário e um grupo organizacional.

Responsabilidades:

    Controlar os participantes de um grupo.

    Garantir a integridade dos relacionamentos entre grupos e usuários.

Regras de negócio:

    Um usuário pode participar de múltiplos grupos.

    Um grupo pode possuir múltiplos usuários.

    Um usuário não pode ser associado duas vezes ao mesmo grupo.

    O usuário deve ser membro da organização proprietária do grupo.

    A remoção de um usuário da organização deve considerar sua participação nos grupos associados.

3. Regras de integridade

O sistema deve garantir:

    Toda organização deve possuir um identificador único.

    Toda associação entre usuário e organização deve ser única.

    Todo grupo deve estar associado a uma organização existente.

    Toda associação entre usuário e grupo deve ser única.

    Um usuário não pode participar de um grupo de uma organização da qual não seja membro.

    A remoção de uma associação entre usuário e organização deve considerar todas as associações desse usuário com grupos da organização.

    As operações de remoção e atualização devem preservar a integridade referencial.

4. Regras de autorização

As regras de autorização devem considerar dois níveis:

    System Role: permissões globais dentro do sistema.

    Organization Role: permissões dentro de uma organização específica.

A autorização para operações organizacionais deve considerar o papel do usuário na organização em questão.

A definição exata dos privilégios de cada papel ainda é provisória e será estabelecida em uma etapa posterior.


### OrganizationMemeber

Representa a associação entre um usuário e uma organização.

#### Responsabilidades:

Representar a participação de um usuário em uma organização.

Armazenar o papel do usuário dentro daquela organização.

Controlar a entrada e saída de membros.

Regras de negócio:

Um usuário pode participar de múltiplas organizações.

Uma organização pode possuir múltiplos usuários.

Um usuário não pode participar duas vezes da mesma organização.

Um usuário deve existir no sistema para participar de uma organização.

A associação deve possuir um papel organizacional.

O papel organizacional é independente do papel de sistema do usuário.

Um usuário somente pode participar de grupos pertencentes a organizações das quais ele seja membro.

# Regras para agentes de IA

Todas as entidades de domínio devem seguir estritamente o padrão arquitetural estabelecido em Organization.entity.ts.

Diretrizes obrigatórias:

Respeitar os princípios SOLID.

Preservar o encapsulamento das entidades.

Não permitir a manipulação direta de propriedades internas.

Utilizar construtores privados quando compatível com o padrão estabelecido.

Utilizar métodos Factory para criação e reidratação de entidades.

Validar invariantes de domínio durante a criação e as operações de alteração.

Utilizar exceções específicas de domínio para representar violações de regras de negócio.

Não permitir que entidades dependam diretamente de infraestrutura.

Não introduzir dependências desnecessárias entre contextos.

Não duplicar regras de negócio em diferentes camadas.

Restrições adicionais

Não introduzir padrões arquiteturais sem necessidade concreta.

Não criar abstrações apenas para satisfazer formalmente os princípios SOLID.

Não modificar contratos ou decisões arquiteturais existentes sem justificativa.

Não assumir que as roles organizacionais estão definitivamente estabelecidas.

Priorizar consistência, simplicidade e clareza do domínio.