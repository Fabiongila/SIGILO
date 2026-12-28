# API de contas, eleitores e eleições

Todas as rotas abaixo usam o prefixo `/api/v1/`. A API requer autenticação,
excepto o login e o registo de eleitor associado ao sensor. Para autenticar,
envie `Authorization: Token <token>`.

## Contas e funções

- `POST /auth/login/`: recebe `username` e `password`; devolve um token e os
  dados básicos do utilizador.
- `GET /auth/me/`: devolve o perfil e as funções atribuídas.
- `POST /auth/logout/`: revoga o token actual.

As contas são criadas pelo administrador através do Django Admin. Atribua ao
utilizador um dos grupos `Administrator`, `ElectionManager` ou `Auditor`.
Administradores e gestores podem alterar dados; auditores só podem consultar.
Superutilizadores têm acesso total. Para gerir contas no Django Admin, use uma
conta de staff e atribua-lhe o grupo adequado.

## Eleitores

- `GET|POST /voters/`: listar/criar.
- `GET|PUT|PATCH|DELETE /voters/{id}/`: consultar/editar/desactivar.
- `POST /voters/import-csv/`: importar CSV multipart no campo `file`.

O DELETE desactiva o eleitor em vez de apagar o registo. O CSV deve estar em
UTF-8 e conter `registration_number` e `full_name`; as colunas opcionais são
`date_of_birth`, `province` e `municipality`. Limites: 5 MB e 5000 linhas.
A importação valida o ficheiro inteiro antes de gravar, sem importações parciais.
Os números de registo são normalizados para maiúsculas.

## Eleições e opções

- `GET|POST /elections/`: listar/criar.
- `GET|PUT|PATCH|DELETE /elections/{id}/`: consultar/editar/eliminar.
- `GET|POST /candidates/`: listar/criar opções.
- `GET|PUT|PATCH|DELETE /candidates/{id}/`: consultar/editar/eliminar.
- `GET /candidates/?election={id}`: filtrar opções por eleição.

Uma eleição começa em `draft`; precisa de pelo menos uma opção para passar a
`published`. Pode ser activada apenas durante o período configurado e encerrada
depois da data final. Os dados e opções deixam de poder ser alterados fora do
estado de rascunho. Só eleições em rascunho podem ser eliminadas.

Os resultados são paginados (50 por página). Listas aceitam pesquisa nos campos
documentados pelos endpoints e ordenação com `?ordering=campo` ou
`?ordering=-campo`.

Use exclusivamente dados fictícios ou autorizados em desenvolvimento. Tokens
de API devem ser transportados apenas por HTTPS e revogados quando deixarem de
ser necessários. Esta API ainda não implementa elegibilidade nem votação.
