// Chave pública (publishable) do Supabase: pode ficar no site.
// Quem protege os dados são as regras RLS do banco. É o mesmo projeto do Inventário e do Estoque.
export const SUPABASE_URL = 'https://dhglonwoqutgrcxutkuk.supabase.co';
export const SUPABASE_KEY = 'sb_publishable_6YG7_st3WMx1koizUcIqpQ_B7wF7arU';
export const CENTRAL_URL = 'https://jovitodev.github.io/serhum-apps/';
// Os aplicativos que o administrador pode liberar. A chave é a mesma gravada no banco.
export const APPS = {
  inventario: { nome: 'Inventário', texto: 'Notebooks, celulares, salas e ar-condicionados', icone: 'laptop', cor: 'azul', url: 'https://jovitodev.github.io/inventario-serhum/' },
  estoque: { nome: 'Estoque', texto: 'Materiais, lista de compras e manutenções', icone: 'boxes', cor: 'verde', url: 'https://jovitodev.github.io/estoque-serhum/' },
};
// Atalhos que aparecem para todos. São sites da empresa com login próprio: aqui é só o link.
export const ATALHOS = [
  { nome: 'Portal de Documentos', texto: 'Abre em outra aba · tem login próprio', icone: 'file-text', cor: 'ambar', url: 'https://docs.serhum.com.br/portal' },
];
