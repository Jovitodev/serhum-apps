# Serhum Apps

Entrada única dos aplicativos internos da Serhum: login, primeiro acesso, troca de senha,
os aplicativos liberados para cada pessoa e, para o administrador, o cadastro de usuários.

- Usa o mesmo projeto Supabase do Inventário e do Estoque. As regras de acesso estão em
  `banco/unificar-acessos.sql`, no repositório do Estoque.
- Para incluir outro aplicativo: acrescente-o em `js/config.js` e na regra `inv_admins_sistemas_ok` do banco.
- Teste local, sem login e sem gravar nada: sirva a pasta e abra `?demo` (ou `?demo=usuario`, `?demo=login`).
