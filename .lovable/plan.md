

## Plano: Login/Cadastro por telefone, Pedidos vinculados e Modal de Promoções

### Contexto atual
- O nav desktop (`StickyNavHeader`) tem 4 botões: Início, Promoções, Pedidos, Entrar/Cadastrar
- "Promoções" e "Perfil" atualmente redirecionam ambos para a aba "sobre" (AboutSection) - sem funcionalidade real
- "Pedidos" (`OrderHistoryContent`) já funciona por busca de telefone, mas é desvinculado de qualquer sessão
- Não existe sistema de "login" por telefone no cardápio - o cliente sempre precisa digitar o telefone manualmente

### O que será implementado

---

### 1. Modal de Entrar/Cadastrar (telefone + nome)

Criar um componente `StorefrontAuthModal` (Dialog centralizado):

- **Tela 1 - Entrar**: Input de telefone com máscara. Ao clicar "Entrar", busca na tabela `customers` pelo telefone + `store_id`. Se encontrar, salva nome e telefone no `localStorage` e fecha o modal.
- **Tela 2 - Cadastrar**: Se não encontrar, ou se o usuário clicar "Cadastrar", mostra campos de nome + telefone. Ao confirmar, faz `upsert` na tabela `customers` e salva no `localStorage`.
- Quando logado, o botão no nav muda de "Entrar/Cadastrar" para o nome do cliente (ex: "João") com opção de sair.

**Armazenamento local**: `localStorage` keys `anoto_customer_phone` e `anoto_customer_name`.

---

### 2. Pedidos vinculados ao "login"

- Quando o cliente já está "logado" (telefone salvo no localStorage), a aba Pedidos busca automaticamente sem precisar digitar o telefone.
- `OrderHistoryContent` já usa `STORAGE_KEY = "anoto_customer_phone"` - vamos integrar com o novo sistema de auth para auto-buscar ao abrir.

---

### 3. Modal de Promoções

Criar um componente `PromotionsModal` (Dialog centralizado):

- Ao clicar "Promoções" no nav, abre um modal listando todos os produtos com `promotional_price` ativo (onde `promotional_price < price`).
- Inclui produtos normais, beverage_products e inventory_products com promoção ativa.
- Cada item mostra: imagem, nome, preço original riscado, preço promocional destacado.
- Clicar em um produto fecha o modal e abre o detalhe/flow do produto.
- Se não houver promoções, mostra estado vazio com mascote.

---

### 4. Atualizar o handler de navegação

No `StorefrontPage.tsx`, o `handleNavigation` passará a:
- `"perfil"` → abrir `StorefrontAuthModal`
- `"promocoes"` → abrir `PromotionsModal`

O mesmo se aplica ao `DesktopCategoryBar` e ao `BottomNavigation` (mobile).

---

### Arquivos a criar
1. `src/components/storefront/StorefrontAuthModal.tsx` - Modal login/cadastro por telefone
2. `src/components/storefront/PromotionsModal.tsx` - Modal de promoções

### Arquivos a editar
1. `src/pages/storefront/StorefrontPage.tsx` - Adicionar estados dos modais, atualizar `handleNavigation`
2. `src/components/storefront/OrderHistoryContent.tsx` - Auto-buscar quando telefone já salvo
3. `src/components/storefront/StickyNavHeader.tsx` - Mostrar nome do cliente quando logado
4. `src/components/storefront/DesktopCategoryBar.tsx` - Adicionar nav items Promoções/Perfil
5. `src/components/storefront/BottomNavigation.tsx` - Propagar callbacks para promoções/perfil

