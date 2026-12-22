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
// Aplicativos com link. O administrador cadastra pela tela (tabela app_atalhos, banco/aplicativos.sql);
// esta lista só vale enquanto esse arquivo não tiver sido rodado no banco.
export const ATALHOS = [
  { titulo: 'Portal de Documentos', subtitulo: 'Abre em outra aba · tem login próprio', icone: 'file-text', cor: 'ambar', url: 'https://docs.serhum.com.br/portal', so_admin: false },
  { titulo: 'Gestão do site', subtitulo: 'Abre em outra aba · tem senha própria', icone: 'globe', cor: 'roxo', url: 'https://serhum-teste.onrender.com/admin', so_admin: true },
];
// Opções do formulário de aplicativo (as cores são as mesmas aceitas pelo banco)
export const CORES = { verde: 'Verde', azul: 'Azul', roxo: 'Roxo', ambar: 'Âmbar', vermelho: 'Vermelho', cinza: 'Cinza' };
export const ICONES = ['globe', 'file-text', 'folder', 'calendar-days', 'mail', 'users', 'chart-column', 'clipboard-list', 'wallet', 'shopping-cart', 'truck', 'wrench',
  'book-open', 'graduation-cap', 'headset', 'message-circle', 'briefcase', 'building-2', 'heart-pulse', 'shield-check', 'camera', 'map-pin', 'clock', 'star'];
