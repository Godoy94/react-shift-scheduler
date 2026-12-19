# EscalaCerta — Sistema de Gestão de Escalas de Trabalho e Turnos

O **EscalaCerta** é uma aplicação web para planejar escalas semanais de trabalho: monte a grade de turnos da equipe, atribua turnos por arrastar e soltar ou pelo teclado, receba alertas automáticos das regras da CLT e de cobertura mínima e acompanhe horas, horas extras, adicional noturno e o custo estimado da folha.

![Screenshot do EscalaCerta](docs/screenshot.png)

## Funcionalidades

- **Grade semanal de escalas (colaboradores × Seg–Dom)**
  - Turnos com cores por tipo: Manhã (06:00–14:00), Tarde (14:00–22:00), Noite (22:00–06:00), Comercial (08:00–17:00) e Folga, além de turnos personalizados.
  - Seletor de semana (anterior, atual e próxima) com a semana refletida na URL.
  - Filtros por departamento e cargo e busca por nome do colaborador, todos sincronizados com a URL (ex.: `/?departamento=Logística/Estoque&busca=ana`).
  - Coluna de horas planejadas × contratadas por colaborador e destaque de dias indisponíveis.
- **Atribuição interativa**
  - Arraste um modelo de turno para uma célula ou arraste um turno existente para outro dia/colaborador.
  - Alternativa acessível: navegue com Tab até a célula e pressione Enter/Espaço (ou clique) para abrir o modal de adicionar, editar ou excluir turno, com horários personalizados e observações.
- **Motor de validação CLT e cobertura** (TypeScript puro, coberto por testes)
  - Descanso interjornada menor que 11 h entre jornadas consecutivas (inclusive na virada da semana).
  - Horas semanais acima da carga contratual (alerta de hora extra) ou acima do limite legal de 44 h.
  - Turnos sobrepostos do mesmo colaborador.
  - Escala em dia marcado como indisponível.
  - Cobertura mínima por dia e período (Manhã, Tarde e Noite), exibida na linha de cobertura no topo da grade.
  - Painel com a lista de erros e alertas e destaque dos turnos envolvidos.
- **Gestão de equipe e disponibilidade**: listar, buscar, adicionar, editar e remover colaboradores (nome, cargo, departamento, carga semanal, valor/hora em R$ e dias indisponíveis), com 9 colaboradores de exemplo em Atendimento, Operações/Caixa e Logística/Estoque.
- **Painel de indicadores, custos e adicional noturno**: horas planejadas × contratadas, horas extras estimadas (adicional de 50%), horas noturnas (22:00–05:00, adicional de 20%), custo estimado da folha semanal em R$, gráfico SVG de horas/custo por departamento ou de horas por dia e detalhamento por colaborador.
- **Ações rápidas e exportação**: copiar a escala da semana anterior, limpar a semana atual (com confirmação), exportar a escala semanal em CSV (separador `;`, compatível com Excel em pt-BR) e layout para impressão (`@media print`, A4 paisagem).
- **Experiência**: interface em português (pt-BR), responsiva, acessível (HTML semântico, rótulos ARIA, navegação por teclado, foco preso e Esc nos modais) e modo claro/escuro persistido no `localStorage`.
- **Sem backend nem chaves de API**: os dados de exemplo e as alterações ficam no `localStorage` do navegador; o botão "Restaurar exemplo" volta aos dados iniciais.

## Tecnologias

- [React 18](https://react.dev/) + [TypeScript](https://www.typescriptlang.org/) (modo `strict`)
- [Vite](https://vite.dev/)
- [React Router](https://reactrouter.com/) (navegação entre visões e filtros na URL)
- CSS puro com variáveis para temas claro/escuro
- [Vitest](https://vitest.dev/), [Testing Library](https://testing-library.com/) e jsdom 26
- ESLint
- GitHub Actions (CI)

## Estrutura de pastas

```
react-shift-scheduler/
├── .github/workflows/ci.yml   # Pipeline de CI (lint, testes e build)
├── docs/screenshot.png        # Captura de tela usada no README
├── public/                    # Arquivos estáticos
├── src/
│   ├── components/            # Grade semanal, chips de turno, modais, gráfico SVG, layout
│   ├── data/                  # Modelos de turno, regras padrão e dados de exemplo
│   ├── hooks/                 # useTheme, useApp
│   ├── pages/                 # Escala semanal, Equipe, Indicadores (+ testes)
│   ├── services/              # Persistência no localStorage
│   ├── state/                 # Contexto e estado global da aplicação
│   ├── test/                  # Setup e utilitários de teste
│   ├── types/                 # Tipos do domínio (colaborador, turno, alertas...)
│   ├── utils/                 # Datas/horas, motor CLT, custos e exportação CSV (+ testes)
│   ├── App.tsx                # Rotas
│   └── main.tsx               # Ponto de entrada
├── index.html
├── package.json
└── vite.config.ts
```

## Como executar

Pré-requisito: Node.js 20 ou superior.

```bash
npm install
npm run dev
```

Acesse o endereço exibido no terminal (por padrão, http://localhost:5173).

### Testes

```bash
npm test
```

### Lint

```bash
npm run lint
```

### Build de produção

```bash
npm run build
npm run preview
```

## Regras de cálculo

- **Duração do turno**: diferença entre início e fim; se o fim for menor ou igual ao início, o turno é considerado noturno e termina no dia seguinte.
- **Interjornada**: intervalo entre o fim de uma jornada e o início da próxima do mesmo colaborador deve ser de pelo menos 11 horas.
- **Horas extras**: horas planejadas acima do menor valor entre a carga contratual e 44 h, pagas com adicional de 50%.
- **Adicional noturno**: minutos trabalhados entre 22:00 e 05:00 recebem adicional de 20% sobre o valor/hora.
- **Custo estimado** = horas normais × valor/hora + horas extras × valor/hora × 1,5 + horas noturnas × valor/hora × 0,2.
- **Cobertura**: um colaborador conta para um período quando seu turno cobre pelo menos metade da janela do período.

## Autor

Desenvolvido por [Gustavo Godoy](https://github.com/Godoy94) como projeto de portfólio.
